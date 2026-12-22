"use client";

import { useCallback, useEffect, useState } from "react";
import { Trash2, Upload } from "lucide-react";
import { auth } from "@/lib/firebase";
import { Panel, Status, errMsg, ghostBtn, goldBtn } from "./ui";

// Sherpa's knowledge: the text of the guides, one JSON file per source (id, title, access, chunks).
type Src = { id: string; title: string; access: string; chunks: number };

async function call(method: string, qs = "", body?: unknown) {
  const res = await fetch(`/api/admin/knowledge${qs}`, { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${await auth?.currentUser?.getIdToken()}` }, body: body ? JSON.stringify(body) : undefined });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || "Request failed.");
  return j;
}

export default function SherpaAdmin() {
  const [list, setList] = useState<Src[] | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try { setList((await call("GET")).docs); } catch (e) { setMsg(errMsg(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    let ok = 0;
    try {
      for (const f of Array.from(files)) {
        setMsg(`Uploading ${f.name} (${ok + 1} of ${files.length})...`);
        await call("POST", "", JSON.parse(await f.text()));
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
                <button type="button" className={ghostBtn} aria-label={`Remove ${s.title}`} onClick={async () => { if (confirm(`Remove ${s.title}?`)) { await call("DELETE", `?id=${s.id}`).catch((e) => setMsg(errMsg(e))); load(); } }}><Trash2 size={14} /></button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
