"use client";

import { useEffect, useState } from "react";
import { Download, FileText, Loader2, Lock, Presentation, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { auth } from "@/lib/firebase";
import type { DownloadItem } from "@/content/downloads";

const colours: Record<string, string> = { OIR: "#3b9cff", PPDT: "#8a63d2", TAT: "#ff8f1f", WAT: "#2f6b3a", SRT: "#d9534f", SDT: "#0f8f8f", GTO: "#4a7a2e", Interview: "#0c2556", PIQ: "#b8860b", General: "#1c4cb0" };
const order = ["General", "OIR", "PPDT", "TAT", "WAT", "SRT", "SDT", "GTO", "Interview", "PIQ"];
const rank = (t: string) => (order.indexOf(t) + 1 || order.length + 1);
const labels: Record<string, string> = { General: "Books", PIQ: "PIQ form" };
const top = (d: DownloadItem) => (d.topic ?? "General").split(" · ")[0];

// Topic tabs and search over the free files. `limit` keeps the home page version short.
export default function DownloadLibrary({ items, limit, compact }: { items: DownloadItem[]; limit?: number; compact?: boolean }) {
  const topics = [...new Set(items.map(top))].sort((a, b) => rank(a) - rank(b));
  const [topic, setTopic] = useState("All");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const { user } = useAuth();
  const router = useRouter();

  async function download(d: DownloadItem) {
    if (!user) return router.push("/login?next=/study-material");
    setError("");
    // Links added in Admin point elsewhere and open directly; Drive files come through our server.
    if (!d.file!.startsWith("/api/")) return void window.open(d.file, "_blank", "noopener");
    setBusy(d.file!);
    try {
      const res = await fetch(d.file!, { headers: { Authorization: `Bearer ${await auth?.currentUser?.getIdToken()}` } });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Could not download this file.");
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = d.fileName ?? d.title;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not download this file.");
    } finally {
      setBusy("");
    }
  }

  // Links such as /study-material?topic=TAT#free open straight on that tab.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("topic");
    if (wanted) queueMicrotask(() => setTopic(wanted));
    // The page streams in, so the browser can miss a #free or #guides jump on its own.
    const hash = window.location.hash.slice(1);
    if (compact && hash) setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: "instant" }), 600);
  }, [compact]);

  const matches = items
    .filter((d) => (topic === "All" || top(d) === topic) && d.title.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => rank(top(a)) - rank(top(b)) || a.title.localeCompare(b.title, "en", { numeric: true }));
  const shown = limit ? matches.slice(0, limit) : matches;

  if (compact) {
    // Topic tiles on top, the chosen topic's files underneath.
    const active = topics.includes(topic) ? topic : topics[0];
    const files = items.filter((d) => top(d) === active).sort((a, b) => a.title.localeCompare(b.title, "en", { numeric: true }));
    const c = colours[active] ?? "#1c4cb0";
    return (
      <div>
        <div role="tablist" aria-label="Free topics" className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-4 xl:grid-cols-5">
          {topics.map((t) => {
            const on = t === active;
            const colour = colours[t] ?? "#1c4cb0";
            return (
              <button key={t} role="tab" aria-selected={on} onClick={() => setTopic(t)} style={on ? { background: colour, borderColor: colour } : { borderTopColor: colour }} className={`rounded-xl border border-t-4 px-1 py-2.5 text-center ${on ? "text-white shadow-lg" : "border-[#dfe6f2] bg-white text-[#0c2556] hover:bg-[#f6f8fc]"}`}>
                <span className="block text-xl font-black leading-none">{items.filter((d) => top(d) === t).length}</span>
                <span className="mt-1 block truncate text-[0.7rem] font-extrabold uppercase tracking-wide">{labels[t] ?? t}</span>
              </button>
            );
          })}
        </div>
        {error && <p role="alert" className="mt-3 text-sm font-bold text-red-600">{error}</p>}
        <ul className="mt-4 space-y-2">
          {files.map((d) => {
            const slides = /PowerPoint/i.test(d.description);
            const Icon = slides ? Presentation : FileText;
            return (
              <li key={d.file ?? d.title}>
                <button type="button" onClick={() => d.file && download(d)} disabled={!d.file || busy === d.file} aria-label={user ? `Download ${d.title}` : `Log in to download ${d.title}`} className="group flex w-full items-center gap-3 rounded-2xl border border-[#dfe6f2] bg-white p-3 text-left transition-colors hover:border-[#0c2556] disabled:opacity-60">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-white" style={{ background: c }}><Icon size={20} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-extrabold leading-snug text-[#0c2556]">{d.title}</span>
                    <span className="text-xs font-medium text-[#6b7589]">{d.file ? (slides ? "Slides" : "PDF") : "Coming soon"} · Free</span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#eef3fb] px-3 py-1.5 text-xs font-extrabold text-[#1c4cb0] group-hover:bg-gold group-hover:text-[#0c2556]">
                    {busy === d.file ? <Loader2 size={14} className="animate-spin" /> : user ? <Download size={14} /> : <Lock size={13} />} {user ? "Get" : "Log in"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {user && <p className="mt-3 text-xs font-semibold text-[#4d5b76]">Saved in <Link href="/profile/library#downloads" className="font-bold text-[#1c4cb0] hover:underline">My Downloads</Link></p>}
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Topics" className="flex max-w-full flex-wrap gap-2">
          {["All", ...topics].map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={topic === t}
              onClick={() => setTopic(t)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${topic === t ? "border-[#0c2556] bg-[#0c2556] text-white" : "border-[#dfe6f2] bg-white text-[#4d5b76] hover:border-gold"}`}
            >
              {labels[t] ?? t} <span className="opacity-60">{t === "All" ? items.length : items.filter((d) => top(d) === t).length}</span>
            </button>
          ))}
        </div>
        {!limit && (
          <label className="relative block w-full sm:w-64">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6b7589]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search files" aria-label="Search files" className="w-full rounded-xl border border-[#dfe6f2] bg-white py-2.5 pl-9 pr-3 text-sm text-[#0c2556] outline-none focus:border-[#1c4cb0]" />
          </label>
        )}
      </div>

      {error && <p role="alert" className="mt-3 text-sm font-bold text-red-600">{error}</p>}
      {!user && <p className="mt-3 text-sm font-semibold text-[#4d5b76]">Log in free to download.</p>}
      {user && !limit && <p className="mt-3 text-sm font-semibold text-[#4d5b76]">Everything you download is saved in <Link href="/profile/library#downloads" className="font-bold text-[#1c4cb0] hover:underline">My Downloads</Link>.</p>}
      {shown.length === 0 && <p className="py-10 text-center text-sm text-[#6b7589]">No files found.</p>}
      <div className="mt-4 gap-4 md:columns-2">
        {topics.filter((t) => shown.some((d) => top(d) === t)).map((t) => (
          <section key={t} aria-label={labels[t] ?? t} className="mb-5 break-inside-avoid">
            <h3 className="mb-2 text-xs font-extrabold uppercase tracking-[0.18em] text-[#6b7589]">{labels[t] ?? t}</h3>
            <ul className="divide-y divide-[#eef1f6] overflow-hidden rounded-xl border border-[#dfe6f2] bg-white">
              {shown.filter((d) => top(d) === t).map((d) => {
                const slides = /PowerPoint/i.test(d.description);
                const Icon = slides ? Presentation : FileText;
                const body = (
                  <>
                    <Icon size={18} className="shrink-0" style={{ color: colours[t] ?? "#1c4cb0" }} />
                    <span className="min-w-0 flex-1 text-sm font-bold text-[#0c2556]">{d.title}</span>
                    <span className="text-xs font-medium text-[#6b7589]">{d.file ? (slides ? "Slides" : "PDF") : "Coming soon"}</span>
                    {d.file && <span className="text-[#1c4cb0]">{busy === d.file ? <Loader2 size={16} className="animate-spin" /> : user ? <Download size={16} /> : <Lock size={15} />}</span>}
                  </>
                );
                const row = "flex w-full items-center gap-3 px-4 py-3 text-left";
                return (
                  <li key={d.file ?? d.title}>
                    {d.file ? (
                      <button type="button" onClick={() => download(d)} disabled={busy === d.file} aria-label={user ? `Download ${d.title}` : `Log in to download ${d.title}`} className={`${row} hover:bg-[#f6f8fc]`}>{body}</button>
                    ) : (
                      <div className={`${row} opacity-60`}>{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
