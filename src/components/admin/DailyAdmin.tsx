"use client";

import { useEffect, useState } from "react";
import { collection, doc, getDoc, onSnapshot, query, where, writeBatch } from "firebase/firestore";
import { CalendarDays, Check, ImagePlus, Save } from "lucide-react";
import { db } from "@/lib/firebase";
import { Field, Panel, Status, errMsg, ghostBtn, goldBtn, inputCls } from "./ui";

// Daily tasks for the app. tests/daily-YYYY-MM-DD holds the text; pictures live in their own
// documents (tests/daily-YYYY-MM-DD-ppdt and -tat) so that lists stay small.
type News = { title: string; points: string };
type Daily = { date: string; lecturette: string[]; interview: string; ca: News[]; focusText: string; ppdt: boolean; tat: boolean };
type Kind = "ppdt" | "tat";

const DAYS = 28;
const blank = (date: string): Daily => ({ date, lecturette: ["", "", "", ""], interview: "", ca: [{ title: "", points: "" }, { title: "", points: "" }, { title: "", points: "" }], focusText: "", ppdt: false, tat: false });

// The changing fifth task, by weekday (Sunday first). The app uses the same order.
const focus = [
  { name: "Weekly review", hint: "One question for the week. Leave empty to use the built-in one." },
  { name: "WAT", hint: "One word per line, about 15. Leave empty to use the built-in words." },
  { name: "SRT", hint: "One situation per line, about 10. Leave empty to use the built-in ones." },
  { name: "TAT", hint: "Add a picture below. Without one, the app gives a WAT instead." },
  { name: "OIR", hint: "Taken from your Test questions. Nothing to add here." },
  { name: "GTO planning", hint: "One situation to plan for. Leave empty to use a built-in one." },
  { name: "Self description", hint: "One prompt. Leave empty to use a built-in one." },
];

const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fromKey = (k: string) => new Date(`${k}T00:00:00`);
const id = (date: string, kind?: Kind) => `daily-${date}${kind ? `-${kind}` : ""}`;
const filled = (d?: Daily) => (d ? [d.ppdt, d.lecturette.some(Boolean), Boolean(d.interview), d.ca.some((n) => n.title)].filter(Boolean).length : 0);

// Shrinks the picture in the browser and, if asked, gives it the black and white, blurred look of the real test.
async function prepare(file: File, hazy: boolean): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, canvas.width, canvas.height);
  if (hazy) g.filter = "grayscale(1) contrast(0.85) blur(2.2px)";
  g.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const img = canvas.toDataURL("image/jpeg", 0.75);
  if (img.length > 900_000) throw new Error("This picture is too detailed. Could not make it small enough.");
  return img;
}

