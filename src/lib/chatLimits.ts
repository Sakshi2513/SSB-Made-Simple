import "server-only";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebaseAdmin";

// Sherpa has two meters. Everyday chat is free for every signed-in student with one daily cap. Reviews (a written
// answer sent to "Check my answer", and a full mock interview) have their own small allowance, bigger for anyone
// who owns a plan or pack. A whole interview counts once, when it starts.
export const CHAT_CAP = 40;
export const CHECK_FREE = 3;
export const CHECK_PAID = 20;
export const IV_PAID = 2; // a day
export const IV_FREE_DAYS = 7; // one free interview every 7 days
const CONT_PER_IV = 12; // messages inside one interview, so a fake "history" cannot run it for ever
export const ANSWER_MIN = 120; // a "Check my answer" message at least this long is an answer; shorter ones are chat

export const SITE_CAP_DEFAULT = 600; // requests a day for the whole site, until Admin sets another number
export const REQUEST_RUPEES = 0.1; // rough cost of one request in rupees, only for the estimate shown in Admin
export const OFF_MSG = "Sherpa is resting for a while. Please try again later.";
export const FULL_MSG = "Sherpa has reached today's limit. Please try again tomorrow.";

export type Meter = "chat" | "check" | "start" | "cont";
export type Limits = {
  chat: { left: number; cap: number };
  checks: { left: number; cap: number };
  interviews: { left: number; cap: number; next?: string };
};
export type Used = { n: number; ck: number; iv: number; ic: number; last: number | null };

// Day boundary in India time, so the daily numbers reset at midnight IST.
export const today = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
const dayRef = (uid: string) => adminDb().collection("chatUsage").doc(`${uid}_${today()}`);
const siteRef = (day: string = today()) => adminDb().collection("chatUsage").doc(`_site_${day}`);
const settingsRef = () => adminDb().collection("chatUsage").doc("_settings");
const ivRef = (uid: string) => adminDb().collection("chatUsage").doc(`${uid}_iv`);

// The owner's switches (Admin > Sherpa knowledge): on or off, and the most requests the whole site may use in a day.
export type Settings = { on: boolean; cap: number };
export async function loadSettings(): Promise<Settings> {
  const d = (await settingsRef().get()).data();
  const cap = Math.floor(Number(d?.cap));
  return { on: d?.on !== false, cap: cap > 0 ? cap : SITE_CAP_DEFAULT };
}
export async function saveSettings(s: Partial<Settings>) {
  const data: Record<string, unknown> = { at: Timestamp.now() };
  if (typeof s.on === "boolean") data.on = s.on;
  if (typeof s.cap === "number") data.cap = s.cap;
  await settingsRef().set(data, { merge: true });
}

// "on" lets students in, "off" is the owner's switch, "full" means today's site-wide cap is used up.
export type Status = "on" | "off" | "full";
export async function siteStatus(): Promise<{ status: Status; settings: Settings; total: number }> {
  const [settings, snap] = await Promise.all([loadSettings(), siteRef().get()]);
  const total = Number(snap.data()?.total ?? 0);
  return { status: !settings.on ? "off" : total >= settings.cap ? "full" : "on", settings, total };
}

// Numbers for the Admin panel: today by kind, students who used Sherpa today, and the month so far.
export async function usageReport() {
  const ist = new Date(Date.now() + 5.5 * 3600_000);
  const y = ist.getUTCFullYear();
  const mo = String(ist.getUTCMonth() + 1).padStart(2, "0");
  const days = Array.from({ length: ist.getUTCDate() }, (_, i) => `${y}-${mo}-${String(i + 1).padStart(2, "0")}`);
  const [snaps, students] = await Promise.all([
    adminDb().getAll(...days.map((d) => siteRef(d))),
    adminDb().collection("chatUsage").where("day", "==", today()).count().get(),
  ]);
  const num = (x: unknown) => Number(x ?? 0);
  const t = snaps[snaps.length - 1]?.data() ?? {};
  return {
    today: { total: num(t.total), chat: num(t.chat), check: num(t.check), start: num(t.start), cont: num(t.cont) },
    students: students.data().count,
    month: { total: snaps.reduce((a, s) => a + num(s.data()?.total), 0) },
  };
}

