"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { AlertTriangle, Download, Plus, Trash2 } from "lucide-react";
import { auth, db } from "@/lib/firebase";
import { testimonials as builtinTestimonials } from "@/content/home";
import { builtinProducts } from "@/content/products";
import { piqProgress } from "@/content/piq";
import { errMsg, ghostBtn, inputCls, Panel, primaryBtn, Status, useCollection, type DocRow } from "./ui";

type Go = (id: string) => void;
type Row = Record<string, string | number | boolean>;

// Calls the admin-only server route (/api/admin/tools).
export async function tool<T = Record<string, unknown>>(action: string, body: Record<string, unknown> = {}): Promise<T> {
  const token = await auth?.currentUser?.getIdToken();
  const res = await fetch("/api/admin/tools", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ action, ...body }) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || "Request failed.");
  return j as T;
}
export const logAction = (what: string) => tool("log", { what }).catch(() => {});

function useTool<T>(action: string) {
  const [data, setData] = useState<T | null>(null);
  const [err, setErr] = useState("");
  const load = useCallback(() => tool<T>(action).then(setData, (e) => setErr(errMsg(e))), [action]);
  useEffect(() => { queueMicrotask(load); }, [load]);
  return { data, err, load };
}

export function downloadCsv(name: string, rows: (string | number)[][]) {
  const text = rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + text], { type: "text/csv" }));
  a.download = name;
  a.click();
}

