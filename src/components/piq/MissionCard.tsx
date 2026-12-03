"use client";

import Link from "next/link";
import { ArrowRight, CalendarClock, CheckCircle2, Circle, ClipboardList, ListChecks, Printer, Target } from "lucide-react";
import { piqProgress, piqSections } from "@/content/piq";
import { daysLeft, type PiqData } from "@/lib/piqStore";
import { inputCls } from "@/components/admin/ui";

export type MissionForm = { ssbDate: string; board: string; service: string; entry: string; course: string; goal: string };

export const services: Record<string, { name: string; short: string; color: string }> = {
  army: { name: "Indian Army", short: "Army", color: "#4b5d23" },
  navy: { name: "Indian Navy", short: "Navy", color: "#0b2a5b" },
  iaf: { name: "Indian Air Force", short: "Air Force", color: "#1769b5" },
};

export const panel = "rounded-xl border border-slate-200 bg-white shadow-sm";
export const panelHead = "flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4";
export const panelTitle = "text-base font-extrabold text-slate-900";
const label = "mb-1.5 block text-sm font-semibold text-slate-700";
const solid = "inline-flex items-center justify-center gap-2 rounded-lg bg-[#1c4cb0] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#0c2556] disabled:cursor-not-allowed disabled:bg-slate-300";
const outline = "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50";

export const started = (data: PiqData, s: (typeof piqSections)[number]) =>
  (s.fields ?? []).some((f) => data[f.k]?.trim()) || Boolean(s.table && Object.keys(data).some((k) => k.startsWith(`${s.table!.k}_`) && data[k]?.trim()));

export function Stats({ days, progress, entries, done }: { days: number | null; progress: number; entries: number; done: number }) {
  const items = [
    { icon: CalendarClock, name: "Next SSB", value: days === null ? "Not set" : days === 0 ? "Today" : `${days} days`, bar: null },
    { icon: ClipboardList, name: "PIQ complete", value: `${progress}%`, bar: progress },
    { icon: Target, name: "SSB entries", value: String(entries), bar: null },
    { icon: ListChecks, name: "30-day plan", value: `${done}/30`, bar: (done / 30) * 100 },
  ];
  return (
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map((s) => (
        <div key={s.name} className={`${panel} p-4`}>
          <dt className="flex items-center justify-between text-sm font-semibold text-slate-500">{s.name}<s.icon size={17} className="text-slate-400" /></dt>
          <dd className="mt-2 text-2xl font-black text-slate-900">{s.value}</dd>
          {s.bar !== null && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#1c4cb0] transition-all" style={{ width: `${s.bar}%` }} /></div>}
        </div>
      ))}
    </dl>
  );
}

const fields = [
  ["entry", "Entry", "e.g. CDS"],
  ["course", "Course", "e.g. 162 CDS (OTA), April 2027"],
  ["board", "Selection board and place", "e.g. 19 SSB, Allahabad"],
] as const;

