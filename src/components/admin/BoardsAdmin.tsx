"use client";

import { useEffect, useState } from "react";
import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp } from "firebase/firestore";
import { Check, Save, Trash2 } from "lucide-react";
import { db } from "@/lib/firebase";
import { Field, Panel, Status, errMsg, ghostBtn, goldBtn, inputCls } from "./ui";

// Board updates for the app's Boards screen (collection "boards").
// Students send their own in "boardReports"; approving one copies it into "boards".
type Service = "army" | "navy" | "iaf";
type Post = { id: string; service: Service; place: string; board: string; date: string; ppdt: string; psych: string; gd: string; lecturette: string; from?: string; name?: string };

const services: { id: Service; name: string }[] = [
  { id: "army", name: "Army" },
  { id: "navy", name: "Navy" },
  { id: "iaf", name: "Air Force" },
];
// Keep in step with the app (src/lib/boards.ts).
const places: Record<Service, string[]> = {
  army: ["Prayagraj", "Bhopal", "Bengaluru", "Kapurthala"],
  navy: ["Bengaluru", "Bhopal", "Visakhapatnam", "Kolkata", "Coimbatore"],
  iaf: ["Dehradun", "Mysuru", "Gandhinagar", "Varanasi", "Guwahati"],
};
const parts = [
  { key: "ppdt", name: "PPDT" },
  { key: "psych", name: "Psych tests (TAT, WAT, SRT)" },
  { key: "gd", name: "GD topics" },
  { key: "lecturette", name: "Lecturette topics" },
] as const;

const today = () => new Date().toISOString().slice(0, 10);
const blank = () => ({ service: "army" as Service, place: "Prayagraj", board: "", date: today(), ppdt: "", psych: "", gd: "", lecturette: "" });
const svcName = (s: Service) => services.find((x) => x.id === s)?.name ?? s;

export default function BoardsAdmin() {
  const [form, setForm] = useState(blank);
  const [posts, setPosts] = useState<Post[]>([]);
  const [reports, setReports] = useState<Post[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!db) return;
    const a = onSnapshot(query(collection(db, "boards"), orderBy("date", "desc")), (s) => setPosts(s.docs.map((d) => ({ id: d.id, ...d.data() }) as Post)), (e) => setMsg(errMsg(e)));
    const b = onSnapshot(collection(db, "boardReports"), (s) => setReports(s.docs.map((d) => ({ id: d.id, ...d.data() }) as Post)), (e) => setMsg(errMsg(e)));
    return () => {
      a();
      b();
    };
  }, []);

  const clean = (p: Omit<Post, "id">, from: string) => ({
    service: p.service, place: p.place, board: (p.board ?? "").trim(), date: p.date,
    ppdt: (p.ppdt ?? "").trim(), psych: (p.psych ?? "").trim(), gd: (p.gd ?? "").trim(), lecturette: (p.lecturette ?? "").trim(),
    from, at: serverTimestamp(),
  });

  async function post() {
    if (!db) return;
    if (!parts.some((p) => form[p.key].trim())) return setMsg("Write at least one section.");
    setBusy(true);
    setMsg("");
    try {
      await addDoc(collection(db, "boards"), clean(form, "admin"));
      setForm({ ...blank(), service: form.service, place: form.place });
      setMsg("Posted. It shows in the app now.");
    } catch (e) {
      setMsg(`Could not post. ${errMsg(e)}`);
    } finally {
      setBusy(false);
    }
  }

  async function approve(r: Post) {
    if (!db) return;
    try {
      await addDoc(collection(db, "boards"), clean(r, "student"));
      await deleteDoc(doc(db, "boardReports", r.id));
      setMsg("Approved and posted.");
    } catch (e) {
      setMsg(`Could not approve. ${errMsg(e)}`);
    }
  }

  async function remove(col: string, id: string) {
    if (!db || !confirm("Delete this for good?")) return;
    try {
      await deleteDoc(doc(db, col, id));
    } catch (e) {
      setMsg(`Could not delete. ${errMsg(e)}`);
    }
  }

  const Body = ({ p }: { p: Post }) => (
    <div className="mt-2 grid gap-2 text-sm text-[#0c2556] md:grid-cols-2">
      {parts.map(({ key, name }) => p[key] ? (
        <div key={key}><b className="text-xs uppercase text-[#4d5b76]">{name}</b><p className="whitespace-pre-line">{p[key]}</p></div>
      ) : null)}
    </div>
  );

  return (
    <div className="space-y-6">
      <Panel title="Post a board update">
        <div className="mt-4 grid gap-3 md:grid-cols-4">
          <Field label="Service">
            <select className={inputCls} value={form.service} onChange={(e) => { const s = e.target.value as Service; setForm({ ...form, service: s, place: places[s][0] }); }}>
              {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Place">
            <select className={inputCls} value={form.place} onChange={(e) => setForm({ ...form, place: e.target.value })}>
              {places[form.service].map((p) => <option key={p}>{p}</option>)}
            </select>
          </Field>
          <Field label="Board"><input className={inputCls} placeholder="e.g. 34 SSB" value={form.board} onChange={(e) => setForm({ ...form, board: e.target.value })} /></Field>
          <Field label="Date"><input type="date" className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {parts.map(({ key, name }) => (
            <Field key={key} label={name} hint="One item per line">
              <textarea rows={4} className={inputCls} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
            </Field>
          ))}
        </div>
        <button className={`${goldBtn} mt-4`} disabled={busy} onClick={post}><Save size={16} /> {busy ? "Posting..." : "Post to app"}</button>
        <div className="mt-3"><Status msg={msg} /></div>
      </Panel>

      <Panel title={`Sent by students (${reports.length})`}>
        {reports.length === 0 && <p className="mt-2 text-sm text-[#4d5b76]">Nothing waiting.</p>}
        <div className="mt-3 space-y-4">
          {reports.map((r) => (
            <div key={r.id} className="rounded-2xl border border-[#dfe6f2] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <b className="text-[#0c2556]">{svcName(r.service)} · {r.place}{r.board ? ` · ${r.board}` : ""} · {r.date}</b>
                <span className="text-xs text-[#4d5b76]">{r.name || "Student"}</span>
              </div>
              <Body p={r} />
              <div className="mt-3 flex gap-2">
                <button className={goldBtn} onClick={() => approve(r)}><Check size={16} /> Approve</button>
                <button className={ghostBtn} onClick={() => remove("boardReports", r.id)}><Trash2 size={16} /> Delete</button>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title={`Live in the app (${posts.length})`}>
        <div className="mt-3 space-y-4">
          {posts.map((p) => (
            <div key={p.id} className="rounded-2xl border border-[#dfe6f2] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <b className="text-[#0c2556]">{svcName(p.service)} · {p.place}{p.board ? ` · ${p.board}` : ""} · {p.date}{p.from === "student" ? " · from a student" : ""}</b>
                <button className={ghostBtn} onClick={() => remove("boards", p.id)}><Trash2 size={16} /></button>
              </div>
              <Body p={p} />
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
