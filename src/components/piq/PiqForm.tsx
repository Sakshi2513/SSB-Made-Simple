"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Circle, Lightbulb, Printer, Save } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { autoDash, blankFields, cellKey, piqProgress, results, sectionsFor } from "@/content/piq";
import { loadAttempt, loadMaster, saveMaster, updateAttempt, type Attempt, type PiqData } from "@/lib/piqStore";
import { panel, started } from "@/components/piq/MissionCard";
import { ghostBtn, goldBtn, inputCls, labelCls } from "@/components/admin/ui";

const card = `${panel} p-5 md:p-6`;
const attemptFields = [["ssbDate", "Date of SSB"], ["board", "Selection board (no. and place)"], ["entry", "Entry"], ["course", "Course"], ["batch", "Batch no."], ["chest", "Chest no."], ["roll", "UPSC / other roll no."]] as const;

export default function PiqForm() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const attemptId = useSearchParams().get("attempt");
  const [data, setData] = useState<PiqData | null>(null);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [consent, setConsent] = useState(false);
  const [msg, setMsg] = useState("");
  const [dirty, setDirty] = useState(false);
  const [ask, setAsk] = useState(0);
  const [done, setDone] = useState<{ pct: number; to: string } | null>(null);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const master = await loadMaster(user.uid);
      setConsent(master.consent);
      if (!attemptId) return setData(master.data);
      const a = await loadAttempt(user.uid, attemptId);
      if (!a) return setMsg("This SSB entry was not found.");
      setAttempt(a);
      setData(a.data);
    })().catch((e) => setMsg(e.message));
  }, [user, attemptId]);

  const ready = data !== null;
  useEffect(() => {
    if (ready && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [ready]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  if (!user || !data) return <p className="py-16 text-center text-[#6b7589]">{msg || "Loading..."}</p>;

  const set = (k: string, v: string) => {
    setData({ ...data, [k]: v });
    setDirty(true);
    setMsg("");
  };

  async function save(fillDash?: boolean) {
    if (!consent) return setMsg("Please tick the consent box at the bottom before saving.");
    let d = autoDash(data!);
    if (fillDash === undefined && blankFields(d).length) { setData(d); return setAsk(blankFields(d).length); }
    if (fillDash) d = { ...d, ...Object.fromEntries(blankFields(d).map((k) => [k, "-"])) };
    setAsk(0);
    setData(d);
    setMsg("Saving...");
    try {
      if (attempt) await updateAttempt(user!.uid, { ...attempt, data: d });
      const master = attempt ? (await loadMaster(user!.uid)).data : d;
      await saveMaster(user!.uid, { data: master, consent: true }, { name: user!.displayName ?? "", email: user!.email ?? "" });
      setDirty(false);
      setMsg("Saved.");
      const pct = piqProgress(d);
      const to = pct === 100 ? `/profile/questions${attempt ? `?attempt=${attempt.id}` : ""}` : "/profile";
      setDone({ pct, to });
      setTimeout(() => router.push(to), 2500);
    } catch (e) {
      setMsg(`Could not save: ${e instanceof Error ? e.message : "unknown error"}`);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start">
      <aside className="sticky top-[69px] z-20 min-w-0 lg:top-24">
        <div className={`${panel} overflow-hidden`}>
          <div className="hidden border-b border-slate-200 p-4 lg:block">
            <p className="text-sm font-extrabold text-slate-900">{attempt ? `SSB entry: ${attempt.ssbDate}` : "Master PIQ"}</p>
            <p className="mt-0.5 text-xs font-semibold text-slate-500">{piqProgress(data)}% complete</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#1c4cb0] transition-all" style={{ width: `${piqProgress(data)}%` }} /></div>
          </div>
          <nav aria-label="PIQ sections" className="flex gap-1 overflow-x-auto p-2 lg:max-h-[calc(100vh-16rem)] lg:flex-col lg:overflow-y-auto">
            {sectionsFor(data).map((s) => (
              <a key={s.id} href={`#piq-${s.id}`} className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 lg:whitespace-normal">
                {started(data, s) ? <CheckCircle2 size={16} className="shrink-0 text-emerald-600" /> : <Circle size={16} className="shrink-0 text-slate-300" />} {s.title}
              </a>
            ))}
          </nav>
        </div>
      </aside>

      <div className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/profile" className={ghostBtn}><ArrowLeft size={15} /> My profile</Link>
        <p className="text-sm font-bold text-slate-600 lg:hidden">{piqProgress(data)}% complete</p>
        <Link href={attempt ? `/profile/print?attempt=${attempt.id}` : "/profile/print"} className={ghostBtn}><Printer size={15} /> View / PDF</Link>
      </div>

      {attempt && (
        <div className={card}>
          <h2 className="text-base font-extrabold text-slate-900">1. This SSB entry</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {attemptFields.map(([k, label]) => (
              <div key={k}>
                <label className={labelCls} htmlFor={k}>{label}</label>
                <input id={k} type={k === "ssbDate" ? "date" : "text"} className={inputCls} value={attempt[k]} onChange={(e) => { setAttempt({ ...attempt, [k]: e.target.value }); setDirty(true); }} />
              </div>
            ))}
            <div>
              <label className={labelCls} htmlFor="service">Service</label>
              <select id="service" className={inputCls} value={attempt.service} onChange={(e) => { setAttempt({ ...attempt, service: e.target.value }); setDirty(true); }}>
                <option value="">Select</option>
                <option value="army">Army</option>
                <option value="navy">Navy</option>
                <option value="iaf">Air Force</option>
              </select>
            </div>
            <div>
              <label className={labelCls} htmlFor="result">Result</label>
              <select id="result" className={inputCls} value={attempt.result} onChange={(e) => { setAttempt({ ...attempt, result: e.target.value }); setDirty(true); }}>
                <option value="">Not yet</option>
                {results.map((r) => <option key={r}>{r}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className={labelCls} htmlFor="notes">My notes (what was asked, what to improve)</label>
              <textarea id="notes" rows={4} className={inputCls} value={attempt.notes} onChange={(e) => { setAttempt({ ...attempt, notes: e.target.value }); setDirty(true); }} />
            </div>
          </div>
        </div>
      )}

      {sectionsFor(data).map((s) => (
        <section key={s.id} id={`piq-${s.id}`} className={`${card} scroll-mt-44 lg:scroll-mt-24`}>
          <h2 className="text-base font-extrabold text-slate-900">{s.no}. {s.title}</h2>
          {s.tip && <p className="mt-2 flex items-start gap-2 rounded-xl bg-[#fff8e1] p-3 text-sm text-[#6b5200]"><Lightbulb size={16} className="mt-0.5 shrink-0" /> {s.tip}</p>}
          {s.fields && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {s.fields.map((f) => (
                <div key={f.k} className={f.type === "area" ? "sm:col-span-2" : ""}>
                  <label className={labelCls} htmlFor={f.k}>{f.label}</label>
                  {f.type === "select" ? (
                    <select id={f.k} className={inputCls} value={data[f.k] ?? ""} onChange={(e) => set(f.k, e.target.value)}>
                      <option value="">Select</option>
                      {f.options!.map((o) => <option key={o}>{o}</option>)}
                    </select>
                  ) : f.type === "area" ? (
                    <textarea id={f.k} rows={2} placeholder={f.ex} className={inputCls} value={data[f.k] ?? ""} onChange={(e) => set(f.k, e.target.value)} />
                  ) : (
                    <input id={f.k} type={f.type ?? "text"} placeholder={f.ex} className={inputCls} value={data[f.k] ?? ""} onChange={(e) => set(f.k, e.target.value)} />
                  )}
                  {f.tip && <p className="mt-1 text-xs text-[#6b7589]">{f.tip}</p>}
                </div>
              ))}
            </div>
          )}
          {s.table && (
            <div className="mt-4 space-y-3">
              {s.table.rows.map((row, i) => (
                <fieldset key={row} className="rounded-2xl border border-[#dfe6f2] bg-[#fbfcfe] p-3">
                  <legend className="px-1 text-sm font-extrabold text-[#1c4cb0]">{/^\d+$/.test(row) ? `${s.table!.head[1]} ${row}` : row}</legend>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {s.table!.cols.map((c, j) => {
                      const k = cellKey(s.table!.k, i, c);
                      return (
                        <div key={c}>
                          <label className={labelCls} htmlFor={k}>{s.table!.head[j + 1]}</label>
                          <input id={k} className={inputCls} value={data[k] ?? ""} onChange={(e) => set(k, e.target.value)} />
                        </div>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
            </div>
          )}
        </section>
      ))}

      <label className="flex items-start gap-3 rounded-2xl border border-[#dfe6f2] bg-white p-4 text-sm text-[#33415c]">
        <input type="checkbox" checked={consent} onChange={(e) => { setConsent(e.target.checked); setDirty(true); }} className="mt-1" />
        <span>I agree that SSB Made Simple may store these details, and that the SSB Made Simple mentor (admin) may view my PIQ, SSB entries and notes to guide me. See the <Link href="/privacy-policy" className="font-bold text-[#1c4cb0] underline">privacy policy</Link>.</span>
      </label>

      {ask > 0 && (
        <div role="dialog" className="fixed inset-0 z-50 grid place-items-center bg-[#0c2556]/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl">
            <Lightbulb size={40} className="mx-auto text-amber-500" />
            <p className="mt-3 text-lg font-black text-[#0c2556]">{ask} field{ask > 1 ? "s are" : " is"} still empty</p>
            <p className="mt-1 text-sm text-slate-600">In the real PIQ you write a dash ( - ) where something does not apply. Fill the empty fields, or let us put a dash in them so your PIQ is 100% complete.</p>
            <button onClick={() => save(true)} className={`${goldBtn} mt-4 w-full justify-center`}>Put a dash and save</button>
            <button onClick={() => save(false)} className={`${ghostBtn} mt-2 w-full justify-center`}>Save without dashes</button>
            <button onClick={() => setAsk(0)} className="mt-2 text-sm font-bold text-[#1c4cb0] underline">I will fill them</button>
          </div>
        </div>
      )}

      {done && (
        <div role="status" className="fixed inset-0 z-50 grid place-items-center bg-[#0c2556]/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl">
            <CheckCircle2 size={44} className="mx-auto text-emerald-600" />
            <p className="mt-3 text-lg font-black text-[#0c2556]">PIQ saved</p>
            <p className="mt-1 text-sm font-semibold text-slate-600">{done.pct}% complete</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#1c4cb0]" style={{ width: `${done.pct}%` }} /></div>
            <p className="mt-4 text-sm text-slate-600">{done.pct === 100 ? "Taking you to your AI interview questions..." : "Taking you back to your profile..."}</p>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-amber-100"><div className="h-full animate-[piqgo_2.5s_linear_forwards] rounded-full bg-amber-400" /></div>
            <button onClick={() => router.push(done.to)} className={`${goldBtn} mt-4 w-full justify-center`}>Continue now</button>
          </div>
          <style>{"@keyframes piqgo{from{width:0}to{width:100%}}"}</style>
        </div>
      )}

      <div className="sticky bottom-20 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#dfe6f2] bg-white/95 p-3 shadow-lg md:bottom-4 md:pr-20">
        <p role="status" className="text-sm font-bold text-[#0c2556]">{msg || (dirty ? "You have unsaved changes." : "")}</p>
        <button onClick={() => save()} className={goldBtn}><Save size={16} /> Save PIQ</button>
      </div>
      </div>
    </div>
  );
}
