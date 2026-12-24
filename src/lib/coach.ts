import "server-only";
import { Timestamp } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebaseAdmin";
import { limitsOf, loadUsed, siteStatus, today, type Limits, type Used } from "@/lib/chatLimits";

// Sherpa's daily coach. It keeps a few short notes about each student, taken from Sherpa's own mock-interview summaries
// and answer checks (what to work on, what is going well), and turns them into a small plan for the day. The plan is
// worked out by rules from the days left to the SSB and what the student has used today, so making it costs nothing.
const WORK_MAX = 6;
const STRONG_MAX = 3;
const NOTE_MAX = 140;

export type Note = { t: string; at: string };
export type CoachDoc = { work: Note[]; strong: string[]; plan?: { day: string; ids: string[] }; yest: { done: number; total: number } | null };
export type TaskId = "interview" | "check" | "ask";
export type Task = { id: TaskId; title: string; note: string; done: boolean };

const ref = (uid: string) => adminDb().collection("coach").doc(uid);

// First name, target exam and days to the next SSB, from the student's own account.
export async function about(uid: string) {
  let name = "", exam = "", days: number | null = null;
  try {
    const u = (await adminDb().collection("users").doc(uid).get()).data();
    name = String(u?.name ?? "").trim().split(/\s+/)[0].slice(0, 30);
    exam = String(u?.targetExam ?? "").slice(0, 40);
  } catch {}
  try {
    const at = await adminDb().collection("piq").doc(uid).collection("attempts").limit(10).get();
    const now = Date.now();
    for (const d of at.docs) {
      const t = Date.parse(String(d.data().ssbDate ?? ""));
      if (!Number.isNaN(t)) {
        const n = Math.ceil((t - now) / 86_400_000);
        if (n >= 0 && (days === null || n < days)) days = n;
      }
    }
  } catch {}
  return { name, exam, days };
}

export async function loadCoach(uid: string): Promise<CoachDoc> {
  const d = (await ref(uid).get()).data() ?? {};
  const work = (Array.isArray(d.work) ? d.work : []).filter((n: unknown): n is Note => typeof (n as Note)?.t === "string").slice(0, WORK_MAX);
  const strong = (Array.isArray(d.strong) ? d.strong : []).filter((s: unknown): s is string => typeof s === "string").slice(0, STRONG_MAX);
  const p = d.plan as { day?: unknown; ids?: unknown } | undefined;
  const plan = p && typeof p.day === "string" && Array.isArray(p.ids) ? { day: p.day, ids: p.ids.map(String) } : undefined;
  const y = d.yest as { done?: unknown; total?: unknown } | null | undefined;
  return { work, strong, plan, yest: y && Number(y.total) > 0 ? { done: Number(y.done) || 0, total: Number(y.total) } : null };
}

export const clearCoach = (uid: string) => ref(uid).delete();

// ---- Memory: what Sherpa learns from a finished interview or an answer check ----

