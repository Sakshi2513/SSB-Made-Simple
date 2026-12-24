"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, RotateCcw, Send, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { auth } from "@/lib/firebase";

type Msg = { role: "user" | "assistant"; content: string };
type Mode = "ask" | "site" | "mentor" | "practice" | "check";
type Chats = Record<Mode, Msg[]>;
type Status = "on" | "off" | "full";
// Today with Sherpa: what /api/coach sends back.
type Task = { id: "interview" | "check" | "ask"; title: string; note: string; done: boolean };
type Coach = { status: Status; rest: boolean; premium: boolean; tasks: Task[]; yest: { done: number; total: number } | null; focus: string | null; remembered: number };

const KEY = "sherpa-chats-v1";
const QUESTIONS = 10;
const empty = (): Chats => ({ ask: [], mentor: [], practice: [], check: [], site: [] });

const modes: { id: Mode; label: string; note: string; tint: string; hello: (n: string) => string; ideas: string[] }[] = [
  { id: "ask", label: "SSB doubts", note: "Ask anything", tint: "#e9f3ff", hello: (n) => `${n ? `${n}, ` : ""}ask me anything about the SSB, big or small. No question is silly here.`, ideas: ["How do I start preparing?", "What are OLQs?", "I feel nervous about SSB"] },
  { id: "mentor", label: "My plan", note: "Next steps", tint: "#fff8de", hello: (n) => `${n ? `${n}, ` : ""}tell me where you are right now and we will plan your next steps together.`, ideas: ["Make me a 2-week plan", "I got screened out. What now?", "What should I do today?"] },
  { id: "practice", label: "Mock interview", note: "Practice now", tint: "#eff3e7", hello: () => "I will play the Interviewing Officer and ask 10 questions, one at a time. Say start when you are ready.", ideas: ["Start"] },
  { id: "check", label: "Check my answer", note: "Stories, WAT, SRT", tint: "#fdeeee", hello: (n) => `${n ? `${n}, p` : "P"}aste a TAT or PPDT story, WAT or SRT responses, a Self Description or lecturette points. I will tell you what works, what an assessor may read into it, and what to fix first.`, ideas: ["Check my TAT story", "Check my SRT answers", "Check my Self Description"] },
  { id: "site", label: "Site help", note: "Plans, payments", tint: "#eef3fb", hello: () => "Need help with plans, payments, downloads or finding something? Ask away.", ideas: ["What does the 30-day plan include?", "How do I pay?", "What is your refund policy?"] },
];

// **bold** and "- " bullets, nothing else.
function Rich({ text }: { text: string }) {
  const bold = (t: string) => t.split(/\*\*(.+?)\*\*/g).map((p, i) => (i % 2 ? <strong key={i} className="font-bold text-[#0c2556]">{p}</strong> : <Fragment key={i}>{p.split(/\*(.+?)\*/g).map((q, j) => (j % 2 ? <em key={j}>{q}</em> : <Fragment key={j}>{q}</Fragment>))}</Fragment>));
  return (
    <div className="space-y-1.5">
      {text.split("\n").map((l, i) => {
        const m = l.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)/);
        if (m) return <div key={i} className="flex gap-2"><span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#3b9cff]" /><span>{bold(m[1])}</span></div>;
        return l.trim() ? <p key={i}>{bold(l)}</p> : null;
      })}
    </div>
  );
}