export function MissionBuilder({ form, setForm, create, busy }: { form: MissionForm; setForm: (f: MissionForm) => void; create: () => void; busy: boolean }) {
  const put = (k: keyof MissionForm, v: string) => setForm({ ...form, [k]: v });
  return (
    <form className={panel} onSubmit={(e) => { e.preventDefault(); create(); }}>
      <div className={panelHead}>
        <div><h2 className={panelTitle}>New SSB entry</h2><p className="text-sm text-slate-500">Add your date and course in your own words.</p></div>
      </div>
      <div className="grid gap-4 p-5 sm:grid-cols-2">
        <fieldset className="sm:col-span-2">
          <legend className={label}>Service</legend>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
            {Object.entries(services).map(([k, v]) => (
              <label key={k} className={`flex cursor-pointer items-center justify-center gap-2 rounded-md px-2 py-2 text-sm font-bold transition focus-within:ring-2 focus-within:ring-[#1c4cb0] ${form.service === k ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}>
                <input type="radio" name="service" value={k} checked={form.service === k} onChange={() => put("service", k)} className="sr-only" />
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: v.color }} /> {v.short}
              </label>
            ))}
          </div>
        </fieldset>
        <div><label className={label} htmlFor="m-date">Reporting date</label><input id="m-date" type="date" required className={inputCls} value={form.ssbDate} onChange={(e) => put("ssbDate", e.target.value)} /></div>
        {fields.map(([k, name, hint]) => (
          <div key={k}><label className={label} htmlFor={`m-${k}`}>{name}</label><input id={`m-${k}`} maxLength={60} autoComplete="off" className={inputCls} value={form[k]} onChange={(e) => put(k, e.target.value)} placeholder={hint} /></div>
        ))}
        <div className="sm:col-span-2">
          <label className={label} htmlFor="m-goal">My goal <span className="font-normal text-slate-400">({form.goal.length}/140)</span></label>
          <textarea id="m-goal" rows={2} maxLength={140} className={inputCls} value={form.goal} onChange={(e) => put("goal", e.target.value)} placeholder="Why I will make it" />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-3 rounded-b-xl border-t border-slate-200 bg-slate-50 px-5 py-3">
        <button disabled={!form.ssbDate || busy} className={solid}>{busy ? "Saving..." : "Create entry"} <ArrowRight size={15} /></button>
      </div>
    </form>
  );
}

export function EntryPreview({ form }: { form: MissionForm }) {
  const svc = services[form.service];
  const d = form.ssbDate ? daysLeft(form.ssbDate) : null;
  const rows = [["Course", form.course], ["Board", form.board], ["Reporting", form.ssbDate]];
  return (
    <div className={`${panel} overflow-hidden`} aria-live="polite">
      <div className="h-1.5 transition-colors" style={{ background: svc?.color ?? "#cbd5e1" }} />
      <div className="p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="rounded-full px-2.5 py-1 text-xs font-bold text-white" style={{ background: svc?.color ?? "#64748b" }}>{svc?.name ?? "Service not chosen"}</span>
          <span className="text-xs font-semibold text-slate-400">Preview</span>
        </div>
        <p className="mt-4 break-words text-xl font-black text-slate-900">{form.entry || "Your entry"}</p>
        <p className="mt-1 text-sm text-slate-500">{d === null ? "Pick a date to start the countdown" : d < 0 ? "Date has passed" : `${d} days to reporting`}</p>
        <dl className="mt-4 divide-y divide-slate-100 border-y border-slate-100 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-2"><dt className="text-slate-500">{k}</dt><dd className="min-w-0 break-words text-right font-semibold text-slate-900">{v || "—"}</dd></div>
          ))}
        </dl>
        {form.goal && <p className="mt-3 break-words text-sm italic text-slate-600">“{form.goal}”</p>}
      </div>
    </div>
  );
}

export function PiqMeter({ data }: { data: PiqData }) {
  const progress = piqProgress(data);
  return (
    <div className={panel}>
      <div className={panelHead}><h2 className={panelTitle}>Master PIQ</h2><span className="text-sm font-bold text-[#1c4cb0]">{progress}%</span></div>
      <ul className="p-2">
        {piqSections.map((s) => {
          const on = started(data, s);
          return (
            <li key={s.id}>
              <Link href={`/profile/piq#piq-${s.id}`} className="group flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                {on ? <CheckCircle2 size={17} className="shrink-0 text-emerald-600" /> : <Circle size={17} className="shrink-0 text-slate-300" />}
                <span className="flex-1">{s.title}</span><ArrowRight size={14} className="text-slate-300 group-hover:text-slate-700" />
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="grid grid-cols-2 gap-2 border-t border-slate-200 p-3">
        <Link href="/profile/piq" className={solid}>{progress ? "Continue" : "Start PIQ"}</Link>
        <Link href="/profile/print" className={outline}><Printer size={15} /> Print</Link>
      </div>
    </div>
  );
}