// One short plain sentence, no markdown.
function short(s: string): string {
  const t = s.replace(/[*_`#>]/g, "").replace(/\s+/g, " ").trim().replace(/^[-–—:.\s]+/, "");
  const one = t.split(/(?<=[.!?])\s/)[0];
  return one.length <= NOTE_MAX ? one : `${one.slice(0, NOTE_MAX - 1).replace(/\s+\S*$/, "")}…`;
}
const same = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

// Pulls the lines worth remembering out of Sherpa's own reply: the "Work on" and "Strength" bullets of an interview
// summary, and the "Fix this first" part of an answer check.
export function extract(mode: string, reply: string): { work: string[]; strong: string[] } {
  const work: string[] = [];
  const strong: string[] = [];
  if (mode === "practice") {
    const at = reply.search(/SUMMARY:/i);
    if (at < 0) return { work, strong };
    for (const line of reply.slice(at).split("\n")) {
      const m = line.match(/^\s*[-•*]\s*\**(Strength|Work on|Revise in your PIQ)\**\s*:\s*(.+)$/i);
      if (!m) continue;
      const t = short(m[2]);
      if (t.length < 8) continue;
      if (/^strength/i.test(m[1])) strong.push(t);
      else work.push(/^revise/i.test(m[1]) ? `PIQ: ${t}` : t);
    }
  } else if (mode === "check") {
    const i = reply.search(/fix this first/i);
    if (i >= 0) {
      const body = reply.slice(i).replace(/^fix this first\W*/i, "").split(/\n\s*\n|\*\*\s*try this version/i)[0];
      const t = short(body);
      if (t.length >= 12) work.push(t);
    }
  }
  return { work, strong };
}

// Keeps the newest notes first, without repeats.
function merge<T>(fresh: T[], old: T[], text: (x: T) => string, max: number): T[] {
  const seen = new Set<string>();
  return [...fresh, ...old].filter((x) => {
    const k = same(text(x));
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, max);
}

export async function remember(uid: string, mode: string, reply: string, known?: CoachDoc | null) {
  const got = extract(mode, reply);
  if (!got.work.length && !got.strong.length) return;
  const cur = known ?? (await loadCoach(uid));
  const at = today();
  await ref(uid).set(
    {
      work: merge(got.work.map((t) => ({ t, at })), cur.work, (n) => n.t, WORK_MAX),
      strong: merge(got.strong, cur.strong, (s) => s, STRONG_MAX),
      updated: Timestamp.now(),
    },
    { merge: true },
  );
}

// A line for Sherpa's own instructions, so it can help in a personal way without reading the notes back.
export function memoryText(d: CoachDoc | null): string {
  if (!d || (!d.work.length && !d.strong.length)) return "";
  return [
    "What you already know about this student from earlier practice (use it quietly to personalise your help; never read it back as a list):",
    d.work.length ? `Keep working on: ${d.work.slice(0, 4).map((n) => n.t).join("; ")}.` : "",
    d.strong.length ? `Going well: ${d.strong.slice(0, 2).join("; ")}.` : "",
  ].filter(Boolean).join(" ");
}

// ---- The plan for the day ----

const EARLY: TaskId[] = ["check", "ask", "interview"]; // more than 30 days to go, or no date yet: build the habit
const LATE: TaskId[] = ["interview", "check", "ask"]; // the last 30 days: interviews first

export const didOf = (u: Pick<Used, "n" | "ck" | "iv">): Record<TaskId, boolean> => ({ interview: u.iv > 0, check: u.ck > 0, ask: u.n > 0 });

function words(id: TaskId, days: number | null, work: Note[]): { title: string; note: string } {
  if (id === "interview") {
    return {
      title: days !== null && days <= 7 ? "Sit a full mock interview" : "Take a mock interview",
      note: days !== null && days <= 30 ? `${days} ${days === 1 ? "day" : "days"} to go. Treat it like the real board.` : "10 questions, with feedback at the end",
    };
  }
  if (id === "check") {
    const w = work.find((n) => !n.t.startsWith("PIQ:"));
    return { title: "Get one answer checked", note: w ? `Aim to fix: ${w.t}` : "Send a PPDT, TAT, WAT or SRT answer" };
  }
  return { title: "Ask Sherpa one doubt", note: "Pick the part of the SSB you feel least sure about" };
}

// Paid students get three tasks, everyone else one. A task is shown while its allowance is open, or once it is done.
export function buildPlan(o: { days: number | null; full: boolean; used: Used; limits: Limits; work: Note[] }): { rest: boolean; tasks: Task[] } {
  if (o.days === 0) return { rest: true, tasks: [] };
  const did = didOf(o.used);
  const open: Record<TaskId, boolean> = { interview: o.limits.interviews.left > 0, check: o.limits.checks.left > 0, ask: o.limits.chat.left > 0 };
  const order = o.days !== null && o.days <= 30 ? LATE : EARLY;
  const tasks = order
    .filter((id) => open[id] || did[id])
    .slice(0, o.full ? 3 : 1)
    .map((id) => ({ id, ...words(id, o.days, o.work), done: did[id] }));
  return { rest: false, tasks };
}

const yesterday = () => new Date(Date.parse(`${today()}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);

// What the app shows: today's tasks, how yesterday went, and the one thing Sherpa wants the student to fix.
export async function todayCoach(uid: string, premium: boolean, admin: boolean) {
  const [doc, me, used, site] = await Promise.all([loadCoach(uid), about(uid), loadUsed(uid), siteStatus()]);
  const full = premium || admin;
  const { rest, tasks } = buildPlan({ days: me.days, full, used, limits: limitsOf(used, premium, admin), work: doc.work });
  let yest = doc.yest;
  if (doc.plan?.day !== today()) {
    // First visit of a new day: look back at yesterday's plan, then keep today's list for tomorrow's look back.
    yest = null;
    if (doc.plan && doc.plan.day === yesterday() && doc.plan.ids.length) {
      const y = (await adminDb().collection("chatUsage").doc(`${uid}_${doc.plan.day}`).get()).data() ?? {};
      const did = didOf({ n: Number(y.n ?? 0), ck: Number(y.ck ?? 0), iv: Number(y.iv ?? 0) });
      yest = { done: doc.plan.ids.filter((id) => did[id as TaskId]).length, total: doc.plan.ids.length };
    }
    await ref(uid).set({ plan: { day: today(), ids: tasks.map((t) => t.id) }, yest }, { merge: true });
  }
  return {
    status: site.status,
    days: me.days,
    premium: full,
    rest,
    tasks,
    yest: full ? yest : null,
    focus: doc.work[0]?.t ?? null,
    remembered: doc.work.length + doc.strong.length,
  };
}
