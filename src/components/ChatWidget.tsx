"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { RotateCcw, Send, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { auth } from "@/lib/firebase";

type Msg = { role: "user" | "assistant"; content: string };
type Mode = "ask" | "site" | "mentor" | "practice" | "check";
type Chats = Record<Mode, Msg[]>;

const KEY = "sherpa-chats-v1";
const empty = (): Chats => ({ ask: [], mentor: [], practice: [], check: [], site: [] });

const modes: { id: Mode; label: string; hello: (n: string, d: number | null) => string; ideas: string[] }[] = [
  { id: "ask", label: "SSB doubts", hello: (n) => `${n ? `Hi ${n}!` : "Hi!"} I am Sherpa, your mentor and friend on this climb. Ask me anything about the SSB, big or small. No question is silly here.`, ideas: ["How do I start preparing?", "What are OLQs?", "I feel nervous about SSB"] },
  { id: "mentor", label: "My plan", hello: (n, d) => `${n ? `${n}, ` : ""}${d && d > 0 ? `you have ${d} days to your SSB. Let us use them well.` : "tell me where you are right now and we will plan your next steps together."}`, ideas: ["Make me a 2-week plan", "I got screened out. What now?", "What should I do today?"] },
  { id: "practice", label: "Mock interview", hello: (n) => `Ready for a mock interview${n ? `, ${n}` : ""}? I will play the Interviewing Officer, ask one question at a time, and tell you honestly how you did. Say "start" when you are ready.`, ideas: ["Start", "Ask me about my family", "Ask me about my hobbies"] },
  { id: "check", label: "Check my answer", hello: (n) => `${n ? `${n}, p` : "P"}aste a TAT or PPDT story, WAT or SRT responses, a Self Description or lecturette points. I will tell you what works, what an assessor may read into it, and what to fix first.`, ideas: ["Check my TAT story", "Check my SRT answers", "Check my Self Description"] },
  { id: "site", label: "Site help", hello: () => "Need help with plans, payments, downloads or finding something? Ask away.", ideas: ["What does the 30-day plan include?", "How do I pay?", "What is your refund policy?"] },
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
    <span style={{ width: size, height: size }} className="grid shrink-0 place-items-center rounded-full bg-white shadow ring-2 ring-[#ffd43b]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/chest-number.webp" alt="" width={size - 8} height={size - 8} className="object-contain" style={{ width: size - 8, height: size - 8 }} />
    </span>
  );
}

// What is left today: everyday chat, written-answer checks and mock interviews.
type Lim = { chat: { left: number; cap: number }; checks: { left: number; cap: number }; interviews: { left: number; cap: number; next?: string } };
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const note = (l: Lim | null, m: Mode) => {
  if (!l || l.chat.cap >= 9999 || m === "practice") return "";
  if (m === "check") return `${plural(l.checks.left, "answer check", "answer checks")} left today · `;
  return `${plural(l.chat.left, "chat message", "chat messages")} left today · `;
};

