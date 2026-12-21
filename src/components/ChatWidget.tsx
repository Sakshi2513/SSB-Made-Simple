"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Send, Sparkles, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { auth } from "@/lib/firebase";

type Msg = { role: "user" | "assistant"; content: string };
type Mode = "ask" | "site" | "mentor" | "practice";

const modes: { id: Mode; label: string; hello: string; ideas: string[] }[] = [
  { id: "ask", label: "SSB doubts", hello: "Ask me anything about the SSB process, tests or preparation.", ideas: ["How is PPDT scored?", "What are OLQs?", "How do I start preparing?"] },
  { id: "mentor", label: "My plan", hello: "Tell me where you are in your preparation and I will suggest your next steps.", ideas: ["Make me a 2-week plan", "I keep getting screened out", "How should I use my time?"] },
  { id: "practice", label: "Mock interview", hello: "Say \"start\" and I will interview you like an Interviewing Officer, one question at a time.", ideas: ["Start", "Ask me about my family", "Ask me about my hobbies"] },
  { id: "site", label: "Site help", hello: "Ask about plans, payments, downloads or where to find something.", ideas: ["What does the 30-day plan include?", "How do I pay?", "What is your refund policy?"] },
];

export default function ChatWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("ask");
  const [chats, setChats] = useState<Record<Mode, Msg[]>>({ ask: [], mentor: [], practice: [], site: [] });
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [left, setLeft] = useState<number | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const m = modes.find((x) => x.id === mode)!;
  const list = chats[mode];

  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [list.length, busy, open]);

  useEffect(() => {
    if (!open || !user) return;
    (async () => {
      try {
        const res = await fetch("/api/chat", { headers: { Authorization: `Bearer ${await auth?.currentUser?.getIdToken()}` } });
        if (res.ok) setLeft(((await res.json()) as { left: number }).left);
      } catch {}
    })();
  }, [open, user]);

  async function send(raw?: string) {
    const q = (raw ?? text).trim();
    if (!q || busy) return;
    setText("");
    setError("");
    const next = [...list, { role: "user", content: q } as Msg];
    setChats((c) => ({ ...c, [mode]: next }));
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${await auth?.currentUser?.getIdToken()}` },
        body: JSON.stringify({ mode, messages: next }),
      });
      const data = (await res.json().catch(() => ({}))) as { reply?: string; error?: string; left?: number };
      if (typeof data.left === "number") setLeft(data.left);
      if (!res.ok || !data.reply) throw new Error(data.error || "Could not answer. Please try again.");
      setChats((c) => ({ ...c, [mode]: [...next, { role: "assistant", content: data.reply! }] }));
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
          className="group fixed bottom-[5.25rem] left-3 z-30 flex items-center gap-2 transition active:scale-95 md:bottom-6 md:left-5"
        >
          <span style={{ "--glow": "rgba(255,212,59,0.75)" } as React.CSSProperties} className="social-pulse grid h-16 w-16 place-items-center rounded-full bg-white shadow-xl ring-[3px] ring-[#ffd43b] transition group-hover:scale-110">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/chest-number.webp" alt="" width={46} height={46} className="h-[46px] w-[46px] object-contain" />
          </span>
          <span className="rounded-full bg-[#0c2556] px-3.5 py-2 text-xs font-extrabold tracking-wider text-white shadow-lg ring-2 ring-white/70">ASK SHERPA</span>
        </button>
      )}
      {open && (
        <div role="dialog" aria-label="Mentor chat" className="fixed inset-x-2 bottom-[4.5rem] z-40 flex h-[min(78vh,640px)] flex-col overflow-hidden rounded-3xl border border-[#e3e9f4] bg-white shadow-2xl md:inset-x-auto md:bottom-6 md:left-5 md:w-[400px]">
          <div className="flex items-center gap-3 bg-[#0c2556] px-4 py-3 text-white">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#ffd43b] text-[#0c2556]"><Sparkles size={18} /></span>
            <div className="flex-1">
              <p className="text-xs font-extrabold tracking-wider text-[#ffd43b]">YOUR MENTOR</p>
              <p className="text-sm font-bold leading-tight">Ask Sherpa</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="grid h-8 w-8 place-items-center rounded-full bg-white/15"><X size={16} /></button>
          </div>
          <div className="flex gap-1.5 overflow-x-auto border-b border-[#e3e9f4] px-3 py-2">
            {modes.map((x) => (
              <button key={x.id} type="button" onClick={() => { setMode(x.id); setError(""); }} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${x.id === mode ? "bg-[#0c2556] text-white" : "bg-[#eef3fb] text-[#2f3b57]"}`}>{x.label}</button>
            ))}
          </div>
          {!user ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
              <p className="text-base font-bold text-[#0c2556]">Sign in to chat with Sherpa</p>
              <p className="text-sm text-[#2f3b57]">It is free. Sign in so we can keep your daily questions fair for everyone.</p>
              <Link href="/login" onClick={() => setOpen(false)} className="rounded-full bg-[#ffd43b] px-5 py-2.5 text-sm font-extrabold text-[#0c2556]">Sign in</Link>
            </div>
          ) : (
            <>
              <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
                <div className="max-w-[88%] rounded-2xl rounded-tl-sm bg-[#eef3fb] px-3.5 py-2.5 text-sm leading-relaxed text-[#2f3b57]">{m.hello}</div>
                {list.length === 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {m.ideas.map((i) => <button key={i} type="button" onClick={() => send(i)} className="rounded-full border border-[#cfd9ec] px-3 py-1.5 text-xs font-semibold text-[#0c2556]">{i}</button>)}
                  </div>
                )}
                {list.map((x, i) => (
                  <div key={i} className={x.role === "user" ? "ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-[#0c2556] px-3.5 py-2.5 text-sm leading-relaxed text-white" : "max-w-[88%] whitespace-pre-wrap rounded-2xl rounded-tl-sm bg-[#eef3fb] px-3.5 py-2.5 text-sm leading-relaxed text-[#2f3b57]"}>{x.content}</div>
                ))}
                {busy && <div className="w-fit rounded-2xl rounded-tl-sm bg-[#eef3fb] px-3.5 py-2.5 text-sm text-[#2f3b57]">Sherpa is typing...</div>}
                {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{error}</p>}
                <div ref={end} />
              </div>
              <form onSubmit={(e) => { e.preventDefault(); send(); }} className="border-t border-[#e3e9f4] p-3">
                <div className="flex items-center gap-2">
                  <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="Type your question" aria-label="Your question" className="h-11 flex-1 rounded-full border border-[#cfd9ec] px-4 text-sm outline-none focus:border-[#0c2556]" />
                  <button type="submit" disabled={busy || !text.trim()} aria-label="Send" className="grid h-11 w-11 place-items-center rounded-full bg-[#ffd43b] text-[#0c2556] disabled:opacity-50"><Send size={18} /></button>
                </div>
                <p className="mt-2 text-center text-[11px] text-[#5b6882]">{left !== null ? `${left} questions left today · ` : ""}AI can make mistakes. Please check important details.</p>
              </form>
            </>
          )}
        </div>
      )}
    </div>
  );
}