export async function loadUsed(uid: string): Promise<Used> {
  const [d, w] = await Promise.all([dayRef(uid).get(), ivRef(uid).get()]);
  const x = d.data() ?? {};
  const at = w.data()?.at as Timestamp | undefined;
  return { n: Number(x.n ?? 0), ck: Number(x.ck ?? 0), iv: Number(x.iv ?? 0), ic: Number(x.ic ?? 0), last: at ? at.toMillis() : null };
}

export function limitsOf(u: Used, premium: boolean, admin: boolean): Limits {
  if (admin) return { chat: { left: 9999, cap: 9999 }, checks: { left: 9999, cap: 9999 }, interviews: { left: 9999, cap: 9999 } };
  const ck = premium ? CHECK_PAID : CHECK_FREE;
  const gap = IV_FREE_DAYS * 86_400_000;
  const open = u.last === null || Date.now() - u.last >= gap;
  const next = !open && u.last !== null ? new Date(u.last + gap).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }) : undefined;
  return {
    chat: { left: Math.max(0, CHAT_CAP - u.n), cap: CHAT_CAP },
    checks: { left: Math.max(0, ck - u.ck), cap: ck },
    interviews: premium ? { left: Math.max(0, IV_PAID - u.iv), cap: IV_PAID } : { left: open ? 1 : 0, cap: 1, next },
  };
}

// Which meter a request uses. The first message of a mock interview starts one; the rest belong to it.
export function meterOf(mode: string, last: string, count: number): Meter {
  if (mode === "check" && last.length >= ANSWER_MIN) return "check";
  if (mode === "practice") return count === 1 ? "start" : "cont";
  return "chat";
}

// The kind message to show when a meter is used up, or null when the student may go on.
export function blocked(meter: Meter, l: Limits, u: Used, premium: boolean): string | null {
  if (meter === "chat" && l.chat.left <= 0) return `You have used your ${CHAT_CAP} chat messages for today. They come back tomorrow.`;
  if (meter === "check" && l.checks.left <= 0) return premium ? `You have used today's ${l.checks.cap} answer checks. They come back tomorrow.` : `You have used today's ${CHECK_FREE} free answer checks. They come back tomorrow, or a paid plan gives you ${CHECK_PAID} a day.`;
  if (meter === "start" && l.interviews.left <= 0) return premium ? `You have done today's ${IV_PAID} mock interviews. They come back tomorrow.` : `Your free mock interview opens again on ${l.interviews.next}. A paid plan or pack gives you ${IV_PAID} a day.`;
  if (meter === "cont" && u.ic >= (premium ? IV_PAID : 1) * CONT_PER_IV) return "Today's interview messages are used up. They come back tomorrow.";
  return null;
}

// Counts one successful reply against its meter and returns the new numbers.
export async function consume(uid: string, meter: Meter, u: Used, premium: boolean, admin: boolean): Promise<Limits> {
  const field = { chat: "n", check: "ck", start: "iv", cont: "ic" }[meter];
  await Promise.all([
    dayRef(uid).set({ uid, day: today(), [field]: FieldValue.increment(1) }, { merge: true }),
    siteRef().set({ date: today(), total: FieldValue.increment(1), [meter]: FieldValue.increment(1) }, { merge: true }),
  ]);
  const next: Used = { ...u, [field]: u[field as "n" | "ck" | "iv" | "ic"] + 1 };
  if (meter === "start") {
    await ivRef(uid).set({ uid, at: Timestamp.now() });
    next.last = Date.now();
  }
  return limitsOf(next, premium, admin);
}
