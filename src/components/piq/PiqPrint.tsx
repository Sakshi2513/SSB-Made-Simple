"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Download, Loader2, Pencil, Printer } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cellKey, sectionsFor } from "@/content/piq";
import { loadAttempt, loadMaster, type Attempt, type PiqData } from "@/lib/piqStore";
import { services } from "@/components/piq/MissionCard";
import { ghostBtn, goldBtn } from "@/components/admin/ui";
import { piqProgress } from "@/content/piq";
import { ipVisible } from "@/content/interviewProfile";

const cell = "border border-black px-1.5 py-1 align-top";

// Printable practice copy in the order of the real form. The admin may open a student's copy with ?uid=.
export default function PiqPrint() {
  const { user, role } = useAuth();
  const params = useSearchParams();
  const attemptId = params.get("attempt");
  const uid = role === "admin" && params.get("uid") ? params.get("uid")! : user?.uid;
  const [data, setData] = useState<PiqData | null>(null);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const sheet = useRef<HTMLElement>(null);
  const own = uid === user?.uid;
  const edit = (hash = "") => `/profile/piq${attemptId ? `?attempt=${attemptId}` : ""}${hash}`;

  // Renders the sheet to an image and slices it into A4 pages.
  async function download() {
    if (!sheet.current) return;
    setBusy(true);
    try {
      const [{ toPng }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);
      const el = sheet.current;
      el.classList.add("pdf-mode");
      const img = await toPng(el, { pixelRatio: 2, backgroundColor: "#ffffff" });
      el.classList.remove("pdf-mode");
      const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
      const w = 190, h = (el.offsetHeight * w) / el.offsetWidth, page = 277;
      for (let y = 0; y < h; y += page) {
        if (y) doc.addPage();
        doc.addImage(img, "PNG", 10, 10 - y, w, h, undefined, "FAST");
        doc.setFillColor(255, 255, 255); doc.rect(0, 0, 210, 10, "F"); doc.rect(0, 287, 210, 10, "F");
      }
      doc.save(`PIQ${attempt?.entry ? "-" + attempt.entry : ""}.pdf`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create the PDF.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!uid) return;
    (async () => {
      if (!attemptId) return setData((await loadMaster(uid)).data);
      const a = await loadAttempt(uid, attemptId);
      setAttempt(a);
      setData(a?.data ?? {});
    })().catch((e) => setError(e.message));
  }, [uid, attemptId]);

  if (!data) return <p className="py-16 text-center text-[#6b7589]">{error || "Loading..."}</p>;

  return (
    <div>
      <div className="sticky top-[69px] z-20 mx-auto mb-4 flex max-w-[190mm] flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#dfe6f2] bg-white/95 p-3 shadow-sm backdrop-blur print:hidden lg:top-24">
        <div>
          <p className="text-sm font-black text-[#0c2556]">{piqProgress(data)}% complete</p>
          {own && <p className="text-xs text-slate-500">Click any section to edit it.</p>}
          {error && <p className="text-xs font-bold text-red-600">{error}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {own && <Link href={edit()} className={ghostBtn}><Pencil size={15} /> Edit PIQ</Link>}
          <button onClick={() => window.print()} className={ghostBtn}><Printer size={15} /> Print</button>
          <button onClick={download} disabled={busy} className={goldBtn}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} {busy ? "Preparing..." : "Download PDF"}</button>
        </div>
      </div>
      <article ref={sheet} className="mx-auto max-w-[190mm] bg-white p-6 text-[11px] leading-snug text-black print:max-w-none print:p-0" style={{ fontFamily: '"Times New Roman", serif' }}>
        <p className="text-center font-bold underline">CONFIDENTIAL (PRACTICE COPY)</p>
        <h1 className="mb-3 text-center text-base font-bold">PERSONAL INFORMATION QUESTIONNAIRE</h1>
        {attempt && (
          <p className="mb-2 font-bold">{[services[attempt.service]?.name, attempt.entry, attempt.course, attempt.ssbDate && `SSB date: ${attempt.ssbDate}`].filter(Boolean).join("  |  ")}</p>
        )}
        <table className="w-full border-collapse">
          <tbody>
            <tr>{["1. Selection Board (No. and Place)", "Batch No.", "Chest No.", "UPSC / Other Roll No."].map((h) => <td key={h} className={`${cell} font-bold`}>{h}</td>)}</tr>
            <tr>{[attempt?.board, attempt?.batch, attempt?.chest, attempt?.roll].map((v, i) => <td key={i} className={`${cell} h-7`}>{v}</td>)}</tr>
          </tbody>
        </table>
        {sectionsFor(data).map((s) => (
          <section key={s.id} className={`group relative mt-3 break-inside-avoid ${s.id === "svc" ? "break-before-page" : ""} rounded ${own ? "-mx-2 px-2 py-1 transition hover:bg-amber-50 [.pdf-mode_&]:hover:bg-transparent print:hover:bg-transparent" : ""}`}>
            {own && <Link href={edit(`#piq-${s.id}`)} aria-label={`Edit ${s.title}`} className="absolute inset-0 z-10 print:hidden [.pdf-mode_&]:hidden" />}
            <h2 className="flex items-center gap-2 font-bold">{s.no}. {s.title}{own && <span className="ml-auto hidden items-center gap-1 rounded-full bg-[#0c2556] px-2 py-0.5 font-sans text-[10px] text-white group-hover:inline-flex print:!hidden [.pdf-mode_&]:!hidden"><Pencil size={10} /> Edit</span>}</h2>
            {s.fields?.map((f) => (
              <p key={f.k} className="mt-1 flex gap-2">
                <span>{f.label}:</span>
                <span className="min-h-4 flex-1 border-b border-dotted border-black font-bold">{data[f.k]}</span>
              </p>
            ))}
            {s.table && (
              <table className="mt-1.5 w-full border-collapse">
                <thead><tr>{s.table.head.map((h) => <th key={h} className={`${cell} text-left`}>{h}</th>)}</tr></thead>
                <tbody>
                  {s.table.rows.map((row, i) => (
                    <tr key={row}>
                      <td className={cell}>{row}</td>
                      {s.table!.cols.map((c) => <td key={c} className={`${cell} h-6`}>{data[cellKey(s.table!.k, i, c)]}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        ))}
        {ipVisible(data).some((q) => data[q.k]) && (
          <section className="mt-4 break-before-page">
            <h2 className="font-bold">Loophole check (candidate&apos;s own answers, not part of the official PIQ)</h2>
            {ipVisible(data).filter((q) => data[q.k]).map((q) => (
              <p key={q.k} className="mt-1 flex gap-2"><span>{q.q}:</span><span className="flex-1 border-b border-dotted border-black font-bold">{data[q.k]}</span></p>
            ))}
            {own && <Link href="/profile/questions" className="mt-2 inline-block font-sans text-xs font-bold text-[#1c4cb0] underline print:hidden [.pdf-mode_&]:hidden">Edit these answers</Link>}
          </section>
        )}
        <p className="mt-4 text-center text-[9px]">Practice copy generated on ssbmadesimple.com. Not an official form.</p>
      </article>
    </div>
  );
}
