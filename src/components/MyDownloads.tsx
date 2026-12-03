"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Download, History, Loader2 } from "lucide-react";
import { auth } from "@/lib/firebase";

type Row = { id: string; title: string; topic: string; fileName: string; premium: boolean; at: number };
const bearer = async () => ({ Authorization: `Bearer ${await auth?.currentUser?.getIdToken()}` });

// History of files this user downloaded, with one-click download again.
export default function MyDownloads() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/my-downloads", { headers: await bearer() });
      if (!res.ok) throw new Error();
      setRows((await res.json()).items);
    } catch {
      setRows([]);
      setError("Could not load your downloads. Please refresh.");
    }
  }, []);

  useEffect(() => {
    queueMicrotask(load);
  }, [load]);

  // The list arrives after the page, so a #downloads link is scrolled to here.
  const ready = rows !== null;
  useEffect(() => {
    if (ready && window.location.hash === "#downloads") document.getElementById("downloads")?.scrollIntoView({ behavior: "instant" });
  }, [ready]);

  async function again(r: Row) {
    setBusy(r.id);
    setError("");
    try {
      const res = await fetch(`/api/${r.premium ? "premium-files" : "files"}/${r.id}`, { headers: await bearer() });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Could not download this file.");
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = r.fileName || r.title;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not download this file.");
    } finally {
      setBusy("");
    }
  }

  return (
    <section id="downloads" className="scroll-mt-28 rounded-3xl border border-[#dfe6f2] bg-white p-5 shadow-[0_18px_40px_-28px_rgba(12,37,86,0.5)] md:p-6">
      <h2 className="flex items-center gap-2 text-lg font-black text-[#0c2556]"><History size={19} className="text-[#1c4cb0]" /> My Downloads</h2>
      {error && <p role="alert" className="mt-2 text-sm font-bold text-red-600">{error}</p>}
      {rows === null && <p className="mt-3 text-sm text-[#6b7589]">Loading...</p>}
      {rows?.length === 0 && !error && (
        <p className="mt-3 text-sm text-[#4d5b76]">Files you download appear here. <Link href="/study-material#free" className="font-bold text-[#1c4cb0] hover:underline">Browse free downloads</Link></p>
      )}
      {rows && rows.length > 0 && (
        <ul className="mt-3 max-h-96 divide-y divide-[#eef1f6] overflow-y-auto">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate font-extrabold text-[#0c2556]">{r.title}</p>
                <p className="text-xs text-[#6b7589]">{r.premium ? "Premium" : "Free"}{r.at ? ` · ${new Date(r.at).toLocaleDateString("en-IN", { dateStyle: "medium" })}` : ""}</p>
              </div>
              <button onClick={() => again(r)} disabled={busy === r.id} aria-label={`Download ${r.title} again`} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#eef3fb] text-[#1c4cb0] hover:bg-gold hover:text-[#0c2556]">
                {busy === r.id ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