const ms = (v: unknown) => (v as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
const day = (t: number) => (t ? new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "-");
const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const useNames = () => {
  const users = useCollection("users");
  return useMemo(() => Object.fromEntries((users.rows ?? []).map((u) => [u.id, String(u.name || u.email || u.id.slice(0, 8))])), [users.rows]);
};

/* ---------- Dashboard: needs attention ---------- */
export function NeedsAttention({ go }: { go: Go }) {
  const reports = useCollection("reports");
  const pays = useCollection("payments");
  const piq = useCollection("piq");
  const { data } = useTool<{ attempts: Row[] }>("students");
  const [now] = useState(Date.now);
  const today = new Date(now).toISOString().slice(0, 10);
  const week = new Date(now + 7 * 864e5).toISOString().slice(0, 10);
  const items = [
    { n: (reports.rows ?? []).filter((r) => r.status !== "done").length, t: "open error reports", go: "reports" },
    { n: (pays.rows ?? []).filter((p) => p.status === "created" && now - ms(p.createdAt) > 36e5 && now - ms(p.createdAt) < 7 * 864e5).length, t: "unfinished payments this week", go: "payments" },
    { n: (data?.attempts ?? []).filter((a) => String(a.ssbDate) >= today && String(a.ssbDate) <= week).length, t: "SSBs in the next 7 days", go: "piq" },
    { n: (piq.rows ?? []).filter((p) => p.consent === true && now - ms(p.updatedAt ?? p.createdAt) < 3 * 864e5).length, t: "PIQs updated in 3 days", go: "piq" },
  ];
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
      <p className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-800"><AlertTriangle size={14} /> Needs attention</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((i) => (
          <button key={i.t} onClick={() => go(i.go)} className="flex items-center gap-3 rounded-xl bg-white px-3 py-2.5 text-left ring-1 ring-amber-100 hover:ring-amber-400">
            <span className={`text-2xl font-black ${i.n ? "text-amber-600" : "text-slate-300"}`}>{i.n}</span>
            <span className="text-xs font-bold text-slate-700">{i.t}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- AI questions monitor ---------- */
export function AiMonitor() {
  const names = useNames();
  const { data, err, load } = useTool<{ guides: Row[]; limit: number }>("students");
  const [msg, setMsg] = useState("");
  const list = [...(data?.guides ?? [])].sort((a, b) => Number(b.at) - Number(a.at));
  const [now] = useState(Date.now);
  const today = list.filter((g) => now - Number(g.at) < 864e5).length;
  async function setUsed(g: Row, used: number) {
    try { await tool("setTries", { uid: g.uid, attempt: g.id, used }); setMsg("Updated."); load(); } catch (e) { setMsg(errMsg(e)); }
  }
  return (
    <Panel title={`AI questions (${list.length} generated)`} action={<span className="text-xs font-bold text-slate-500">{today} in last 24h</span>}>
      {(err || msg) && <Status msg={err || msg} />}
      <p className="mb-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">Groq free tier allows about one generation per minute site-wide. If students report &ldquo;busy&rdquo; errors, wait a minute or move to a paid Groq plan.</p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-xs uppercase tracking-wider text-slate-500"><th className="py-2 pr-3">Student</th><th className="pr-3">Entry</th><th className="pr-3">Generated</th><th className="pr-3">Questions</th><th className="pr-3">Tries used</th><th /></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((g) => (
              <tr key={`${g.uid}/${g.id}`}>
                <td className="py-2.5 pr-3 font-bold text-[#0c2556]">{names[String(g.uid)] ?? String(g.uid).slice(0, 8)}</td>
                <td className="pr-3 text-slate-600">{String(g.entry || "-")} {g.ssbDate ? `· ${g.ssbDate}` : ""}</td>
                <td className="pr-3 text-slate-600">{day(Number(g.at))}</td>
                <td className="pr-3">{String(g.total)}</td>
                <td className="pr-3 font-bold">{String(g.count)}/{data?.limit}</td>
                <td className="whitespace-nowrap text-right">
                  <button onClick={() => setUsed(g, Math.max(0, Number(g.count) - 1))} disabled={Number(g.count) === 0} className="rounded-lg px-2 py-1 text-xs font-bold text-[#1c4cb0] hover:bg-blue-50 disabled:opacity-40">+1 try</button>
                  <button onClick={() => setUsed(g, 0)} className="rounded-lg px-2 py-1 text-xs font-bold text-slate-600 hover:bg-slate-100">Reset</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data && list.length === 0 && <p className="py-6 text-center text-sm text-slate-500">No AI question sets yet.</p>}
      </div>
    </Panel>
  );
}

/* ---------- Manual access ---------- */
export function AccessManager() {
  const users = useCollection("users");
  const products = useCollection("products");
  const [q, setQ] = useState("");
  const [uid, setUid] = useState("");
  const [pid, setPid] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [msg, setMsg] = useState("");
  const found = (users.rows ?? []).filter((u) => q && `${u.name} ${u.email}`.toLowerCase().includes(q.toLowerCase())).slice(0, 6);
  const pick = (id: string) => { setUid(id); setQ(""); tool<{ rows: Row[] }>("access", { uid: id }).then((r) => setRows(r.rows), (e) => setMsg(errMsg(e))); };
  const sel = (users.rows ?? []).find((u) => u.id === uid);
  async function act(a: "grant" | "revoke", extra: Record<string, unknown>) {
    try { await tool(a, { uid, ...extra }); setMsg(a === "grant" ? "Access granted." : "Access removed."); pick(uid); } catch (e) { setMsg(errMsg(e)); }
  }
  return (
    <Panel title="Grant or remove access">
      <p className="mb-3 text-sm text-slate-600">For students who paid on WhatsApp or UPI, or for free access you want to give.</p>
      <input className={inputCls} placeholder="Search student by name or email" value={q} onChange={(e) => setQ(e.target.value)} />
      {found.length > 0 && (
        <ul className="mt-1 rounded-xl border border-slate-200 bg-white">
          {found.map((u) => <li key={u.id}><button onClick={() => pick(u.id)} className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50"><b>{String(u.name || "Unnamed")}</b> <span className="text-slate-500">{String(u.email)}</span></button></li>)}
        </ul>
      )}
      {sel && (
        <div className="mt-4 space-y-3">
          <p className="font-extrabold text-[#0c2556]">{String(sel.name || "Unnamed")} <span className="text-sm font-medium text-slate-500">{String(sel.email)}</span></p>
          {msg && <Status msg={msg} />}
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {(rows ?? []).map((r) => (
              <li key={String(r.id)} className="flex items-center justify-between px-3 py-2 text-sm">
                <span><b>{String(r.productId)}</b> <span className="text-slate-500">· until {day(Number(r.expiresAt))}{r.source ? ` · ${r.source}` : ""}</span></span>
                <button onClick={() => act("revoke", { id: r.id })} className="text-red-600 hover:text-red-800" aria-label="Remove access"><Trash2 size={15} /></button>
              </li>
            ))}
            {rows?.length === 0 && <li className="px-3 py-2 text-sm text-slate-500">No paid access.</li>}
          </ul>
          <div className="flex gap-2">
            <select className={inputCls} value={pid} onChange={(e) => setPid(e.target.value)}>
              <option value="">Choose a product…</option>
              {allProducts(products.rows).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <button disabled={!pid} onClick={() => act("grant", { productId: pid })} className={primaryBtn}><Plus size={15} /> Grant</button>
          </div>
        </div>
      )}
    </Panel>
  );
}

function allProducts(rows: DocRow[] | null) {
  const m = new Map(builtinProducts.map((p) => [p.id, { id: p.id, name: p.name }]));
  (rows ?? []).forEach((r) => m.set(r.id, { id: r.id, name: String(r.name || m.get(r.id)?.name || r.id) }));
  return [...m.values()];
}

/* ---------- Revenue ---------- */
export function Revenue() {
  const { rows, error } = useCollection("payments");
  const paid = (rows ?? []).filter((p) => p.status === "paid");
  const byMonth = useMemo(() => {
    const m: Record<string, number> = {};
    for (let i = 5; i >= 0; i--) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); m[d.toISOString().slice(0, 7)] = 0; }
    paid.forEach((p) => { const k = new Date(ms(p.paidAt ?? p.createdAt)).toISOString().slice(0, 7); if (k in m) m[k] += Number(p.amount); });
    return Object.entries(m);
  }, [paid]);
  const byProduct = Object.entries(paid.reduce<Record<string, [number, number]>>((m, p) => { const k = String(p.productName || p.productId); m[k] = [(m[k]?.[0] ?? 0) + 1, (m[k]?.[1] ?? 0) + Number(p.amount)]; return m; }, {})).sort((a, b) => b[1][1] - a[1][1]);
  const max = Math.max(1, ...byMonth.map(([, v]) => v));
  const total = paid.reduce((s, p) => s + Number(p.amount), 0);
  const exportCsv = () => downloadCsv("payments.csv", [["Date", "Email", "Product", "Amount", "Coupon", "Status", "Order", "Payment"], ...(rows ?? []).map((p) => [day(ms(p.paidAt ?? p.createdAt)), String(p.email ?? ""), String(p.productName ?? ""), Number(p.amount), String(p.coupon ?? ""), String(p.status), p.id, String(p.paymentId ?? "")])]);
  return (
    <Panel title={`Revenue · ${inr(total)} from ${paid.length} sales`} action={<button onClick={exportCsv} className={ghostBtn}><Download size={14} /> CSV</button>}>
      {error && <Status msg={`Could not load: ${error}`} />}
      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Last 6 months</p>
          <div className="flex h-40 items-end gap-3">
            {byMonth.map(([k, v]) => (
              <div key={k} className="flex flex-1 flex-col items-center gap-1" title={inr(v)}>
                <span className="text-[0.65rem] font-bold text-slate-600">{v ? inr(v) : ""}</span>
                <div className="w-full rounded-t-md bg-[#1c4cb0]" style={{ height: `${(v / max) * 100}%`, minHeight: 2 }} />
                <span className="text-[0.65rem] font-semibold text-slate-500">{new Date(`${k}-01`).toLocaleString("en-IN", { month: "short" })}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">By product</p>
          <ul className="divide-y divide-slate-100 text-sm">
            {byProduct.map(([k, [n, v]]) => <li key={k} className="flex justify-between py-2"><span className="font-bold text-[#0c2556]">{k}</span><span className="text-slate-600">{n} · <b>{inr(v)}</b></span></li>)}
            {byProduct.length === 0 && <li className="py-2 text-slate-500">No sales yet.</li>}
          </ul>
        </div>
      </div>
    </Panel>
  );
}

/* ---------- Coupons ---------- */
export function Coupons() {
  const { data, err, load } = useTool<{ rows: Row[] }>("coupons");
  const products = useCollection("products");
  const blank = { code: "", pct: 10, limit: 0, expires: "", product: "" };
  const [f, setF] = useState(blank);
  const [msg, setMsg] = useState("");
  async function run(a: string, body: Record<string, unknown>) {
    try { await tool(a, body); setMsg("Saved."); setF(blank); load(); } catch (e) { setMsg(errMsg(e)); }
  }
  return (
    <Panel title="Coupon codes">
      {(err || msg) && <Status msg={err || msg} />}
      <div className="grid gap-2 sm:grid-cols-5">
        <input className={inputCls} placeholder="CODE" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} />
        <input className={inputCls} type="number" min={1} max={90} aria-label="Percent off" value={f.pct} onChange={(e) => setF({ ...f, pct: Number(e.target.value) })} />
        <input className={inputCls} type="number" min={0} aria-label="Usage limit (0 = no limit)" placeholder="Uses (0 = no limit)" value={f.limit || ""} onChange={(e) => setF({ ...f, limit: Number(e.target.value) })} />
        <input className={inputCls} type="date" aria-label="Expiry date" value={f.expires} onChange={(e) => setF({ ...f, expires: e.target.value })} />
        <select className={inputCls} value={f.product} onChange={(e) => setF({ ...f, product: e.target.value })}>
          <option value="">All products</option>
          {allProducts(products.rows).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>
      <p className="mt-1 text-xs text-slate-500">Percent off · usage limit · expiry · product. Students enter the code under the Buy button.</p>
      <button onClick={() => run("saveCoupon", f)} className={`${primaryBtn} mt-3`}><Plus size={15} /> Save coupon</button>
      <ul className="mt-4 divide-y divide-slate-100 text-sm">
        {(data?.rows ?? []).map((c) => (
          <li key={String(c.code)} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <span><b className="font-mono text-[#0c2556]">{String(c.code)}</b> <span className="text-slate-600">· {String(c.pct)}% off · used {String(c.used)}{Number(c.limit) ? `/${c.limit}` : ""}{c.expires ? ` · till ${c.expires}` : ""}{c.product ? ` · ${c.product}` : ""}</span></span>
            <span className="flex gap-2">
              <button onClick={() => run("saveCoupon", { ...c, active: !c.active })} className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${c.active ? "bg-green-100 text-green-800" : "bg-slate-100 text-slate-500"}`}>{c.active ? "Active" : "Paused"}</button>
              <button onClick={() => confirm(`Delete ${c.code}?`) && run("deleteCoupon", { code: c.code })} className="text-red-600" aria-label="Delete coupon"><Trash2 size={15} /></button>
            </span>
          </li>
        ))}
        {data?.rows.length === 0 && <li className="py-2 text-slate-500">No coupons yet.</li>}
      </ul>
    </Panel>
  );
}

/* ---------- Testimonials ---------- */
type T = { name: string; role: string; place: string; text: string };
export function TestimonialsAdmin() {
  const [list, setList] = useState<T[] | null>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (!db) return;
    getDoc(doc(db, "settings", "testimonials")).then((s) => {
      try { setList(JSON.parse(String(s.data()?.items ?? "null")) ?? builtinTestimonials); } catch { setList(builtinTestimonials); }
    }, (e) => setMsg(errMsg(e)));
  }, []);
  const set = (i: number, k: keyof T, v: string) => setList((l) => l!.map((t, j) => (j === i ? { ...t, [k]: v } : t)));
  async function save() {
    try {
      await setDoc(doc(db!, "settings", "testimonials"), { items: JSON.stringify(list!.filter((t) => t.name.trim() && t.text.trim())) });
      logAction(`Updated testimonials (${list!.length})`);
      setMsg("Saved. The site updates within a minute.");
    } catch (e) { setMsg(errMsg(e)); }
  }
  if (!list) return <Panel title="Testimonials">{msg ? <Status msg={msg} /> : <p className="text-sm text-slate-500">Loading…</p>}</Panel>;
  return (
    <Panel title={`Testimonials (${list.length})`} action={<button onClick={save} className={primaryBtn}>Save all</button>}>
      {msg && <Status msg={msg} />}
      <div className="space-y-3">
        {list.map((t, i) => (
          <div key={i} className="rounded-xl border border-slate-200 p-3">
            <div className="grid gap-2 sm:grid-cols-3">
              <input className={inputCls} placeholder="Name" value={t.name} onChange={(e) => set(i, "name", e.target.value)} />
              <input className={inputCls} placeholder="Role, e.g. NDA aspirant" value={t.role} onChange={(e) => set(i, "role", e.target.value)} />
              <input className={inputCls} placeholder="City, State" value={t.place} onChange={(e) => set(i, "place", e.target.value)} />
            </div>
            <textarea className={`${inputCls} mt-2`} rows={3} placeholder="What they said" value={t.text} onChange={(e) => set(i, "text", e.target.value)} />
            <div className="mt-1 flex justify-end gap-3 text-xs font-bold">
              {i > 0 && <button onClick={() => setList((l) => { const n = [...l!]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; return n; })} className="text-slate-600">Move up</button>}
              <button onClick={() => setList((l) => l!.filter((_, j) => j !== i))} className="text-red-600">Remove</button>
            </div>
          </div>
        ))}
      </div>
      <button onClick={() => setList((l) => [...l!, { name: "", role: "", place: "", text: "" }])} className={`${ghostBtn} mt-3`}><Plus size={14} /> Add testimonial</button>
    </Panel>
  );
}

/* ---------- Activity log ---------- */
export function ActivityLog() {
  const { data, err } = useTool<{ rows: Row[] }>("log");
  return (
    <>
    <SystemHealth />
    <Panel title="Activity log">
      {err && <Status msg={err} />}
      <p className="mb-2 text-xs text-slate-500">Access changes, AI tries, coupons, refunds of access and testimonial edits. Latest 100.</p>
      <ul className="divide-y divide-slate-100 text-sm">
        {(data?.rows ?? []).map((r) => (
          <li key={String(r.id)} className="flex flex-wrap justify-between gap-2 py-2"><span className="text-[#0c2556]">{String(r.what)}</span><span className="text-xs text-slate-500">{String(r.by)} · {new Date(Number(r.at)).toLocaleString("en-IN")}</span></li>
        ))}
        {data?.rows.length === 0 && <li className="py-2 text-slate-500">Nothing logged yet.</li>}
      </ul>
    </Panel>
    </>
  );
}

/* ---------- Server errors and backup ---------- */
function SystemHealth() {
  const { data, err } = useTool<{ rows: Row[] }>("errors");
  const [state, setState] = useState("");
  async function backup() {
    setState("Preparing backup...");
    try {
      const json = await tool("backup");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(json, null, 2)], { type: "application/json" }));
      a.download = `ssb-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setState("Backup downloaded. It holds students' personal details, so keep it private.");
    } catch (e) {
      setState(errMsg(e));
    }
  }
  return (
    <Panel title="Backup and server errors">
      <button onClick={backup} className="rounded-xl bg-[#0c2556] px-4 py-2 text-sm font-semibold text-white">Download database backup</button>
      {state && <p className="mt-2 text-xs text-slate-500">{state}</p>}
      {err && <Status msg={err} />}
      <ul className="mt-3 divide-y divide-slate-100 text-sm">
        {(data?.rows ?? []).map((r) => (
          <li key={String(r.id)} className="py-2"><span className="font-semibold text-[#0c2556]">{String(r.where)}</span> <span className="text-slate-600">{String(r.message)}</span><span className="block text-xs text-slate-500">{new Date(Number(r.at)).toLocaleString("en-IN")}</span></li>
        ))}
        {data?.rows.length === 0 && <li className="py-2 text-slate-500">No server errors recorded.</li>}
      </ul>
    </Panel>
  );
}

/* ---------- Student CSV ---------- */
export function exportStudents(users: DocRow[], piq: DocRow[]) {
  const p = Object.fromEntries(piq.map((r) => [r.id, piqProgress((r.data as Record<string, string>) ?? {})]));
  downloadCsv("students.csv", [["Name", "Email", "Phone", "City", "Target exam", "Role", "Joined", "PIQ %"], ...users.map((u) => [String(u.name ?? ""), String(u.email ?? ""), String(u.phone ?? ""), String(u.city ?? ""), String(u.targetExam ?? ""), String(u.role ?? ""), day(ms(u.createdAt)), p[u.id] ?? ""])]);
}
