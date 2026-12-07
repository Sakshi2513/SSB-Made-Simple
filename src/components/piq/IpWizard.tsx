"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Loader2, MessageCircleQuestion } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ipVisible } from "@/content/interviewProfile";
import { loadMaster, saveMaster } from "@/lib/piqStore";
import { panel } from "./MissionCard";

// One question at a time; the next question depends on the answers so far.
export default function IpWizard({ onDone, start = 0 }: { onDone: () => void; start?: number }) {
  const { user } = useAuth();
  const [all, setAll] = useState<Record<string, string> | null>(null);
  const [consent, setConsent] = useState(false);
  const [i, setI] = useState(start);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) loadMaster(user.uid).then((m) => { setAll(m.data); setConsent(m.consent); }).catch((e) => setError(e.message));
  }, [user]);

  const qs = all ? ipVisible(all) : [];
  const q = qs[i];
  useEffect(() => { if (q && all) setText(q.options ? "" : all[q.k] ?? ""); }, [q, all]);

  if (!all) return <div className={`${panel} p-6 text-sm text-slate-500`}>{error || "Loading..."}</div>;

  async function finish(data: Record<string, string>) {
    setSaving(true);
    try {
      const keep = Object.fromEntries(Object.entries(data).filter(([k]) => !k.startsWith("ip_") || ipVisible(data).some((x) => x.k === k)));
      await saveMaster(user!.uid, { data: keep, consent }, { name: user!.displayName ?? "", email: user!.email ?? "" });
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
      setSaving(false);
    }
  }

  function answer(v: string) {
    const next = { ...all!, [q.k]: v.trim() };
    setAll(next);
    const list = ipVisible(next);
    const pos = list.findIndex((x) => x.k === q.k);
    if (pos + 1 >= list.length) return finish(next);
    saveMaster(user!.uid, { data: next, consent }, { name: user!.displayName ?? "", email: user!.email ?? "" }).catch(() => {});
    setI(pos + 1);
  }

  const pct = Math.round((i / Math.max(qs.length, 1)) * 100);

  return (
    <div className={`${panel} overflow-hidden`}>
      <div className="bg-gradient-to-r from-[#0c2556] to-[#1c4cb0] px-5 py-4 text-white">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-gold"><MessageCircleQuestion size={15} /> Step 2 · Your interview profile</p>
        <p className="mt-1 text-sm text-white/85">Quick, honest answers about the places where an IO usually grills candidates. Your questions are built from these and your PIQ.</p>
        <div className="mt-3 flex items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-gold transition-all" style={{ width: `${pct}%` }} /></div>
          <span className="text-xs font-bold">{i + 1} / {qs.length}</span>
        </div>
      </div>
      {q && (
        <div className="p-5 sm:p-6">
          <p className="text-xs font-black uppercase tracking-widest text-[#1c4cb0]">{q.group}</p>
          <h3 className="mt-1 text-lg font-black text-slate-900">{q.q}</h3>
          {q.hint && <p className="mt-0.5 text-sm text-slate-500">{q.hint}</p>}
          {q.options ? (
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {q.options.map((o) => (
                <button key={o} disabled={saving} onClick={() => answer(o)} className={`flex items-center justify-between rounded-xl border-2 px-4 py-3 text-left text-sm font-bold transition ${all[q.k] === o ? "border-[#1c4cb0] bg-blue-50 text-[#0c2556]" : "border-slate-200 text-slate-700 hover:border-[#1c4cb0]"}`}>
                  {o} {all[q.k] === o && <Check size={16} />}
                </button>
              ))}
            </div>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); if (text.trim().length >= 2) answer(text); }} className="mt-4">
              <textarea autoFocus rows={2} maxLength={300} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (text.trim().length >= 2) answer(text); } }} className="w-full rounded-xl border-2 border-slate-200 px-4 py-3 text-sm focus:border-[#1c4cb0] focus:outline-none" placeholder="Type your answer (write - if it does not apply)" />
              <button disabled={text.trim().length < 2 || saving} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#1c4cb0] px-4 py-2.5 text-sm font-bold text-white disabled:bg-slate-300">
                {saving ? <Loader2 size={16} className="animate-spin" /> : i + 1 === qs.length ? <Check size={16} /> : <ArrowRight size={16} />} {i + 1 === qs.length ? "Finish" : "Next"}
              </button>
            </form>
          )}
          <div className="mt-5 flex items-center justify-between text-sm">
            <button disabled={i === 0 || saving} onClick={() => setI(i - 1)} className="inline-flex items-center gap-1 font-bold text-slate-500 hover:text-slate-800 disabled:opacity-40"><ArrowLeft size={15} /> Back</button>
            <p className="text-xs text-slate-400">Answer honestly. The board values honesty over perfect answers.</p>
          </div>
          {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</p>}
        </div>
      )}
    </div>
  );
}
