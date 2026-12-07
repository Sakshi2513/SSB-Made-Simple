"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Sparkles, Printer, Trash2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import AccountBar from "@/components/piq/AccountBar";
import { dayPlan, piqProgress } from "@/content/piq";
import { checkMission, EntryPreview, MissionBuilder, panel, panelHead, panelTitle, PiqMeter, services, Stats } from "@/components/piq/MissionCard";
import { addAttempt, daysLeft, loadAttempts, loadMaster, upcomingAttempts, removeAttempt, updateAttempt, type Attempt, type Master } from "@/lib/piqStore";
import { ghostBtn, inputCls } from "@/components/admin/ui";

const blank = { ssbDate: "", board: "", service: "", entry: "", course: "", goal: "" };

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

  const upcoming = upcomingAttempts(attempts);
  const next = upcoming.find((a) => a.id === planFor) ?? upcoming[0];
  const left = next ? daysLeft(next.ssbDate) : null;
  // Day 1 of the plan is 30 days before the SSB; closer dates start further down the list.
  const today = left === null || left > 30 ? null : Math.min(30, 31 - Math.max(left, 1));

  async function create() {
    if (Object.keys(checkMission(form)).length) return;
    const clean = { ...form, entry: form.entry.trim().toUpperCase(), course: form.course.trim(), board: form.board.trim(), goal: form.goal.trim() };
    setBusy(true);
    try {
      const id = await addAttempt(user!.uid, { ...clean, batch: "", chest: "", roll: "", result: "", notes: "", data: master!.data, done: [] });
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
      <AccountBar />
      <Stats days={upcoming[0] ? daysLeft(upcoming[0].ssbDate) : null} progress={piqProgress(master.data)} entries={attempts.length} done={next?.done.length ?? 0} />

      <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          {attempts.length > 0 && (
            <div className={panel}>
              <div className={panelHead}><h2 className={panelTitle}>My SSB entries</h2></div>
              <ul className="divide-y divide-slate-100">
                {attempts.map((a) => {
                  const d = a.ssbDate ? daysLeft(a.ssbDate) : null;
                  return (
                    <li key={a.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                      <span className="h-10 w-1.5 rounded-full" style={{ background: services[a.service]?.color ?? "#cbd5e1" }} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-extrabold text-slate-900">{[services[a.service]?.short, a.entry || "SSB", a.course].filter(Boolean).join(" · ")}</p>
                        <p className="text-xs text-slate-500">{[a.ssbDate, a.board, a.result].filter(Boolean).join(" · ")}</p>
                        {a.goal && <p className="mt-0.5 text-xs italic text-slate-500">“{a.goal}”</p>}
                      </div>
                      {d !== null && <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${d < 0 ? "bg-slate-100 text-slate-500" : "bg-blue-50 text-[#1c4cb0]"}`}>{d < 0 ? "Completed" : d === 0 ? "Today" : `${d} days`}</span>}
                      <div className="flex gap-2">
                        <Link href={`/profile/piq?attempt=${a.id}`} className={ghostBtn}><Pencil size={14} /> PIQ</Link>
                        <Link href={`/profile/questions?attempt=${a.id}`} className={ghostBtn}><Sparkles size={14} /> Questions</Link>
                        <Link href={`/profile/print?attempt=${a.id}`} aria-label="Print entry" className={ghostBtn}><Printer size={14} /></Link>
                        <button onClick={() => remove(a)} aria-label="Delete entry" className="rounded-xl border-2 border-red-100 px-3 text-red-600 hover:bg-red-50"><Trash2 size={14} /></button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <MissionBuilder form={form} setForm={setForm} create={create} busy={busy} />

          {next && (
        <div className={`${panel} p-5`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-black text-[#0c2556]">30-day plan</h2>
            {upcoming.length > 1 && (
              <select aria-label="Choose SSB" className={`${inputCls} !w-auto`} value={next.id} onChange={(e) => setPlanFor(e.target.value)}>
                {upcoming.map((a) => <option key={a.id} value={a.id}>{a.entry || "SSB"} · {a.ssbDate}</option>)}
              </select>
            )}
          </div>
          <p className="mt-1 text-sm text-[#4d5b76]">{today ? `You are on day ${today}. ${next.done.length} of 30 done.` : "Your plan starts 30 days before the SSB. You can begin early."}</p>
          <ol className="mt-4 grid max-h-[26rem] gap-2 overflow-y-auto sm:grid-cols-2">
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
        <div className="space-y-6">
          <EntryPreview form={form} />
          <PiqMeter data={master.data} />
        </div>
      </div>
    </div>
  );
}