export default function DailyAdmin() {
  const [today] = useState(() => key(new Date()));
  const [rows, setRows] = useState<Record<string, Daily>>({});
  const [date, setDate] = useState(today);
  const [form, setForm] = useState<Daily>(() => blank(today));
  const [dirty, setDirty] = useState(false);
  const [pics, setPics] = useState<Partial<Record<Kind, string>>>({});
  const [newPics, setNewPics] = useState<Partial<Record<Kind, string>>>({});
  const [hazy, setHazy] = useState(true);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!db) return;
    return onSnapshot(
      query(collection(db, "tests"), where("date", ">=", today)),
      (s) => setRows(Object.fromEntries(s.docs.map((d) => [String(d.get("date")), { ...blank(String(d.get("date"))), ...(d.data() as Partial<Daily>) }]))),
      (e) => setMsg(errMsg(e)),
    );
  }, [today]);

  // Saved text appears in the form, unless something is being typed.
  const saved = rows[date];
  const shown = dirty ? form : (saved ?? blank(date));
  const edit = (patch: Partial<Daily>) => {
    setForm({ ...shown, ...patch });
    setDirty(true);
  };

  useEffect(() => {
    if (!db) return;
    let live = true;
    (["ppdt", "tat"] as const).forEach((k) => {
      if (!saved?.[k]) return;
      getDoc(doc(db!, "tests", id(date, k))).then((d) => live && setPics((p) => ({ ...p, [k]: String(d.get("img") ?? "") })), () => {});
    });
    return () => {
      live = false;
    };
  }, [date, saved]);

  const open = (d: string) => {
    if ((dirty || Object.keys(newPics).length > 0) && !confirm("Leave without saving this day?")) return;
    setDate(d);
    setDirty(false);
    setPics({});
    setNewPics({});
    setMsg("");
  };

  async function pick(kind: Kind, file?: File) {
    if (!file) return;
    setMsg("");
    try {
      const img = await prepare(file, hazy);
      setNewPics((p) => ({ ...p, [kind]: img }));
    } catch (e) {
      setMsg(`Could not read the picture. ${errMsg(e)}`);
    }
  }

  async function save() {
    if (!db) return;
    setBusy(true);
    setMsg("");
    try {
      const b = writeBatch(db);
      const clean: Daily = {
        ...shown,
        date,
        lecturette: shown.lecturette.map((x) => x.trim()),
        interview: shown.interview.trim(),
        ca: shown.ca.map((n) => ({ title: n.title.trim(), points: n.points.trim() })),
        focusText: shown.focusText.trim(),
        ppdt: shown.ppdt || Boolean(newPics.ppdt),
        tat: shown.tat || Boolean(newPics.tat),
      };
      b.set(doc(db, "tests", id(date)), clean);
      (["ppdt", "tat"] as const).forEach((k) => newPics[k] && b.set(doc(db!, "tests", id(date, k)), { img: newPics[k] }));
      await b.commit();
      setPics((p) => ({ ...p, ...newPics }));
      setNewPics({});
      setDirty(false);
      setMsg("Saved. Students see it in the app on this date.");
    } catch (e) {
      setMsg(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  const days = Array.from({ length: DAYS }, (_, i) => {
    const d = fromKey(today);
    d.setDate(d.getDate() + i);
    return key(d);
  });

  // Several PPDT pictures at once: each goes to the next day that has none.
  async function bulk(files: FileList | null) {
    if (!db || !files?.length) return;
    const list = [...files];
    const empty = days.filter((d) => !rows[d]?.ppdt && !(d === date && newPics.ppdt));
    setBusy(true);
    setMsg("");
    let done = 0;
    try {
      for (const d of empty.slice(0, list.length)) {
        const img = await prepare(list[done], hazy);
        const b = writeBatch(db);
        b.set(doc(db, "tests", id(d)), { ...(rows[d] ?? blank(d)), ppdt: true });
        b.set(doc(db, "tests", id(d, "ppdt")), { img });
        await b.commit();
        done++;
      }
      setMsg(`${done} pictures added to the next empty days.${list.length > done ? ` ${list.length - done} were not needed.` : ""}`);
    } catch (e) {
      setMsg(`Could not add every picture. ${done} were added. ${errMsg(e)}`);
    } finally {
      setBusy(false);
    }
  }

  const f = focus[fromKey(date).getDay()];
  const picture = (kind: Kind) => {
    const src = newPics[kind] ?? (shown[kind] ? pics[kind] : undefined);
    return (
      <div className="space-y-3">
        {src && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={`${kind.toUpperCase()} picture for this day`} className="max-h-64 rounded-xl border border-[#dfe6f2]" />
        )}
        <label className={`${ghostBtn} cursor-pointer`}>
          <ImagePlus size={16} /> {src ? "Change picture" : "Add picture"}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => { pick(kind, e.target.files?.[0]); e.target.value = ""; }} />
        </label>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <Panel
        title="Next four weeks"
        action={
          <label className={`${ghostBtn} cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>
            <ImagePlus size={16} /> Add many PPDT pictures
            <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { bulk(e.target.files); e.target.value = ""; }} />
          </label>
        }
      >
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
          {days.map((d) => {
            const n = filled(rows[d]);
            const day = fromKey(d);
            return (
              <button key={d} onClick={() => open(d)} aria-pressed={d === date} className={`rounded-xl border p-2 text-left transition ${d === date ? "border-[#0c2556] bg-[#0c2556] text-white" : "border-[#dfe6f2] bg-white text-[#0c2556] hover:border-[#0c2556]"}`}>
                <span className="block text-xs font-semibold opacity-75">{day.toLocaleDateString("en-IN", { weekday: "short" })}</span>
                <span className="block text-sm font-black">{day.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                <span className="mt-1 flex items-center gap-1 text-xs font-semibold">{n === 4 ? <><Check size={13} /> Ready</> : `${n} of 4`}</span>
              </button>
            );
          })}
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm font-semibold text-[#4d5b76]">
          <input type="checkbox" checked={hazy} onChange={(e) => setHazy(e.target.checked)} className="h-4 w-4 accent-[#0c2556]" />
          Make new pictures black and white and hazy, like the real test
        </label>
      </Panel>

      <div className="flex items-center gap-2 text-lg font-black text-[#0c2556]">
        <CalendarDays size={20} /> {fromKey(date).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="PPDT picture">{picture("ppdt")}</Panel>
        <Panel title="Lecturette">
          <div className="space-y-3">
            <p className="text-sm text-[#4d5b76]">Four topics. The student picks one.</p>
            {shown.lecturette.map((x, i) => (
              <input key={i} aria-label={`Topic ${i + 1}`} placeholder={`Topic ${i + 1}`} className={inputCls} value={x} onChange={(e) => edit({ lecturette: shown.lecturette.map((y, j) => (j === i ? e.target.value : y)) })} />
            ))}
          </div>
        </Panel>
        <Panel title="Interview question">
          <Field label="Question" hint="Students who have their own AI questions get one of those instead.">
            <textarea rows={4} className={inputCls} value={shown.interview} onChange={(e) => edit({ interview: e.target.value })} />
          </Field>
        </Panel>
        <Panel title={`Task of the day: ${f.name}`}>
          {f.name === "TAT" ? (
            <><p className="mb-3 text-sm text-[#4d5b76]">{f.hint}</p>{picture("tat")}</>
          ) : f.name === "OIR" ? (
            <p className="text-sm text-[#4d5b76]">{f.hint}</p>
          ) : (
            <Field label={f.name} hint={f.hint}>
              <textarea rows={6} className={inputCls} value={shown.focusText} onChange={(e) => edit({ focusText: e.target.value })} />
            </Field>
          )}
        </Panel>
        <div className="lg:col-span-2">
          <Panel title="Current affairs">
            <div className="grid gap-4 md:grid-cols-3">
              {shown.ca.map((n, i) => {
                const set = (patch: Partial<News>) => edit({ ca: shown.ca.map((y, j) => (j === i ? { ...y, ...patch } : y)) });
                return (
                  <div key={i} className="space-y-2">
                    <input aria-label={`News ${i + 1} headline`} placeholder={`News ${i + 1} headline`} className={inputCls} value={n.title} onChange={(e) => set({ title: e.target.value })} />
                    <textarea aria-label={`News ${i + 1} points`} placeholder="Key points, one per line" rows={5} className={inputCls} value={n.points} onChange={(e) => set({ points: e.target.value })} />
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button onClick={save} disabled={busy} className={goldBtn}><Save size={16} /> {busy ? "Saving..." : "Save this day"}</button>
        <Status msg={msg} />
      </div>
    </div>
  );
}
