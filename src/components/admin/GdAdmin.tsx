"use client";

import { useEffect, useState } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { Plus, Save, Trash2 } from "lucide-react";
import { db } from "@/lib/firebase";
import { Panel, Status, errMsg, ghostBtn, goldBtn, inputCls } from "./ui";

// Latest GD topics at each selection centre, shown in the app's GD practice.
// Stored in tests/gd-centres as { rows: [{ centre, topic }], at }.
type Row = { centre: string; topic: string };
const empty: Row = { centre: "", topic: "" };

export default function GdAdmin() {
  const [rows, setRows] = useState<Row[]>([empty]);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!db) return;
    return onSnapshot(
      doc(db, "tests", "gd-centres"),
      (d) => {
        if (dirty) return;
        const r = (d.get("rows") as Row[] | undefined) ?? [];
        setRows(r.length ? r : [empty]);
      },
      (e) => setMsg(errMsg(e)),
    );
  }, [dirty]);

  const edit = (i: number, patch: Partial<Row>) => {
    setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));
    setDirty(true);
  };

  async function save() {
    if (!db) return;
    setBusy(true);
    setMsg("");
    try {
      const clean = rows.map((r) => ({ centre: r.centre.trim(), topic: r.topic.trim() })).filter((r) => r.centre && r.topic);
      await setDoc(doc(db, "tests", "gd-centres"), { rows: clean, at: Date.now() });
      setDirty(false);
      setMsg("Saved. The app shows it now.");
    } catch (e) {
      setMsg(`Could not save. ${errMsg(e)}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="GD topics by centre">
      <p className="mt-1 text-sm text-[#4d5b76]">Add the centre and the topic going on there now. Students see these in the app under GD.</p>
      <div className="mt-4 space-y-3">
        {rows.map((r, i) => (
          <div key={i} className="flex flex-col gap-2 md:flex-row">
            <input className={`${inputCls} md:w-56`} placeholder="Centre, e.g. 11 SSB Allahabad" value={r.centre} onChange={(e) => edit(i, { centre: e.target.value })} />
            <input className={inputCls} placeholder="Current GD topic" value={r.topic} onChange={(e) => edit(i, { topic: e.target.value })} />
            <button className={ghostBtn} aria-label="Remove" onClick={() => { setRows((x) => (x.length > 1 ? x.filter((_, j) => j !== i) : [empty])); setDirty(true); }}>
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button className={ghostBtn} onClick={() => setRows((r) => [...r, empty])}><Plus size={16} /> Add centre</button>
        <button className={goldBtn} disabled={busy} onClick={save}><Save size={16} /> {busy ? "Saving..." : "Save"}</button>
      </div>
      <div className="mt-3"><Status msg={msg} /></div>
    </Panel>
  );
}
