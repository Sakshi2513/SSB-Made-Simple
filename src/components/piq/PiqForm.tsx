"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Lightbulb, Save } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cellKey, entryTypes, piqProgress, piqSections, results } from "@/content/piq";
import { loadAttempt, loadMaster, saveMaster, updateAttempt, type Attempt, type PiqData } from "@/lib/piqStore";
import { ghostBtn, goldBtn, inputCls, labelCls } from "@/components/admin/ui";

const card = "rounded-3xl border border-[#dfe6f2] bg-white p-5 shadow-[0_18px_40px_-28px_rgba(12,37,86,0.5)] md:p-6";
const attemptFields = [["ssbDate", "Date of SSB"], ["board", "Selection board (no. and place)"], ["entry", "Entry"], ["batch", "Batch no."], ["chest", "Chest no."], ["roll", "UPSC / other roll no."]] as const;

export default function PiqForm() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const attemptId = useSearchParams().get("attempt");
  const [data, setData] = useState<PiqData | null>(null);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [consent, setConsent] = useState(false);
  const [msg, setMsg] = useState("");
  const [dirty, setDirty] = useState(false);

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

  async function save() {
    if (!consent) return setMsg("Please tick the consent box at the bottom before saving.");
    setMsg("Saving...");
    try {
      if (attempt) await updateAttempt(user!.uid, { ...attempt, data: data! });
      const master = attempt ? (await loadMaster(user!.uid)).data : data!;
      await saveMaster(user!.uid, { data: master, consent: true }, { name: user!.displayName ?? "", email: user!.email ?? "" });
      setDirty(false);
      setMsg("Saved.");
    } catch (e) {
      setMsg(`Could not save: ${e instanceof Error ? e.message : "unknown error"}`);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/profile" className={ghostBtn}><ArrowLeft size={15} /> My PIQ</Link>
        <p className="font-bold text-[#0c2556]">{attempt ? `SSB entry: ${attempt.ssbDate}` : "Master PIQ"} · {piqProgress(data)}% complete</p>
      </div>

      {attempt && (
        <div className={card}>
          <h2 className="text-lg font-black text-[#0c2556]">1. This SSB entry</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {attemptFields.map(([k, label]) => (
              <div key={k}>
                <label className={labelCls} htmlFor={k}>{label}</label>
                <input id={k} list={k === "entry" ? "entry-types" : undefined} type={k === "ssbDate" ? "date" : "text"} className={inputCls} value={attempt[k]} onChange={(e) => { setAttempt({ ...attempt, [k]: e.target.value }); setDirty(true); }} />
              </div>
            ))}
            <datalist id="entry-types">{entryTypes.map((t) => <option key={t} value={t} />)}</datalist>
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

      {piqSections.map((s) => (
        <section key={s.id} className={card}>
          <h2 className="text-lg font-black text-[#0c2556]">{s.no}. {s.title}</h2>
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
                    <textarea id={f.k} rows={2} className={inputCls} value={data[f.k] ?? ""} onChange={(e) => set(f.k, e.target.value)} />
                  ) : (
                    <input id={f.k} type={f.type ?? "text"} className={inputCls} value={data[f.k] ?? ""} onChange={(e) => set(f.k, e.target.value)} />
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

      <div className="sticky bottom-20 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#dfe6f2] bg-white/95 p-3 shadow-lg md:bottom-4">
        <p role="status" className="text-sm font-bold text-[#0c2556]">{msg || (dirty ? "You have unsaved changes." : "")}</p>
        <button onClick={save} className={goldBtn}><Save size={16} /> Save PIQ</button>
      </div>
    </div>
  );
}
