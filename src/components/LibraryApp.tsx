"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { collection, getDocs, query, where } from "firebase/firestore";
import { CheckCircle2, Download, FileText, Loader2, Lock, PlayCircle, Receipt, ShoppingBag } from "lucide-react";
import { auth, db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import Article from "@/components/Article";
import MyDownloads from "@/components/MyDownloads";
import { panel, panelHead, panelTitle } from "@/components/piq/MissionCard";
import { bookByProduct } from "@/content/books";
import { startDownload } from "@/lib/startDownload";
import { builtinProducts } from "@/content/products";

const action = "inline-flex items-center justify-center gap-2 rounded-lg bg-[#1c4cb0] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#0c2556] disabled:opacity-60";
type Item = { id: string; kind: string; title: string; description: string; url: string; body: string; order: number; size?: number };
type Purchase = { id: string; name: string; amount: number; status: string; at: number };
type Owned = { productId: string; name: string; expires: number | null; items: Item[] };

const ytId = (u: string) => u.match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/)?.[1];

const mb = (n?: number) => (n ? `${(n / 1048576).toFixed(n < 10485760 ? 1 : 0)} MB` : "");

export default function LibraryApp() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const justPaid = useSearchParams().get("paid") === "1";
  const [owned, setOwned] = useState<Owned[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState<{ id: string; text: string; bad?: boolean } | null>(null);
  const [purchases, setPurchases] = useState<Purchase[]>([]);

  async function download(id: string) {
    setBusy(id);
    setNote(null);
    try {
      await startDownload(`/api/premium-files/${id}`);
      setNote({ id, text: "Download started. Check your browser's downloads. Large guides can take a few minutes." });
    } catch (e) {
      setNote({ id, text: e instanceof Error ? e.message : "Could not download this file.", bad: true });
    } finally {
      setBusy("");
    }
  }

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  useEffect(() => {
    if (!user || !db) return;
    const database = db;
    (async () => {
      const names: Record<string, string> = Object.fromEntries(builtinProducts.map((p) => [p.id, p.name]));
      try {
        (await getDocs(collection(database, "products"))).forEach((d) => {
          if (d.data().name) names[d.id] = String(d.data().name);
        });
      } catch {}
      // Safety net: if a payment succeeded but the unlock was missed, the server checks Razorpay and unlocks it.
      try {
        await fetch("/api/payments/sync", { method: "POST", headers: { Authorization: `Bearer ${await auth?.currentUser?.getIdToken()}` } });
      } catch {}
      try {
        const pay = await getDocs(query(collection(database, "payments"), where("uid", "==", user.uid)));
        setPurchases(
          pay.docs
            .map((d) => ({ id: d.id, name: String(d.data().productName ?? d.data().productId), amount: Number(d.data().amount ?? 0), status: String(d.data().status), at: (d.data().createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0 }))
            .sort((a, b) => b.at - a.at),
        );
      } catch {}
      const enr = await getDocs(query(collection(database, "enrollments"), where("uid", "==", user.uid)));
      const now = Date.now();
      const active = enr.docs
        .map((d) => ({ pid: String(d.data().productId), exp: (d.data().expiresAt as { toMillis?: () => number } | null)?.toMillis?.() ?? null }))
        .filter((e) => e.exp === null || e.exp > now);
      const out: Owned[] = [];
      // PDFs placed in the Drive "Premium" folders; the server only lists packs this user has bought.
      let driveFiles: Record<string, { id: string; title: string; topic: string; name: string; size?: number }[]> = {};
      try {
        const res = await fetch("/api/premium-files", { headers: { Authorization: `Bearer ${await auth?.currentUser?.getIdToken()}` } });
        if (res.ok) driveFiles = (await res.json()).files ?? {};
      } catch {}
      for (const e of active) {
        let items: Item[] = [];
        try {
          const snap = await getDocs(query(collection(database, "premium"), where("productId", "==", e.pid)));
          items = snap.docs
            .map((d) => ({
              id: d.id,
              kind: String(d.data().kind),
              title: String(d.data().title ?? ""),
              description: String(d.data().description ?? ""),
              url: String(d.data().url ?? ""),
              body: String(d.data().body ?? ""),
              order: Number(d.data().order ?? 0),
            }))
            .sort((a, b) => a.order - b.order);
        } catch {}
        items = [...items, ...(driveFiles[e.pid] ?? []).map((d) => ({ id: d.id, kind: "drive", title: d.title, description: d.topic, url: d.name, body: "", order: 0, size: d.size }))];
        out.push({ productId: e.pid, name: names[e.pid] ?? e.pid, expires: e.exp, items });
      }
      setOwned(out);
    })().catch(() => setOwned([]));
  }, [user]);

  if (loading || !user || owned === null) return <p className="py-16 text-center text-[#6b7589]">Loading your library...</p>;

  return (
    <div className="space-y-6">
      {justPaid && (
        <div role="status" className="flex items-center gap-3 rounded-2xl bg-[#e4f1dc] p-4 font-bold text-[#3d6b24]">
          <CheckCircle2 /> Payment successful. Your purchase is unlocked below.
        </div>
      )}
      {owned.length === 0 && (
        <div className={`${panel} p-8 text-center`}>
          <Lock className="mx-auto text-[#1c4cb0]" size={32} />
          <h2 className="mt-3 text-xl font-black text-[#0c2556]">Nothing unlocked yet</h2>
          <p className="mt-1 text-[#4d5b76]">Buy a pack or the 30-day plan and it appears here instantly.</p>
          <Link href="/subscription" className="btn-gold btn-shine mt-5"><ShoppingBag size={16} /> View plans</Link>
        </div>
      )}
      {owned.map((o) => {
        const book = bookByProduct(o.productId);
        return (
          <section key={o.productId} className={panel}>
            <div className={panelHead}>
              <h2 className={panelTitle}>{o.name}</h2>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                {o.expires ? `Access until ${new Date(o.expires).toLocaleDateString("en-IN", { dateStyle: "medium" })}` : "Lifetime access"}
              </span>
            </div>
            {o.items.length === 0 && <p className="p-5 text-sm text-slate-500">Content for this pack is being added. You will see it here as soon as it is ready.</p>}
            <ul className="divide-y divide-slate-100">
              {o.items.map((it) => {
                const yt = it.kind === "video" ? ytId(it.url) : null;
                const file = it.kind === "drive" || it.kind === "pdf";
                return (
                  <li key={it.id} className="px-5 py-4">
                    <div className="flex flex-wrap items-center gap-4">
                      {book && it.kind === "drive" ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={`/books/${book.slug}/thumb.webp`} alt="" width={54} height={76} className="h-[76px] w-[54px] shrink-0 rounded object-cover shadow-md ring-1 ring-black/10" />
                      ) : (
                        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-blue-50 text-[#1c4cb0]">
                          {it.kind === "video" ? <PlayCircle size={22} /> : <FileText size={22} />}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm font-extrabold text-slate-900">{book && it.kind === "drive" && o.items.length === 1 ? book.title : it.title}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {it.kind === "drive" ? [/\.pdf$/i.test(it.url) ? "PDF" : "Slides", book ? `${book.pages} pages` : it.description, mb(it.size)].filter(Boolean).join(" · ") : it.description}
                        </p>
                      </div>
                      {it.kind === "drive" && (
                        <button onClick={() => download(it.id)} disabled={busy === it.id} className={`${action} w-full sm:w-auto`}>
                          {busy === it.id ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} {busy === it.id ? "Starting..." : "Download"}
                        </button>
                      )}
                      {file && it.kind === "pdf" && it.url && <a href={it.url} target="_blank" rel="noopener noreferrer" className={action}><Download size={16} /> Download</a>}
                      {it.kind === "video" && !yt && it.url && <a href={it.url} target="_blank" rel="noopener noreferrer" className={action}><PlayCircle size={16} /> Watch</a>}
                      {it.kind === "article" && <button onClick={() => setOpen(open === it.id ? null : it.id)} className={action}>{open === it.id ? "Hide" : "Read"}</button>}
                    </div>
                    {note?.id === it.id && <p role="status" className={`mt-3 rounded-lg px-3 py-2 text-xs font-semibold ${note.bad ? "bg-red-50 text-red-700" : "bg-blue-50 text-[#1c4cb0]"}`}>{note.text}</p>}
                    {yt && (
                      <div className="mt-3 aspect-video max-w-2xl overflow-hidden rounded-lg">
                        <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${yt}`} title={it.title} allowFullScreen />
                      </div>
                    )}
                    {it.kind === "article" && open === it.id && (
                      <div className="mt-4 border-t border-slate-100 pt-4 text-[#33415c]">
                        <Article body={it.body.split("\n").map((l) => l.trim()).filter(Boolean)} />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
      <MyDownloads />

      {purchases.length > 0 && (
        <section className={panel}>
          <div className={panelHead}><h2 className={`${panelTitle} flex items-center gap-2`}><Receipt size={18} className="text-[#1c4cb0]" /> My purchases</h2></div>
          <ul className="divide-y divide-slate-100 px-5 py-2">
            {purchases.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate font-extrabold text-[#0c2556]">{p.name}</p>
                  <p className="text-xs text-[#6b7589]">₹{p.amount} · {p.at ? new Date(p.at).toLocaleDateString("en-IN", { dateStyle: "medium" }) : ""}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-extrabold ${p.status === "paid" ? "bg-[#e4f1dc] text-[#3d6b24]" : p.status === "refunded" || p.status === "partially_refunded" ? "bg-[#eef3fb] text-[#1c4cb0]" : "bg-[#fff3d6] text-[#8a5a00]"}`}>
                    {p.status === "paid" ? "Paid" : p.status === "refunded" ? "Refunded" : p.status === "partially_refunded" ? "Part refunded" : p.status === "failed" ? "Failed" : "Not completed"}
                  </span>
                  {(p.status === "paid" || p.status === "refunded") && <Link href={`/library/receipt?order=${p.id}`} className="text-sm font-bold text-[#1c4cb0] hover:underline">Receipt</Link>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      </div>
    </div>
  );
}
