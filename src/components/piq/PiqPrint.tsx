"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Printer } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cellKey, piqSections } from "@/content/piq";
import { loadAttempt, loadMaster, type Attempt, type PiqData } from "@/lib/piqStore";
import { services } from "@/components/piq/MissionCard";
import { goldBtn } from "@/components/admin/ui";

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
      <div className="mb-4 flex justify-center print:hidden">
        <button onClick={() => window.print()} className={goldBtn}><Printer size={16} /> Print or save as PDF</button>
      </div>
      <article className="mx-auto max-w-[190mm] bg-white p-6 text-[11px] leading-snug text-black print:max-w-none print:p-0" style={{ fontFamily: '"Times New Roman", serif' }}>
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
        {piqSections.map((s) => (
          <section key={s.id} className="mt-3 break-inside-avoid">
            <h2 className="font-bold">{s.no}. {s.title}</h2>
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
        <p className="mt-4 text-center text-[9px]">Practice copy generated on ssbmadesimple.com. Not an official form.</p>
      </article>
    </div>
  );
}
