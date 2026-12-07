"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Check, Compass, Download, Lightbulb, Loader2, Lock, RefreshCw, Sparkles } from "lucide-react";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import BuyButton from "@/components/BuyButton";
import { loadAttempts, loadMaster, type Attempt } from "@/lib/piqStore";
import { ipComplete, ipVisible } from "@/content/interviewProfile";
import IpWizard from "./IpWizard";
import { saveReport } from "@/lib/guidePdf";
import { panel, services } from "./MissionCard";

type Q = { section: string; q: string; why: string; tip: string; olq?: string; followUps?: string[] };
type Swot = { strengths: string[]; weaknesses: string[]; opportunities: string[]; threats: string[] };
type Guide = { summary: string; weakSpots: string[]; questions: Q[]; direction: string[]; swot?: Swot };
type State = { guide: Guide | null; total: number; counts?: [string, number][]; bank?: [string, string[]][] | null; bankCount?: number; full: boolean; remaining: number; at: number; ai: boolean };

const solid = "inline-flex items-center justify-center gap-2 rounded-lg bg-[#1c4cb0] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#0c2556] disabled:cursor-not-allowed disabled:bg-slate-300";
const bearer = async () => ({ Authorization: `Bearer ${await auth?.currentUser?.getIdToken()}` });

export default function PiqQuestions() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const otherUid = params.get("uid");
  const [attempts, setAttempts] = useState<Attempt[] | null>(null);
  const [id, setId] = useState(params.get("attempt") ?? "");
  const [state, setState] = useState<State | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [consent, setConsent] = useState(false);
  const [ip, setIp] = useState<{ done: boolean; n: number } | null>(null);
  const [editIp, setEditIp] = useState(false);
  const [filter, setFilter] = useState("");
  const [done, setDone] = useState<number[]>([]);
  useEffect(() => { queueMicrotask(() => { try { setDone(JSON.parse(localStorage.getItem(`dir-${id}`) ?? "[]")); } catch { setDone([]); } }); }, [id]);
  const toggleDone = (i: number) => setDone((cur) => { const next = cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i]; localStorage.setItem(`dir-${id}`, JSON.stringify(next)); return next; });
  const checkIp = useCallback(() => {
    if (user && !otherUid) loadMaster(user.uid).then((m) => setIp({ done: ipComplete(m.data), n: ipVisible(m.data).length })).catch(() => setIp({ done: false, n: 0 }));
  }, [user, otherUid]);
  useEffect(() => { queueMicrotask(checkIp); }, [checkIp]);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    loadAttempts(otherUid ?? user.uid).then((list) => {
      setAttempts(list);
      setId((cur) => cur || list[0]?.id || "");
    }).catch(() => setAttempts([]));
  }, [user, otherUid]);

  const load = useCallback(async () => {
    if (!id) return;
    setState(null);
    setError("");
    const res = await fetch(`/api/piq-guide?attempt=${id}${otherUid ? `&uid=${otherUid}` : ""}`, { headers: await bearer() });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) return setError(j.error ?? "Could not load.");
    setState(j);
  }, [id, otherUid]);

  useEffect(() => {
    if (user) queueMicrotask(load);
  }, [user, load]);

  async function generate() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/piq-guide", { method: "POST", headers: { ...(await bearer()), "Content-Type": "application/json" }, body: JSON.stringify({ attempt: id, consent }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error ?? "Could not generate. Please try again.");
      setState(j);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate.");
    } finally {
      setBusy(false);
    }
  }

  if (loading || !user) return <p className="py-16 text-center text-slate-500">Loading...</p>;
  if (attempts?.length === 0) {
    return (
      <div className={`${panel} p-8 text-center`}>
        <Sparkles className="mx-auto text-[#1c4cb0]" size={30} />
        <h2 className="mt-3 text-lg font-black text-slate-900">{otherUid ? "This student has no SSB entry yet" : "Add an SSB entry first"}</h2>
        <p className="mt-1 text-sm text-slate-500">Questions are made for each SSB entry from your PIQ.</p>
        <Link href="/profile" className={`${solid} mt-5`}>Add SSB entry</Link>
      </div>
    );
  }

  const g = state?.guide;
  const a = attempts?.find((x) => x.id === id);
  const title = a ? [services[a.service]?.name, a.entry, a.course, a.ssbDate].filter(Boolean).join(" · ") : "SSB entry";
  const sections = g ? [...new Set(g.questions.map((q) => q.section))] : [];
  const locked = state && !state.full;

  const shown = g ? g.questions.map((q, i) => ({ ...q, n: i + 1 })).filter((q) => !filter || q.section === filter) : [];
  const swotCards = [["strengths", "Strengths", "border-emerald-200 bg-emerald-50 text-emerald-900"], ["weaknesses", "Weaknesses", "border-red-200 bg-red-50 text-red-900"], ["opportunities", "Opportunities", "border-sky-200 bg-sky-50 text-sky-900"], ["threats", "Threats", "border-amber-200 bg-amber-50 text-amber-900"]] as const;
  const step = (n: number, label: string, done: boolean, active: boolean) => (
    <li className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${done ? "bg-emerald-50 text-emerald-700" : active ? "bg-[#1c4cb0] text-white" : "bg-slate-100 text-slate-500"}`}>
      <span className={`grid h-5 w-5 place-items-center rounded-full text-[0.65rem] ${done ? "bg-emerald-600 text-white" : active ? "bg-white text-[#1c4cb0]" : "bg-white text-slate-500"}`}>{done ? <Check size={12} strokeWidth={3} /> : n}</span>{label}
    </li>
  );

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0c2556] via-[#12347a] to-[#1c4cb0] p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/5" />
        <div className="pointer-events-none absolute -bottom-20 right-24 h-48 w-48 rounded-full bg-gold/10" />
        <div className="relative flex flex-wrap items-start justify-between gap-5">
          <div className="min-w-0 max-w-xl">
            <p className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-gold"><Sparkles size={14} /> AI interview questions</p>
            <h2 className="mt-2 text-2xl font-black leading-tight sm:text-3xl">Face the IO before the IO</h2>
            <p className="mt-2 text-sm text-white/75">Questions an Interviewing Officer is likely to ask you, with the follow-ups, built from your PIQ and loophole check.</p>
            {attempts && (attempts.length > 1 || otherUid) && (
              <select aria-label="SSB entry" className="mt-4 rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-sm font-semibold text-white [&>option]:text-slate-900" value={id} onChange={(e) => setId(e.target.value)}>
                {attempts.map((x) => <option key={x.id} value={x.id}>{[x.entry || "SSB", x.ssbDate].join(" · ")}</option>)}
              </select>
            )}
            {a && !(attempts && (attempts.length > 1 || otherUid)) && <p className="mt-4 inline-block rounded-lg bg-white/10 px-3 py-1.5 text-sm font-semibold">{title}</p>}
          </div>
          {g && (
            <div className="flex flex-col items-stretch gap-3">
              <div className="grid grid-cols-3 gap-2 text-center">
                {[[state!.total, "Questions"], [sections.length, "Sections"], [g.weakSpots.length, "Weak spots"]].map(([n, l]) => (
                  <div key={l} className="rounded-xl bg-white/10 px-3 py-2.5 backdrop-blur"><p className="text-xl font-black">{n}</p><p className="text-[0.62rem] font-bold uppercase tracking-wider text-white/60">{l}</p></div>
                ))}
              </div>
              {state!.full ? (
                <button onClick={() => saveReport(g, title, otherUid ? "" : user.displayName ?? "", undefined, state!.bank ?? undefined)} className="btn-gold inline-flex items-center justify-center gap-2 !py-2.5 !text-sm"><Download size={16} /> Download PDF report</button>
              ) : (
                <BuyButton productId="piq-guide" label="Unlock all for ₹99" price={99} className="btn-gold btn-shine w-full !py-2.5 !text-sm" />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Steps and generate */}
      <div className={panel}>
        <div className="space-y-4 p-5">
          {!otherUid && (
            <ol className="flex flex-wrap gap-2">
              {step(1, "Fill PIQ", true, false)}
              {step(2, "Loophole check", Boolean(ip?.done && !editIp), Boolean(ip && (!ip.done || editIp)))}
              {step(3, g ? "Questions ready" : "Generate", Boolean(g), Boolean(ip?.done && !editIp && !g))}
            </ol>
          )}
          {!state && !error && <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" /> Loading...</p>}
          {state && !otherUid && (
            <>
              {!state.ai && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800">The question generator is being set up. Please check back soon.</p>}
              {ip && (!ip.done || editIp) && <IpWizard onDone={() => { setEditIp(false); checkIp(); }} />}
              {ip?.done && !editIp && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-slate-600"><b className="text-slate-900">{ip.n}</b> loophole answers saved. <button onClick={() => setEditIp(true)} className="font-bold text-[#1c4cb0] hover:underline">Edit</button> · <Link href="/profile/piq" className="font-bold text-[#1c4cb0] hover:underline">Edit PIQ</Link></p>
                  {state.remaining === 0 && <p className="text-xs font-semibold text-slate-500">All 3 generations used for this entry.</p>}
                </div>
              )}
              {state.ai && state.remaining > 0 && ip?.done && !editIp && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <label className="flex items-start gap-2.5 text-sm text-slate-600">
                    <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1" />
                    <span>I agree that my PIQ answers are sent to an AI service to create these questions. They are not used to train AI. See the <Link href="/privacy-policy" className="font-bold text-[#1c4cb0] underline">privacy policy</Link>.</span>
                  </label>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <button onClick={generate} disabled={!consent || busy} className={solid}>
                      {busy ? <Loader2 size={16} className="animate-spin" /> : g ? <RefreshCw size={16} /> : <Sparkles size={16} />}
                      {busy ? "Reading your PIQ... (about 30 seconds)" : g ? "Generate again" : "Generate my questions"}
                    </button>
                    <span className="text-xs font-semibold text-slate-500">{state.remaining} of 3 left for this entry</span>
                  </div>
                </div>
              )}
            </>
          )}
          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</p>}
        </div>
      </div>

      {g && (
        <>
          {/* Overview */}
          <div className="space-y-4">
            {/* Summary */}
            <div className={`${panel} relative overflow-hidden p-5 sm:p-6`}>
              <div className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-[#1c4cb0] to-gold" />
              <div className="flex items-start gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-[#1c4cb0]"><Sparkles size={20} /></span>
                <div className="min-w-0">
                  <p className="text-xs font-black uppercase tracking-widest text-[#1c4cb0]">Your profile in short</p>
                  <p className="mt-1.5 text-[0.95rem] leading-relaxed text-slate-700">{g.summary}</p>
                </div>
              </div>
            </div>

            {/* SWOT */}
            {g.swot && Object.values(g.swot).some((v) => v.length) ? (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {swotCards.map(([k, label, c]) => (
                  <div key={k} className={`rounded-2xl border p-4 ${c}`}>
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-black uppercase tracking-wider">{label}</p>
                      <span className="grid h-7 w-7 place-items-center rounded-lg bg-white/70 text-sm font-black">{label[0]}</span>
                    </div>
                    {g.swot![k].length ? <ul className="mt-3 space-y-1.5 text-sm leading-snug">{g.swot![k].map((x) => <li key={x} className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-current" />{x}</li>)}</ul> : <p className="mt-3 flex items-center gap-1.5 text-sm opacity-70"><Lock size={13} /> In the full report</p>}
                  </div>
                ))}
              </div>
            ) : (
              !otherUid && state!.remaining > 0 && <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-3 text-sm text-slate-500">Your SWOT analysis is in newer reports. Use <b>Generate again</b> to get it.</p>
            )}

            <div className="grid items-start gap-4 lg:grid-cols-2">
              {/* Weak spots */}
              {g.weakSpots.length > 0 && (
                <div className={`${panel} overflow-hidden`}>
                  <div className="flex items-center justify-between border-b border-slate-100 bg-amber-50/60 px-5 py-3.5">
                    <p className="flex items-center gap-2 text-sm font-black text-amber-800"><AlertTriangle size={16} /> Fix or be ready to explain</p>
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-black text-amber-800">{g.weakSpots.length}</span>
                  </div>
                  <ul className="divide-y divide-slate-100">
                    {g.weakSpots.map((w, i) => (
                      <li key={w} className="flex gap-3 px-5 py-3 text-sm text-slate-700">
                        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-amber-100 text-[0.7rem] font-black text-amber-800">{i + 1}</span>
                        <span className="pt-0.5 leading-snug">{w}</span>
                      </li>
                    ))}
                  </ul>
                  {locked && <p className="border-t border-slate-100 px-5 py-2.5 text-xs text-slate-400">More in the full report.</p>}
                </div>
              )}

              {/* Direction */}
              {g.direction.length > 0 && (
                <div className={`${panel} overflow-hidden`}>
                  <div className="flex items-center justify-between border-b border-slate-100 bg-blue-50/60 px-5 py-3.5">
                    <p className="flex items-center gap-2 text-sm font-black text-[#0c2556]"><Compass size={16} className="text-[#1c4cb0]" /> Your direction</p>
                    <span className="text-xs font-bold text-slate-500">{done.filter((x) => x < g.direction.length).length} / {g.direction.length} done</span>
                  </div>
                  <ol className="relative px-5 py-4">
                    <span className="absolute bottom-6 left-[1.95rem] top-6 w-px bg-slate-200" />
                    {g.direction.map((d, i) => {
                      const on = done.includes(i);
                      return (
                        <li key={d} className="relative flex gap-3 py-1.5">
                          <button onClick={() => toggleDone(i)} aria-pressed={on} aria-label={`Mark step ${i + 1} done`} className={`relative z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 text-[0.7rem] font-black transition ${on ? "border-emerald-600 bg-emerald-600 text-white" : "border-[#1c4cb0] bg-white text-[#1c4cb0] hover:bg-blue-50"}`}>{on ? <Check size={13} strokeWidth={3} /> : i + 1}</button>
                          <span className={`pt-0.5 text-sm leading-snug ${on ? "text-slate-400 line-through" : "text-slate-700"}`}>{d}</span>
                        </li>
                      );
                    })}
                  </ol>
                  {locked && <p className="border-t border-slate-100 px-5 py-2.5 text-xs text-slate-400">Full direction in the report.</p>}
                </div>
              )}
            </div>
          </div>

          {/* Questions */}
          <div className={panel}>
            {!locked && <div className="sticky top-[69px] z-10 border-b border-slate-100 bg-white/95 px-5 py-3 backdrop-blur lg:top-[88px]">
              <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                <button onClick={() => setFilter("")} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${!filter ? "bg-[#0c2556] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>All · {g.questions.length}</button>
                {sections.map((sec) => (
                  <button key={sec} onClick={() => setFilter(sec)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${filter === sec ? "bg-[#0c2556] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{sec} · {g.questions.filter((q) => q.section === sec).length}</button>
                ))}
              </div>
            </div>}
            {locked && <p className="border-b border-slate-100 px-5 py-3 text-sm font-bold text-slate-700">Free preview · {g.questions.length} of {state!.total} questions</p>}
            <ol className="space-y-3 p-4 sm:p-5">
              {shown.map((q, i) => (
                <li key={q.n}>
                  {!filter && (i === 0 || shown[i - 1].section !== q.section) && <p className="mb-2 mt-3 text-xs font-black uppercase tracking-widest text-slate-400 first:mt-0">{q.section}</p>}
                  <details className="group rounded-xl border border-slate-200 bg-white transition open:border-[#1c4cb0]/40 open:shadow-sm" open={state!.full && i < 1}>
                    <summary className="flex cursor-pointer list-none gap-3 p-4 [&::-webkit-details-marker]:hidden">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#0c2556] text-xs font-black text-gold">{q.n}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-extrabold leading-snug text-slate-900">{q.q}</span>
                        <span className="mt-1.5 flex flex-wrap items-center gap-2">
                          {q.olq && <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[0.68rem] font-bold text-indigo-700">{q.olq}</span>}
                          <span className="text-[0.7rem] font-bold text-[#1c4cb0] group-open:hidden">Show why, follow-ups and tip</span>
                        </span>
                      </span>
                    </summary>
                    <div className="space-y-2.5 border-t border-slate-100 px-4 pb-4 pl-14 pt-3 text-xs">
                      {q.why && <p className="text-slate-600"><b className="text-slate-800">Why the IO asks:</b> {q.why}</p>}
                      {q.followUps && q.followUps.length > 0 && (
                        <div className="rounded-lg border-l-2 border-[#1c4cb0] bg-slate-50 px-3 py-2">
                          <p className="text-[0.65rem] font-black uppercase tracking-wider text-slate-400">Then the IO may ask</p>
                          {q.followUps.map((f) => <p key={f} className="mt-0.5 text-slate-700">→ {f}</p>)}
                        </div>
                      )}
                      {q.tip ? <p className="flex gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-emerald-800"><Lightbulb size={13} className="mt-0.5 shrink-0" /> {q.tip}</p> : locked && <p className="flex items-center gap-1.5 text-slate-400"><Lock size={12} /> Follow-ups and how to prepare are in the full report.</p>}
                    </div>
                  </details>
                </li>
              ))}
            </ol>
            {locked && (
              <div className="border-t border-slate-200 bg-gradient-to-br from-[#0c2556] to-[#1c4cb0] p-6 text-white sm:p-8">
                <div className="mx-auto max-w-2xl text-center">
                  <Lock className="mx-auto text-gold" size={26} />
                  <p className="mt-2 text-xl font-black">{state!.total - g.questions.length} more questions are waiting for you</p>
                  <p className="mt-1 text-sm text-white/75">With the IO&apos;s follow-ups, how to prepare, rapid-fire CIQs, your full SWOT, every weak spot, your direction and the PDF report. All your SSB entries, 90 days.</p>
                  {state!.counts && (
                    <ul className="mt-4 flex flex-wrap justify-center gap-1.5">
                      {state!.counts.map(([sec, n]) => <li key={sec} className="flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold"><Lock size={10} /> {sec} · {n}</li>)}
                      {state!.bankCount ? <li className="flex items-center gap-1 rounded-full bg-gold/20 px-2.5 py-1 text-xs font-bold text-gold"><Lock size={10} /> + IO question bank · {state!.bankCount}</li> : null}
                    </ul>
                  )}
                  <BuyButton productId="piq-guide" label="Unlock full set for ₹99" price={99} className="btn-gold btn-shine mx-auto mt-5 w-full max-w-xs !py-3 !text-sm" />
                  <p className="mt-2 text-xs text-white/60">Included free in the 30-Day SSB Action Plan.</p>
                </div>
              </div>
            )}
          </div>
          {state!.bank && (
            <div className={panel}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
                <div>
                  <p className="text-xs font-black uppercase tracking-widest text-[#1c4cb0]">Bonus</p>
                  <h3 className="text-lg font-black text-slate-900">IO question bank · {state!.bankCount} standard questions</h3>
                  <p className="text-sm text-slate-500">The common questions IOs ask every candidate. Prepare an honest answer for each.</p>
                </div>
              </div>
              <div className="divide-y divide-slate-100">
                {state!.bank.map(([cat, qs]) => (
                  <details key={cat} className="group">
                    <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
                      {cat}<span className="flex items-center gap-2 text-xs text-slate-400">{qs.length}<span className="transition group-open:rotate-90">›</span></span>
                    </summary>
                    <ol className="list-decimal space-y-1.5 px-5 pb-4 pl-10 text-sm text-slate-700">{qs.map((q) => <li key={q}>{q}</li>)}</ol>
                  </details>
                ))}
              </div>
            </div>
          )}
          <p className="px-1 text-center text-xs text-slate-400">Made by AI from your PIQ, as practice guidance. Always answer the board honestly, in your own words.</p>
        </>
      )}
    </div>
  );
}
