"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarClock, FileText, Pencil, Plus, Printer, Trash2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { dayPlan, entryTypes, piqProgress } from "@/content/piq";
import { addAttempt, daysLeft, loadAttempts, loadMaster, upcomingAttempts, removeAttempt, updateAttempt, type Attempt, type Master } from "@/lib/piqStore";
import { goldBtn, ghostBtn, inputCls, labelCls, primaryBtn } from "@/components/admin/ui";

const card = "rounded-3xl border border-[#dfe6f2] bg-white p-5 shadow-[0_18px_40px_-28px_rgba(12,37,86,0.5)] md:p-6";
const blank = { ssbDate: "", board: "", entry: "" };

export default function PiqHome() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [master, setMaster] = useState<Master | null>(null);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [planFor, setPlanFor] = useState("");

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    Promise.all([loadMaster(user.uid), loadAttempts(user.uid)])
      .then(([m, a]) => {
        setMaster(m);
        setAttempts(a);
      })
      .catch((e) => setError(e.message));
  }, [user]);

  if (error) return <p className="py-12 text-center text-red-600">Could not load your PIQ: {error}</p>;
  if (!user || !master) return <p className="py-16 text-center text-[#6b7589]">Loading your PIQ...</p>;

  const progress = piqProgress(master.data);
  const upcoming = upcomingAttempts(attempts);
  const next = upcoming.find((a) => a.id === planFor) ?? upcoming[0];
  const left = next ? daysLeft(next.ssbDate) : null;
  // Day 1 of the plan is 30 days before the SSB; closer dates start further down the list.
  const today = left === null || left > 30 ? null : Math.min(30, 31 - Math.max(left, 1));

  async function create() {
    if (!form.ssbDate) return setError("");
    setBusy(true);
    try {
      const id = await addAttempt(user!.uid, { ...form, batch: "", chest: "", roll: "", result: "", notes: "", data: master!.data, done: [] });
      router.push(`/profile/piq?attempt=${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save");
    } finally {
      setBusy(false);
    }
  }

  async function toggle(day: number) {
    if (!next) return;
    const done = next.done.includes(day) ? next.done.filter((d) => d !== day) : [...next.done, day];
    const updated = { ...next, done };
    setAttempts((list) => list.map((a) => (a.id === next.id ? updated : a)));
    await updateAttempt(user!.uid, updated).catch((e) => setError(e.message));
  }

  async function remove(a: Attempt) {
    if (!confirm(`Delete the SSB entry dated ${a.ssbDate}? This cannot be undone.`)) return;
    await removeAttempt(user!.uid, a.id);
    setAttempts((list) => list.filter((x) => x.id !== a.id));
  }

  return (
    <div className="space-y-6">
      {upcoming.length > 0 && (
        <div className={`grid gap-4 ${upcoming.length > 1 ? "sm:grid-cols-2 lg:grid-cols-3" : ""}`}>
          {upcoming.map((a) => {
            const d = daysLeft(a.ssbDate);
            return (
              <div key={a.id} className="rounded-3xl bg-gradient-to-br from-[#0c2556] to-[#08142e] p-6 text-white">
                <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-white/60"><CalendarClock size={16} /> {a.entry || "SSB"}</p>
                <p className="mt-2 text-4xl font-black text-gold">{d === 0 ? "Today" : `${d} day${d === 1 ? "" : "s"}`}</p>
                <p className="mt-1 text-sm text-white/80">{a.board ? `${a.board} · ` : ""}{a.ssbDate}</p>
              </div>
            );
          })}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className={card}>
          <h2 className="flex items-center gap-2 text-lg font-black text-[#0c2556]"><FileText size={19} className="text-[#1c4cb0]" /> My master PIQ</h2>
          <p className="mt-1 text-sm text-[#4d5b76]">Fill it once. Every new SSB entry starts as a copy of it.</p>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-[#eef3fb]"><div className="h-full rounded-full bg-gold" style={{ width: `${progress}%` }} /></div>
          <p className="mt-1 text-sm font-bold text-[#0c2556]">{progress}% complete</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/profile/piq" className={primaryBtn}><Pencil size={15} /> {progress ? "Edit PIQ" : "Fill PIQ"}</Link>
            <Link href="/profile/print" className={ghostBtn}><Printer size={15} /> Print / PDF</Link>
          </div>
        </div>

        <div className={card}>
          <h2 className="flex items-center gap-2 text-lg font-black text-[#0c2556]"><Plus size={19} className="text-[#1c4cb0]" /> Add an SSB date</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2"><label className={labelCls}>Date of SSB</label><input type="date" className={inputCls} value={form.ssbDate} onChange={(e) => setForm({ ...form, ssbDate: e.target.value })} /></div>
            <div><label className={labelCls}>Board (no. and place)</label><input className={inputCls} value={form.board} onChange={(e) => setForm({ ...form, board: e.target.value })} placeholder="19 SSB Allahabad" /></div>
            <div><label className={labelCls}>Entry</label><input list="entry-types" className={inputCls} value={form.entry} onChange={(e) => setForm({ ...form, entry: e.target.value })} placeholder="NDA, CDS, SSC Tech..." /><datalist id="entry-types">{entryTypes.map((t) => <option key={t} value={t} />)}</datalist></div>
          </div>
          <button onClick={create} disabled={!form.ssbDate || busy} className={`${goldBtn} mt-4`}>{busy ? "Saving..." : "Create entry"}</button>
        </div>
      </div>

      {attempts.length > 0 && (
        <div className={card}>
          <h2 className="text-lg font-black text-[#0c2556]">My SSB entries</h2>
          <ul className="mt-2 divide-y divide-[#eef1f6]">
            {attempts.map((a) => {
              const d = a.ssbDate ? daysLeft(a.ssbDate) : null;
              return (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-extrabold text-[#0c2556]">{a.ssbDate} {a.board && `· ${a.board}`}</p>
                    <p className="text-xs text-[#6b7589]">{a.entry || "Entry not set"}{a.result ? ` · ${a.result}` : ""} · {d === null ? "" : d < 0 ? "Completed" : d === 0 ? "Today" : `in ${d} days`}</p>
                  </div>
                  <div className="flex gap-2">
                    <Link href={`/profile/piq?attempt=${a.id}`} className={ghostBtn}><Pencil size={14} /> PIQ</Link>
                    <Link href={`/profile/print?attempt=${a.id}`} className={ghostBtn}><Printer size={14} /> Print</Link>
                    <button onClick={() => remove(a)} aria-label="Delete entry" className="rounded-xl border-2 border-red-100 px-3 text-red-600 hover:bg-red-50"><Trash2 size={14} /></button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {next && (
        <div className={card}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-black text-[#0c2556]">30-day plan</h2>
            {upcoming.length > 1 && (
              <select aria-label="Choose SSB" className={`${inputCls} !w-auto`} value={next.id} onChange={(e) => setPlanFor(e.target.value)}>
                {upcoming.map((a) => <option key={a.id} value={a.id}>{a.entry || "SSB"} · {a.ssbDate}</option>)}
              </select>
            )}
          </div>
          <p className="mt-1 text-sm text-[#4d5b76]">{today ? `You are on day ${today}. ${next.done.length} of 30 done.` : "Your plan starts 30 days before the SSB. You can begin early."}</p>
          <ol className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {dayPlan.map((task, i) => (
              <li key={task}>
                <label className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-sm ${today === i + 1 ? "border-gold bg-[#fff8e1]" : "border-[#dfe6f2] bg-[#f6f8fc]"}`}>
                  <input type="checkbox" checked={next.done.includes(i + 1)} onChange={() => toggle(i + 1)} className="mt-0.5" />
                  <span><b className="text-[#1c4cb0]">Day {i + 1}</b> <span className={next.done.includes(i + 1) ? "text-[#6b7589] line-through" : "text-[#0c2556]"}>{task}</span></span>
                </label>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