function Face({ size = 34 }: { size?: number }) {
  return (
    <span style={{ width: size, height: size }} className={`grid shrink-0 place-items-center rounded-full bg-white shadow-sm ring-[#ffd43b] ${size > 50 ? "ring-[3px]" : "ring-2"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/chest-number.webp" alt="" width={size - 8} height={size - 8} className="object-contain" style={{ width: size * 0.7, height: size * 0.7 }} />
    </span>
  );
}

// Mock interview replies come as FEEDBACK, QUESTION and SUMMARY parts.
function parts(t: string) {
  const out: { kind: "feedback" | "question" | "summary"; text: string }[] = [];
  const re = /(FEEDBACK|QUESTION|SUMMARY):\s*([\s\S]*?)(?=\n\s*(?:FEEDBACK|QUESTION|SUMMARY):|$)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(t))) out.push({ kind: m[1].toLowerCase() as "feedback" | "question" | "summary", text: m[2].trim() });
  return out;
}

// What is left today: everyday chat, written-answer checks and mock interviews.
type Lim = { chat: { left: number; cap: number }; checks: { left: number; cap: number }; interviews: { left: number; cap: number; next?: string } };
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const note = (l: Lim | null, m: Mode | null) => {
  if (!l || l.chat.cap >= 9999 || m === "practice") return "";
  if (m === "check") return `${plural(l.checks.left, "answer check", "answer checks")} left today · `;
  if (m) return `${plural(l.chat.left, "chat message", "chat messages")} left today · `;
  return `Today: ${l.chat.left} chats · ${l.checks.left} checks · ${plural(l.interviews.left, "interview", "interviews")} · `;
};

const Notice = ({ status }: { status: Status }) =>
  status === "on" ? null : <p role="alert" className="rounded-xl bg-[#fff8de] px-3 py-2 text-left text-xs font-bold leading-relaxed text-[#0c2556]">{status === "off" ? "Sherpa is resting for a while. Please try again later." : "Sherpa has reached today's limit. Please try again tomorrow."}</p>;

function TodayCard({ coach, onOpen }: { coach: Coach; onOpen: (id: Task["id"]) => void }) {
  const done = coach.tasks.filter((t) => t.done).length;
  const yest = coach.yest && coach.yest.total > 0 ? `Yesterday you finished ${coach.yest.done} of ${coach.yest.total}.` : "";
  return (
    <div className="rounded-[20px] border-[1.5px] border-[#cfd9ec] bg-white p-4 text-left">
      <div className="flex items-center justify-between">
        <p className="text-xs font-extrabold tracking-[0.07em] text-[#0c2556]">TODAY WITH SHERPA</p>
        <span className="rounded-xl bg-[#eff3e7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#556b2f]">{done} of {coach.tasks.length} done</span>
      </div>
      {yest && <p className="mt-1.5 text-[13px] leading-[18px] text-[#4b5670]">{yest}</p>}
      {coach.focus && <p className="mt-1.5 text-[13px] font-bold leading-[18px] text-[#556b2f]">Working on: {coach.focus}</p>}
      <ul className="mt-1.5">
        {coach.tasks.map((t, i) => (
          <li key={t.id} className={i ? "border-t border-[#e8edf5]" : ""}>
            <button type="button" onClick={() => onOpen(t.id)} aria-label={`${t.title}${t.done ? ", done" : ""}`} className="flex w-full items-center gap-3 py-2 text-left transition hover:opacity-75">
              <span className={`grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full ${t.done ? "bg-[#3f9142] text-white" : "border-[1.5px] border-[#b9c6df]"}`}>{t.done && <Check size={13} strokeWidth={3} />}</span>
              <span className="min-w-0 flex-1">
                <span className={`block truncate text-[15px] font-bold ${t.done ? "text-[#5b6882] line-through" : "text-[#0c2556]"}`}>{t.title}</span>
                <span className="block truncate text-[13px] leading-[18px] text-[#4b5670]">{t.note}</span>
              </span>
              <ChevronRight size={18} className="shrink-0 text-[#8a97b3]" />
            </button>
          </li>
        ))}
      </ul>
      {!coach.premium && <p className="mt-1 text-[11px] leading-4 text-[#5b6882]">A paid plan or pack adds two more tasks a day and a daily check-in.</p>}
    </div>
  );
}

export default function ChatWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [home, setHome] = useState(true); // the Sherpa home with the tiles, or inside one chat
  const [mode, setMode] = useState<Mode>("ask");
  const [chats, setChats] = useState<Chats>(empty);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [lim, setLim] = useState<Lim | null>(null);
  const [noIv, setNoIv] = useState(false);
  const [status, setStatus] = useState<Status>("on");
  const [name, setName] = useState("");
  const [days, setDays] = useState<number | null>(null);
  const [hasPiq, setHasPiq] = useState(false);
  const [askPiq, setAskPiq] = useState(false);
  const [coach, setCoach] = useState<Coach | null>(null);
  const piqRef = useRef(false);
  const end = useRef<HTMLDivElement>(null);
  const m = modes.find((x) => x.id === mode)!;
  const list = chats[mode];
  const inChat = !home;
  const practice = mode === "practice";
  const asked = list.filter((x) => x.role === "assistant" && /QUESTION:/.test(x.content)).length;

  useEffect(() => {
    Promise.resolve().then(() => {
      try { const v = localStorage.getItem(KEY); if (v) setChats({ ...empty(), ...JSON.parse(v) }); } catch {}
    });
  }, []);
  const save = (c: Chats) => {
    setChats(c);
    try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v.slice(-24)])))); } catch {}
  };
  const headers = async () => ({ "Content-Type": "application/json", Authorization: `Bearer ${await auth?.currentUser?.getIdToken()}` });

  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [list.length, busy, open, mode, home]);

  useEffect(() => {
    if (!open || !user) return;
    (async () => {
      try {
        const res = await fetch("/api/chat", { headers: await headers() });
        if (res.ok) {
          const d = (await res.json()) as { left: number; name?: string; days?: number | null; piq?: boolean; limits?: Lim; status?: Status };
          setLim(d.limits ?? null);
          setStatus(d.status ?? "on");
          setName(d.name ?? "");
          setDays(d.days ?? null);
          setHasPiq(Boolean(d.piq));
        }
      } catch {}
    })();
  }, [open, user]);

  // Today's tasks, fresh each time the student is back on the Sherpa home.
  useEffect(() => {
    if (!open || !user || !home) return;
    let live = true;
    (async () => {
      try {
        const res = await fetch("/api/coach", { headers: await headers() });
        if (res.ok && live) setCoach((await res.json()) as Coach);
      } catch {}
    })();
    return () => { live = false; };
  }, [open, user, home]);

  async function forget() {
    if (!window.confirm("Clear Sherpa's notes? Sherpa will forget what it has learnt from your mock interviews and answer checks. Your chats stay in this browser.")) return;
    try {
      const r = await fetch("/api/coach", { method: "POST", headers: await headers(), body: JSON.stringify({ clear: true }) });
      if (!r.ok) throw new Error("clear failed");
      const g = await fetch("/api/coach", { headers: await headers() });
      if (g.ok) setCoach((await g.json()) as Coach);
    } catch {
      window.alert("Could not clear Sherpa's notes. Check your internet and try again.");
    }
  }

  async function send(raw?: string, as: Mode = mode) {
    const q = (raw ?? text).trim();
    if (!q || busy) return;
    setText("");
    setError("");
    const next = [...chats[as], { role: "user", content: q } as Msg];
    save({ ...chats, [as]: next });
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: await headers(),
        body: JSON.stringify({ mode: as, messages: next, piq: as === "practice" && piqRef.current }),
      });
      const data = (await res.json().catch(() => ({}))) as { reply?: string; error?: string; limits?: Lim; status?: Status };
      if (data.limits) setLim(data.limits);
      if (data.status) setStatus(data.status);
      if (!res.ok || !data.reply) throw new Error(data.error || "Could not answer. Please try again.");
      save({ ...chats, [as]: [...next, { role: "assistant", content: data.reply }] });
    } catch (e) {
      if (as === "practice" && next.length === 1) save({ ...chats, practice: [] }); // a failed first message: let the student start again
      setError(e instanceof Error ? e.message : "Could not answer.");
    } finally {
      setBusy(false);
    }
  }

  const choose = (id: Mode) => {
    setMode(id);
    setHome(false);
    setError("");
    setAskPiq(false);
    setNoIv(false);
    if (id === "practice" && chats.practice.length === 0) {
      if (lim && lim.interviews.left <= 0) setNoIv(true);
      else if (hasPiq) setAskPiq(true);
      else {
        piqRef.current = false;
        send("Start", "practice");
      }
    }
  };
  const reset = () => { save({ ...chats, [mode]: [] }); setHome(true); setAskPiq(false); setNoIv(false); setError(""); };
  const begin = (withPiq: boolean) => {
    piqRef.current = withPiq;
    setAskPiq(false);
    send("Start", "practice");
  };

  return (
    <div className="print:hidden">
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Ask Sherpa, your mentor"
          title="Ask Sherpa"
          className="group fixed bottom-[5.25rem] right-3 z-30 flex items-center gap-2 transition active:scale-95 md:bottom-6 md:right-5"
        >
          <span className="rounded-full bg-[#0c2556] px-3.5 py-2 text-xs font-extrabold tracking-wider text-white shadow-lg ring-2 ring-white/70">ASK SHERPA</span>
          <span style={{ "--glow": "rgba(255,212,59,0.75)" } as React.CSSProperties} className="social-pulse grid h-[72px] w-[72px] place-items-center rounded-full bg-white shadow-xl ring-4 ring-[#ffd43b] transition group-hover:scale-110">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/chest-number.webp" alt="" width={52} height={52} className="h-[52px] w-[52px] object-contain" />
          </span>
        </button>
      )}
      {open && (
        <div role="dialog" aria-label="Chat with Sherpa" className={`fixed inset-x-2 bottom-[4.5rem] z-40 flex h-[min(82vh,680px)] flex-col overflow-hidden rounded-3xl border border-[#e3e9f4] shadow-2xl md:inset-x-auto md:bottom-6 md:right-5 md:w-[410px] ${user && inChat && practice ? "bg-[#f7f9fd]" : "bg-white"}`}>
          <div className={`flex h-14 shrink-0 items-center gap-2 bg-white px-3 ${user && inChat ? "border-b border-[#e3e9f4]" : ""}`}>
            {user && inChat ? (
              <button type="button" onClick={() => setHome(true)} aria-label="Back to Sherpa home" className="grid h-9 w-9 place-items-center rounded-full text-[#0c2556] transition hover:bg-[#eef3fb]"><ChevronLeft size={24} strokeWidth={2.5} /></button>
            ) : (
              <span className="w-9" aria-hidden="true" />
            )}
            {user && inChat && <Face size={32} />}
            <div className={`min-w-0 flex-1 ${user && inChat ? "text-left" : "text-center"}`}>
              <p className={`flex items-center gap-1.5 ${user && inChat ? "" : "justify-center"}`}>
                <span className="truncate text-base font-extrabold text-[#0c2556]">{user && inChat && practice ? "Mock interview" : "Sherpa"}</span>
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#3f9142]" aria-label="Online" />
              </p>
              {user && inChat && <p className="truncate text-[11px] font-bold text-[#3f9142]">{practice ? (asked ? `Question ${Math.min(asked, QUESTIONS)} of ${QUESTIONS}` : `${QUESTIONS} questions`) : m.label}</p>}
            </div>
            {user && inChat && list.length > 0 && <button type="button" onClick={reset} aria-label="Start this chat again" title="Start again" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#eef3fb] text-[#0c2556]"><RotateCcw size={15} /></button>}
            <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#0c2556] text-white"><X size={16} /></button>
          </div>
          {user && inChat && practice && (
            <div className="h-1 shrink-0 bg-[#e3e9f4]"><div className="h-1 bg-[#556b2f] transition-all" style={{ width: `${(Math.min(asked, QUESTIONS) / QUESTIONS) * 100}%` }} /></div>
          )}
          {!user ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
              <Face size={72} />
              <p className="text-[22px] font-extrabold leading-[30px] text-[#0c2556]">Hi, I am Sherpa</p>
              <p className="text-[15px] leading-[22px] text-[#2f3b57]">Sign in (it is free) and I will be your mentor and friend for the whole SSB journey.</p>
              <Link href="/login" onClick={() => setOpen(false)} className="rounded-full bg-[#ffd43b] px-6 py-2.5 text-sm font-extrabold text-[#0c2556]">Sign in</Link>
            </div>
          ) : home ? (
            <div className="flex-1 overflow-y-auto px-5 pb-5 pt-1 text-center">
              <div className="mx-auto w-fit"><Face size={58} /></div>
              <h2 className="mt-2.5 text-[21px] font-extrabold leading-7 text-[#0c2556]">{name ? `Hi ${name}, I am Sherpa` : "Hi, I am Sherpa"}</h2>
              <p className="mt-0.5 text-sm leading-[21px] text-[#2f3b57]">{typeof days === "number" && days > 0 ? `Your mentor and friend. ${days} days to go, let us make them count.` : "Your mentor and friend on this climb. Ask me anything."}</p>
              {status !== "on" && <div className="mt-4"><Notice status={status} /></div>}
              {coach && coach.status === "on" && !coach.rest && coach.tasks.length > 0 && (
                <div className="mt-4"><TodayCard coach={coach} onOpen={(id) => choose(id === "interview" ? "practice" : id)} /></div>
              )}
              <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                {modes.map((x, i) => (
                  <button
                    key={x.id}
                    type="button"
                    onClick={() => choose(x.id)}
                    aria-label={`${x.label}. ${x.note}`}
                    style={{ backgroundColor: x.tint }}
                    className={`flex min-h-[76px] flex-col justify-between rounded-2xl p-3.5 text-left transition hover:opacity-80 active:opacity-70 ${i === modes.length - 1 && modes.length % 2 === 1 ? "col-span-2" : ""}`}
                  >
                    <span className="text-[15px] font-extrabold leading-tight text-[#0c2556]">{x.label}</span>
                    <span className="mt-2 text-[13px] text-[#2f3b57]">{x.note}</span>
                  </button>
                ))}
              </div>
              <p className="mt-5 text-[11px] leading-4 text-[#5b6882]">{note(lim, null)}Sherpa is an AI and can make mistakes.</p>
              {coach && coach.remembered > 0 && (
                <button type="button" onClick={forget} className="mt-2 text-[11px] leading-4 text-[#5b6882] underline">Sherpa remembers {coach.remembered} {coach.remembered === 1 ? "note" : "notes"} about your practice. Clear them</button>
              )}
            </div>
          ) : (
            <>
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                <Notice status={status} />
                {!practice && (
                  <div className="flex items-end gap-2">
                    <Face size={30} />
                    <div className="max-w-[86%] rounded-[18px] rounded-bl-sm bg-[#eef3fb] p-3.5 text-[15px] leading-[22px] text-[#2f3b57]">{m.hello(name).replace(/^./, (ch) => ch.toUpperCase())}</div>
                  </div>
                )}
                {practice && list.length === 0 && askPiq && (
                  <div className="space-y-2.5 rounded-2xl bg-[#fff8de] p-[18px]">
                    <p className="text-[17px] font-extrabold text-[#0c2556]">Make it personal?</p>
                    <p className="text-sm leading-[21px] text-[#2f3b57]">I can ask questions from your PIQ, like a real Interviewing Officer: your education, family work, hobbies, sports and plans. I do not use your name, date of birth, religion, income or phone number. Your details go to our AI provider only to run this interview.</p>
                    <button type="button" onClick={() => begin(true)} className="w-full rounded-[14px] bg-[#0c2556] py-3 text-[15px] font-extrabold text-white transition hover:opacity-90">Use my PIQ</button>
                    <button type="button" onClick={() => begin(false)} className="w-full rounded-[14px] border-[1.5px] border-[#cfd9ec] bg-white py-3 text-[15px] font-bold text-[#0c2556] transition hover:bg-[#f7f9fd]">General questions</button>
                  </div>
                )}
                {practice && list.length === 0 && noIv && (
                  <div className="space-y-2.5 rounded-2xl bg-[#fff8de] p-[18px]">
                    <p className="text-[17px] font-extrabold text-[#0c2556]">{lim && lim.interviews.cap > 1 ? "That is today's interviews done" : "Your free interview is used"}</p>
                    <p className="text-sm leading-[21px] text-[#2f3b57]">{lim && lim.interviews.cap > 1 ? "Your mock interviews come back tomorrow." : `Your next free mock interview opens on ${lim?.interviews.next ?? "next week"}. A paid plan or pack gives you 2 a day.`} You can still ask me any doubt, and check your written answers.</p>
                    <button type="button" onClick={() => { setNoIv(false); setHome(true); }} className="w-full rounded-[14px] bg-[#0c2556] py-3 text-[15px] font-extrabold text-white transition hover:opacity-90">Back to Sherpa</button>
                  </div>
                )}
                {practice && list.length === 0 && !askPiq && !noIv && !busy && (
                  <button type="button" onClick={() => choose("practice")} className="w-full rounded-[14px] bg-[#0c2556] py-3 text-[15px] font-extrabold text-white transition hover:opacity-90">Start the interview</button>
                )}
                {list.length === 0 && !practice && (
                  <div className="flex flex-wrap gap-2 pl-10 pt-1">
                    {m.ideas.map((i) => <button key={i} type="button" onClick={() => send(i)} className="rounded-[18px] border-[1.5px] border-[#cfd9ec] bg-white px-3.5 py-2 text-[13px] font-bold text-[#0c2556] transition hover:bg-[#eef3fb]">{i}</button>)}
                  </div>
                )}
                {list.map((x, i) => {
                  if (x.role === "user") {
                    if (practice && i === 0 && x.content === "Start") return null;
                    return <div key={i} className="ml-auto w-fit max-w-[84%] whitespace-pre-wrap rounded-[18px] rounded-br-sm bg-[#0c2556] p-3.5 text-[15px] leading-[22px] text-white">{x.content}</div>;
                  }
                  const ps = practice ? parts(x.content) : [];
                  if (practice && ps.length) {
                    return (
                      <div key={i} className="space-y-2.5">
                        {ps.map((p, k) =>
                          p.kind === "question" ? (
                            <div key={k} className="rounded-2xl bg-[#0c2556] p-4">
                              <p className="mb-1.5 text-[10px] font-extrabold tracking-[0.12em] text-[#ffd43b]">INTERVIEWING OFFICER</p>
                              <p className="whitespace-pre-wrap text-base leading-6 text-white">{p.text}</p>
                            </div>
                          ) : (
                            <div key={k} className={`rounded-[14px] p-3.5 ${p.kind === "summary" ? "bg-[#eff3e7]" : "bg-[#fff8de]"}`}>
                              <p className="mb-1.5 text-xs font-extrabold tracking-[0.07em] text-[#0c2556]">{p.kind === "summary" ? "YOUR SUMMARY" : "FEEDBACK"}</p>
                              <div className="text-[15px] leading-[22px] text-[#2f3b57]"><Rich text={p.text} /></div>
                            </div>
                          ),
                        )}
                      </div>
                    );
                  }
                  return (
                    <div key={i} className="flex items-end gap-2">
                      <Face size={30} />
                      <div className="max-w-[86%] rounded-[18px] rounded-bl-sm bg-[#eef3fb] p-3.5 text-[15px] leading-[22px] text-[#2f3b57]"><Rich text={x.content} /></div>
                    </div>
                  );
                })}
                {busy && (
                  <div className="flex items-end gap-2">
                    <Face size={30} />
                    <div className="flex gap-1.5 rounded-[18px] rounded-bl-sm bg-[#eef3fb] px-4 py-3.5" aria-label="Sherpa is typing">
                      {[0, 1, 2].map((d) => <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-[#7b88a3]" style={{ animationDelay: `${d * 0.15}s` }} />)}
                    </div>
                  </div>
                )}
                {error && <p role="alert" className="text-[13px] font-bold leading-[19px] text-[#c62828]">{error}</p>}
                <div ref={end} />
              </div>
              <form onSubmit={(e) => { e.preventDefault(); send(); }} className="shrink-0 border-t border-[#e3e9f4] bg-white px-3.5 pb-2.5 pt-2.5">
                <div className="flex items-center gap-2.5">
                  <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} maxLength={2500} rows={1} placeholder={practice ? "Your answer" : "Message Sherpa"} aria-label="Your message" className="max-h-28 min-h-[46px] flex-1 resize-none rounded-[23px] border-[1.5px] border-[#cfd9ec] px-[18px] py-[11px] text-[15px] leading-5 text-[#0c2556] outline-none placeholder:text-[#7b88a3] focus:border-[#0c2556]" />
                  <button type="submit" disabled={busy || !text.trim()} aria-label="Send" className="grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full bg-[#ffd43b] text-[#0c2556] transition active:scale-95 disabled:opacity-50"><Send size={18} /></button>
                </div>
                <p className="mt-2 text-center text-[11px] leading-4 text-[#5b6882]">{note(lim, mode)}Sherpa is an AI and can make mistakes.</p>
              </form>
            </>
          )}
        </div>
      )}
    </div>
  );
}