export default function ChatWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("ask");
  const [chats, setChats] = useState<Chats>(empty);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [lim, setLim] = useState<Lim | null>(null);
  const [noIv, setNoIv] = useState(false);
  const [status, setStatus] = useState<"on" | "off" | "full">("on");
  const [name, setName] = useState("");
  const [days, setDays] = useState<number | null>(null);
  const [hasPiq, setHasPiq] = useState(false);
  const [askPiq, setAskPiq] = useState(false);
  const piqRef = useRef(false);
  const end = useRef<HTMLDivElement>(null);
  const m = modes.find((x) => x.id === mode)!;
  const list = chats[mode];

  useEffect(() => {
    try { const v = localStorage.getItem(KEY); if (v) setChats({ ...empty(), ...JSON.parse(v) }); } catch {}
  }, []);
  const save = (c: Chats) => {
    setChats(c);
    try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v.slice(-24)])))); } catch {}
  };

  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [list.length, busy, open, mode]);

  useEffect(() => {
    if (!open || !user) return;
    (async () => {
      try {
        const res = await fetch("/api/chat", { headers: { Authorization: `Bearer ${await auth?.currentUser?.getIdToken()}` } });
        if (res.ok) {
          const d = (await res.json()) as { left: number; name?: string; days?: number | null; piq?: boolean; limits?: Lim; status?: "on" | "off" | "full" };
          setLim(d.limits ?? null);
          setStatus(d.status ?? "on");
          setName(d.name ?? "");
          setDays(d.days ?? null);
          setHasPiq(Boolean(d.piq));
        }
      } catch {}
    })();
  }, [open, user]);

  async function send(raw?: string) {
    const q = (raw ?? text).trim();
    if (!q || busy) return;
    setText("");
    setError("");
    const next = [...list, { role: "user", content: q } as Msg];
    save({ ...chats, [mode]: next });
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${await auth?.currentUser?.getIdToken()}` },
        body: JSON.stringify({ mode, messages: next, piq: mode === "practice" && piqRef.current }),
      });
      const data = (await res.json().catch(() => ({}))) as { reply?: string; error?: string; limits?: Lim; status?: "on" | "off" | "full" };
      if (data.limits) setLim(data.limits);
      if (data.status) setStatus(data.status);
      if (!res.ok || !data.reply) throw new Error(data.error || "Could not answer. Please try again.");
      save({ ...chats, [mode]: [...next, { role: "assistant", content: data.reply }] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not answer.");
    } finally {
      setBusy(false);
    }
  }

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
        <div role="dialog" aria-label="Chat with Sherpa" className="fixed inset-x-2 bottom-[4.5rem] z-40 flex h-[min(80vh,660px)] flex-col overflow-hidden rounded-3xl border border-[#e3e9f4] bg-white shadow-2xl md:inset-x-auto md:bottom-6 md:right-5 md:w-[410px]">
          <div className="relative overflow-hidden border-b border-[#e3e9f4] bg-white px-4 py-3" style={{ backgroundImage: "linear-gradient(#eef1f7 1px,transparent 1px),linear-gradient(90deg,#eef1f7 1px,transparent 1px)", backgroundSize: "22px 22px" }}>
            <span className="pointer-events-none absolute -bottom-16 -right-12 h-40 w-40 rounded-full bg-[#556b2f]/25 blur-2xl" />
            <div className="relative flex items-center gap-3">
              <Face size={44} />
              <div className="flex-1">
                <p className="text-[11px] font-extrabold tracking-[0.14em] text-[#3b9cff]">YOUR MENTOR AND FRIEND</p>
                <p className="flex items-center gap-1.5 text-lg font-extrabold leading-tight tracking-wide text-[#0c2556]">SHERPA <span className="h-2 w-2 rounded-full bg-[#3f9142]" aria-label="Online" /></p>
              </div>
              {list.length > 0 && <button type="button" onClick={() => { save({ ...chats, [mode]: [] }); setAskPiq(false); setNoIv(false); setError(""); }} aria-label="Start this chat again" title="Start again" className="grid h-8 w-8 place-items-center rounded-full bg-[#eef3fb] text-[#0c2556]"><RotateCcw size={14} /></button>}
              <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="grid h-8 w-8 place-items-center rounded-full bg-[#0c2556] text-white"><X size={15} /></button>
            </div>
          </div>
          <div className="flex gap-1.5 overflow-x-auto border-b border-[#e3e9f4] px-3 py-2">
            {modes.map((x) => (
              <button key={x.id} type="button" onClick={() => { setMode(x.id); setAskPiq(false); setNoIv(false); setError(""); }} className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-extrabold tracking-wide ${x.id === mode ? "bg-[#0c2556] text-white" : "bg-[#eef3fb] text-[#2f3b57]"}`}>{x.label.toUpperCase()}</button>
            ))}
          </div>
          {!user ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
              <Face size={64} />
              <p className="text-base font-extrabold text-[#0c2556]">Hi, I am Sherpa</p>
              <p className="text-sm leading-relaxed text-[#2f3b57]">Sign in (it is free) and I will be your mentor and friend for the whole SSB journey.</p>
              <Link href="/login" onClick={() => setOpen(false)} className="rounded-full bg-[#ffd43b] px-6 py-2.5 text-sm font-extrabold text-[#0c2556]">Sign in</Link>
            </div>
          ) : (
            <>
              <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
                {status !== "on" && <p role="alert" className="rounded-xl bg-[#fff8de] px-3 py-2 text-xs font-bold leading-relaxed text-[#0c2556]">{status === "off" ? "Sherpa is resting for a while. Please try again later." : "Sherpa has reached today's limit. Please try again tomorrow."}</p>}
                <div className="flex items-end gap-2">
                  <Face size={30} />
                  <div className="max-w-[85%] rounded-2xl rounded-bl-sm bg-[#eef3fb] px-3.5 py-2.5 text-sm leading-relaxed text-[#2f3b57]">{m.hello(name, days)}</div>
                </div>
                {mode === "practice" && list.length === 0 && askPiq && (
                  <div className="space-y-2.5 rounded-2xl bg-[#fff8de] p-4">
                    <p className="text-base font-extrabold text-[#0c2556]">Make it personal?</p>
                    <p className="text-sm leading-relaxed text-[#2f3b57]">I can ask questions from your PIQ, like a real Interviewing Officer: your education, family work, hobbies, sports and plans. I do not use your name, date of birth, religion, income or phone number. Your details go to our AI provider only to run this interview.</p>
                    <button type="button" onClick={() => { piqRef.current = true; setAskPiq(false); send("Start"); }} className="w-full rounded-full bg-[#0c2556] py-2.5 text-sm font-extrabold text-white">Use my PIQ</button>
                    <button type="button" onClick={() => { piqRef.current = false; setAskPiq(false); send("Start"); }} className="w-full rounded-full border border-[#cfd9ec] bg-white py-2.5 text-sm font-bold text-[#0c2556]">General questions</button>
                  </div>
                )}
                {mode === "practice" && list.length === 0 && noIv && (
                  <div className="space-y-2.5 rounded-2xl bg-[#fff8de] p-4">
                    <p className="text-base font-extrabold text-[#0c2556]">{lim && lim.interviews.cap > 1 ? "That is today's interviews done" : "Your free interview is used"}</p>
                    <p className="text-sm leading-relaxed text-[#2f3b57]">{lim && lim.interviews.cap > 1 ? "Your mock interviews come back tomorrow." : `Your next free mock interview opens on ${lim?.interviews.next ?? "next week"}. A paid plan or pack gives you 2 a day.`} You can still ask me any doubt, and check your written answers.</p>
                  </div>
                )}
                {list.length === 0 && !askPiq && !noIv && (
                  <div className="flex flex-wrap gap-2 pl-10 pt-1">
                    {m.ideas.map((i) => <button key={i} type="button" onClick={() => (mode === "practice" && i === "Start" ? (lim && lim.interviews.left <= 0 ? setNoIv(true) : hasPiq ? setAskPiq(true) : (piqRef.current = false, send(i))) : (piqRef.current = false, send(i)))} className="rounded-full border border-[#cfd9ec] bg-white px-3 py-1.5 text-xs font-semibold text-[#0c2556] transition hover:bg-[#eef3fb]">{i}</button>)}
                  </div>
                )}
                {list.map((x, i) =>
                  x.role === "user" ? (
                    <div key={i} className="ml-auto w-fit max-w-[82%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-[#0c2556] px-3.5 py-2.5 text-sm leading-relaxed text-white">{x.content}</div>
                  ) : (
                    <div key={i} className="flex items-end gap-2">
                      <Face size={30} />
                      <div className="max-w-[85%] rounded-2xl rounded-bl-sm bg-[#eef3fb] px-3.5 py-2.5 text-sm leading-relaxed text-[#2f3b57]"><Rich text={mode === "practice" ? x.content.replace(/^(QUESTION|FEEDBACK|SUMMARY):\s*/gm, "**$1**\n") : x.content} /></div>
                    </div>
                  ),
                )}
                {busy && (
                  <div className="flex items-end gap-2">
                    <Face size={30} />
                    <div className="flex gap-1.5 rounded-2xl rounded-bl-sm bg-[#eef3fb] px-4 py-3.5" aria-label="Sherpa is typing">
                      {[0, 1, 2].map((d) => <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-[#7b88a3]" style={{ animationDelay: `${d * 0.15}s` }} />)}
                    </div>
                  </div>
                )}
                {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{error}</p>}
                <div ref={end} />
              </div>
              <form onSubmit={(e) => { e.preventDefault(); send(); }} className="border-t border-[#e3e9f4] p-3">
                <div className="flex items-center gap-2">
                  <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} maxLength={2500} rows={1} placeholder="Type your message" aria-label="Your message" className="max-h-32 min-h-11 flex-1 resize-none rounded-3xl border border-[#cfd9ec] px-4 py-3 text-sm leading-5 text-[#0c2556] outline-none focus:border-[#0c2556]" />
                  <button type="submit" disabled={busy || !text.trim()} aria-label="Send" className="grid h-11 w-11 place-items-center rounded-full bg-[#ffd43b] text-[#0c2556] transition active:scale-95 disabled:opacity-50"><Send size={18} /></button>
                </div>
                <p className="mt-2 text-center text-[11px] text-[#5b6882]">{note(lim, mode)}Sherpa is an AI and can make mistakes.</p>
              </form>
            </>
          )}
        </div>
      )}
    </div>
  );
}
