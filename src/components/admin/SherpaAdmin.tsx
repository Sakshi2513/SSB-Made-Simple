"use client";

import { useEffect, useState } from "react";
import { Trash2, Upload } from "lucide-react";
import { auth } from "@/lib/firebase";
import { Panel, Status, errMsg, ghostBtn, goldBtn, inputCls } from "./ui";

// Sherpa: the on/off switch, the daily cap and usage numbers, and the guides it answers from.
type Src = { id: string; title: string; access: string; chunks: number };
type Info = {
  settings: { on: boolean; cap: number };
  today: { total: number; chat: number; check: number; start: number; cont: number };
  students: number;
  month: { total: number };
  rupees: number;
};

async function api(path: string, method = "GET", body?: unknown) {
  const res = await fetch(`/api/admin/${path}`, { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${await auth?.currentUser?.getIdToken()}` }, body: body ? JSON.stringify(body) : undefined });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || "Request failed.");
  return j;
}

const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

function Usage() {
  const [info, setInfo] = useState<Info | null>(null);
  const [cap, setCap] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    api("sherpa").then(
      (j: Info) => { if (live) { setInfo(j); setCap(String(j.settings.cap)); } },
      (e) => { if (live) setMsg(errMsg(e)); },
    );
    return () => { live = false; };
  }, []);

  async function change(body: { on?: boolean; cap?: number }, done: string) {
    setBusy(true);
    try {
      await api("sherpa", "POST", body);
      setMsg(done);
      const j = (await api("sherpa")) as Info;
      setInfo(j);
      setCap(String(j.settings.cap));
    } catch (e) {
      setMsg(errMsg(e));
    }
    setBusy(false);
  }

  if (!info) return <Panel title="Sherpa usage and limits">{msg ? <Status msg={msg} /> : <p className="text-sm text-slate-500">Loading...</p>}</Panel>;
  const { settings, today, students, month } = info;
  const full = settings.on && today.total >= settings.cap;
  return (
    <Panel title="Sherpa usage and limits">
      <div className="flex flex-wrap items-center gap-3">
        <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${!settings.on ? "bg-red-100 text-red-700" : full ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}>
          {!settings.on ? "OFF for students" : full ? "Today's cap is used up" : "ON"}
        </span>
        <button
          type="button"
          disabled={busy}
          className={settings.on ? ghostBtn : goldBtn}
          onClick={() => {
            if (settings.on && !confirm("Turn Sherpa off for all students? You can still use it as admin.")) return;
            change({ on: !settings.on }, settings.on ? "Sherpa is off for students." : "Sherpa is on.");
          }}
        >
          {settings.on ? "Turn off" : "Turn on"}
        </button>
      </div>

      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
        <div className="rounded-xl bg-[#eef3fb] p-3">
          <dt className="text-xs font-bold uppercase tracking-wider text-[#4d5b76]">Today</dt>
          <dd className="mt-1 text-lg font-extrabold text-[#0c2556]">{today.total} <span className="text-sm font-semibold text-slate-500">of {settings.cap} requests</span></dd>
          <dd className="text-xs text-slate-500">{students} student{students === 1 ? "" : "s"} · about {rupees(today.total * info.rupees)}</dd>
        </div>
        <div className="rounded-xl bg-[#eef3fb] p-3">
          <dt className="text-xs font-bold uppercase tracking-wider text-[#4d5b76]">Today by kind</dt>
          <dd className="mt-1 text-xs leading-5 text-[#2f3b57]">Chats {today.chat} · Answer checks {today.check} · Interviews started {today.start} · Interview messages {today.cont}</dd>
        </div>
        <div className="rounded-xl bg-[#eef3fb] p-3">
          <dt className="text-xs font-bold uppercase tracking-wider text-[#4d5b76]">This month</dt>
          <dd className="mt-1 text-lg font-extrabold text-[#0c2556]">{month.total} <span className="text-sm font-semibold text-slate-500">requests</span></dd>
          <dd className="text-xs text-slate-500">about {rupees(month.total * info.rupees)}</dd>
        </div>
      </dl>
      <p className="mt-2 text-xs text-slate-500">Costs are a rough estimate at ₹{info.rupees.toFixed(2)} a request. The real bill is in your Groq console, where you also set the monthly Spend Limit.</p>

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#4d5b76]">Daily cap for the whole site</span>
          <input value={cap} onChange={(e) => setCap(e.target.value.replace(/\D/g, ""))} inputMode="numeric" className={`${inputCls} w-40`} />
        </label>
        <button type="button" disabled={busy || !cap || Number(cap) === settings.cap} className={goldBtn} onClick={() => change({ cap: Number(cap) }, "Daily cap saved.")}>Save cap</button>
      </div>
      <p className="mt-2 text-xs text-slate-500">When the cap is reached, students see a kind message and Sherpa comes back the next day. A student in the middle of an interview can finish it. Admins are never stopped.</p>
      <Status msg={msg} />
    </Panel>
  );
}

export default function SherpaAdmin() {
  const [list, setList] = useState<Src[] | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try { setList((await api("knowledge")).docs); } catch (e) { setMsg(errMsg(e)); }
  };
  useEffect(() => {
    let live = true;
    api("knowledge").then(
      (j) => { if (live) setList(j.docs); },
      (e) => { if (live) setMsg(errMsg(e)); },
    );
    return () => { live = false; };
  }, []);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    let ok = 0;
    try {
      for (const f of Array.from(files)) {
        setMsg(`Uploading ${f.name} (${ok + 1} of ${files.length})...`);
        await api("knowledge", "POST", JSON.parse(await f.text()));
        ok++;
      }
      setMsg(`Uploaded ${ok} source${ok === 1 ? "" : "s"}.`);
    } catch (e) {
      setMsg(`${ok} uploaded, then stopped: ${errMsg(e)}`);
    }
    setBusy(false);
    load();
  }

  const total = (list ?? []).reduce((a, s) => a + s.chunks, 0);
  return (
    <div className="space-y-5">
      <Usage />
      <Panel title="Sherpa knowledge">
        <p className="text-sm text-slate-600">Sherpa answers from these guides. Free sources are used for everyone; paid ones only for students who own that pack or book. Upload the JSON files prepared for you.</p>
        <label className={`${goldBtn} mt-3 inline-flex cursor-pointer items-center gap-2`}>
          <Upload size={16} /> {busy ? "Uploading..." : "Upload sources"}
          <input type="file" accept="application/json,.json" multiple className="hidden" disabled={busy} onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
        </label>
        <Status msg={msg} />
      </Panel>
      <Panel title={`Loaded sources${list ? ` (${list.length}, ${total} passages)` : ""}`}>
        {list === null ? <p className="text-sm text-slate-500">Loading...</p> : list.length === 0 ? <p className="text-sm text-slate-500">Nothing loaded yet.</p> : (
          <ul className="divide-y divide-[#e3e9f4]">
            {list.map((s) => (
              <li key={s.id} className="flex items-center gap-3 py-2 text-sm">
                <span className="flex-1"><span className="font-semibold text-[#0c2556]">{s.title}</span> <span className="text-slate-500">· {s.chunks} passages</span></span>
                <span className="rounded-full bg-[#eef3fb] px-2.5 py-0.5 text-xs font-bold text-[#0c2556]">{s.access}</span>
                <button type="button" className={ghostBtn} aria-label={`Remove ${s.title}`} onClick={async () => { if (confirm(`Remove ${s.title}?`)) { await api(`knowledge?id=${s.id}`, "DELETE").catch((e) => setMsg(errMsg(e))); load(); } }}><Trash2 size={14} /></button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
