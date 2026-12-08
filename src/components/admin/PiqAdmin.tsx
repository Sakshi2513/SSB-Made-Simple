"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { piqProgress } from "@/content/piq";
import { tool } from "./Extras";
import { ghostBtn, inputCls, Panel, Status, useCollection } from "./ui";

type Attempt = { uid: string; id: string; ssbDate: string; entry: string; service: string };

// Loophole answers an interviewer is likely to dig into.
const risks: [string, (v: string) => boolean, string][] = [
  ["ip_gap", (v) => v === "Yes", "Gap year"],
  ["ip_backlog", (v) => v === "Yes", "Backlog"],
  ["ip_quit", (v) => v === "Yes", "Left midway"],
  ["ip_discipline", (v) => v === "Yes", "Disciplinary"],
  ["ip_medical", (v) => v === "Yes", "Medical"],
  ["ip_habits", (v) => !!v && v !== "Never", "Smoke/drink"],
  ["ip_run", (v) => v === "No", "Weak run"],
];

// Students who agreed to share their PIQ with the mentor, with their SSB entries and risk flags.
export default function PiqAdmin() {
  const { rows, error } = useCollection("piq");
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [f, setF] = useState({ q: "", service: "", when: "", flagged: false });
  useEffect(() => { tool<{ attempts: Attempt[] }>("students").then((r) => setAttempts(r.attempts), () => {}); }, []);

  const [now] = useState(Date.now);
  const today = new Date(now).toISOString().slice(0, 10);
  const list = useMemo(() => {
    return (rows ?? [])
      .filter((r) => r.consent === true)
      .map((r) => {
        const data = (r.data as Record<string, string>) ?? {};
        const mine = attempts.filter((a) => a.uid === r.id).sort((a, b) => a.ssbDate.localeCompare(b.ssbDate));
        const next = mine.find((a) => a.ssbDate >= today) ?? mine[mine.length - 1];
        return { r, pct: piqProgress(data), next, flags: risks.filter(([k, bad]) => bad(String(data[k] ?? ""))).map(([, , l]) => l) };
      })
      .filter(({ r, next, flags }) => {
        if (f.q && !`${r.name} ${r.email} ${next?.entry ?? ""}`.toLowerCase().includes(f.q.toLowerCase())) return false;
        if (f.service && next?.service !== f.service) return false;
        if (f.flagged && flags.length === 0) return false;
        if (f.when) {
          const d = next?.ssbDate ?? "";
          const lim = new Date(now + Number(f.when) * 864e5).toISOString().slice(0, 10);
          if (!(d >= today && d <= lim)) return false;
        }
        return true;
      })
      .sort((a, b) => (a.next?.ssbDate && a.next.ssbDate >= today ? a.next.ssbDate : "9") .localeCompare(b.next?.ssbDate && b.next.ssbDate >= today ? b.next.ssbDate : "9"));
  }, [rows, attempts, f, today, now]);
  const services = [...new Set(attempts.map((a) => a.service).filter(Boolean))];

  return (
    <Panel title={`Student PIQs (${list.length})`}>
      {error && <Status msg={`Could not load: ${error}`} />}
      <div className="mb-3 grid gap-2 sm:grid-cols-4">
        <input className={inputCls} placeholder="Search name, email, entry" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
        <select className={inputCls} value={f.service} onChange={(e) => setF({ ...f, service: e.target.value })}>
          <option value="">All services</option>
          {services.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className={inputCls} value={f.when} onChange={(e) => setF({ ...f, when: e.target.value })}>
          <option value="">Any SSB date</option>
          <option value="7">SSB in 7 days</option>
          <option value="30">SSB in 30 days</option>
        </select>
        <label className="flex items-center gap-2 text-sm font-bold text-[#0c2556]"><input type="checkbox" checked={f.flagged} onChange={(e) => setF({ ...f, flagged: e.target.checked })} /> Only flagged</label>
      </div>
      <ul className="divide-y divide-[#eef1f6]">
        {list.map(({ r, pct, next, flags }) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="font-extrabold text-[#0c2556]">{String(r.name || "Unnamed")}</p>
              <p className="text-xs text-[#6b7589]">{String(r.email ?? "")} · {next ? `${next.entry || "SSB"} ${next.service ? `(${next.service}) ` : ""}on ${next.ssbDate || "?"}` : "No SSB entry"}</p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <span className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100"><span className={`block h-full ${pct === 100 ? "bg-green-500" : "bg-amber-400"}`} style={{ width: `${pct}%` }} /></span>
                <span className="text-[0.7rem] font-bold text-slate-500">{pct}%</span>
                {flags.map((l) => <span key={l} className="rounded bg-red-50 px-1.5 py-0.5 text-[0.65rem] font-bold text-red-700">{l}</span>)}
              </div>
            </div>
            <span className="flex gap-2"><Link href={`/profile/print?uid=${r.id}`} target="_blank" className={ghostBtn}>View PIQ</Link><Link href={`/profile/questions?uid=${r.id}`} target="_blank" className={ghostBtn}>AI questions</Link></span>
          </li>
        ))}
      </ul>
      {list.length === 0 && !error && <p className="py-6 text-center text-sm text-[#6b7589]">No PIQs match.</p>}
    </Panel>
  );
}
