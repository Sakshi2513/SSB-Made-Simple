"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";
import { CheckCircle2, FileText, Sparkles, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { db } from "@/lib/firebase";
import { piqProgress } from "@/content/piq";
import { hasBasicDetails } from "@/content/basicDetails";

const DELAY = 15000;
const SNOOZE = 24 * 36e5; // "Maybe later" hides it for a day
const skip = ["/login", "/admin", "/privacy-policy", "/terms", "/refund-policy", "/profile/print", "/profile/piq"];
const snoozed = (k: string) => Date.now() - Number(localStorage.getItem(k) ?? 0) < SNOOZE;

const perks = ["Free practice tests with saved scores", "Your 30-day SSB plan and progress", "12 free AI interview questions from your PIQ"];

// 15 s after arriving: invites visitors to join, then reminds members to finish their PIQ.
export default function JoinNudge() {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const [show, setShow] = useState<null | "join" | "piq">(null);
  const [pct, setPct] = useState(0);
  const hidden = skip.some((p) => pathname.startsWith(p));

  useEffect(() => {
    if (loading || hidden) return;
    let off = false;
    const id = setTimeout(async () => {
      if (!user) {
        if (!snoozed("nudge-join")) setShow("join");
        return;
      }
      if (!db || snoozed("nudge-piq")) return;
      const [u, piq] = await Promise.all([getDoc(doc(db, "users", user.uid)), getDoc(doc(db, "piq", user.uid))]).catch(() => [null, null]);
      if (off || !u || !hasBasicDetails(u.data())) return; // the basic-details form shows first
      const p = piqProgress((piq?.data()?.data as Record<string, string>) ?? {});
      if (p < 100) { setPct(p); setShow("piq"); }
    }, DELAY);
    return () => { off = true; clearTimeout(id); };
  }, [user, loading, hidden]);

  useEffect(() => { if (user && show === "join") queueMicrotask(() => setShow(null)); }, [user, show]);
  if (!show || hidden) return null;

  const later = () => { localStorage.setItem(show === "join" ? "nudge-join" : "nudge-piq", String(Date.now())); setShow(null); };

  if (show === "piq")
    return (
      <div role="dialog" aria-label="Complete your PIQ" className="fixed bottom-20 left-3 right-3 z-[55] mx-auto max-w-sm rounded-2xl border border-[#dfe6f2] bg-white p-4 shadow-2xl md:bottom-6 md:left-6 md:right-auto">
        <button onClick={later} aria-label="Close" className="absolute right-2.5 top-2.5 rounded-full p-1 text-slate-400 hover:bg-slate-100"><X size={16} /></button>
        <div className="flex gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#0c2556] text-gold"><FileText size={20} /></span>
          <div>
            <p className="font-black text-[#0c2556]">Your PIQ is {pct}% done</p>
            <p className="mt-0.5 text-sm text-[#4d5b76]">The IO builds your whole interview from it. Finish it and get <b>12 free AI interview questions</b> made from your own life.</p>
          </div>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gold" style={{ width: `${Math.max(pct, 4)}%` }} /></div>
        <div className="mt-3 flex gap-2">
          <Link href="/profile/piq" onClick={() => setShow(null)} className="btn-gold flex-1 !py-2.5 text-center text-sm">{pct ? "Continue PIQ" : "Start my PIQ"}</Link>
          <button onClick={later} className="rounded-xl px-3 text-sm font-bold text-slate-500 hover:bg-slate-100">Later</button>
        </div>
      </div>
    );

  return (
    <div className="fixed inset-0 z-[58] grid place-items-center bg-[#08142e]/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Join SSBMadeSimple">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        <button onClick={later} aria-label="Close" className="absolute right-3 top-3 z-10 rounded-full bg-white/15 p-1.5 text-white hover:bg-white/25"><X size={18} /></button>
        <div className="bg-gradient-to-br from-[#0c2556] to-[#163f8f] px-6 pb-6 pt-7 text-white">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-gold px-2.5 py-1 text-[0.7rem] font-black uppercase tracking-wider text-[#0c2556]"><Sparkles size={12} /> Free for aspirants</p>
          <h2 className="mt-3 text-2xl font-black leading-tight">Recommended candidates don&apos;t prepare alone.</h2>
          <p className="mt-2 text-sm text-white/80">Create your free account in 30 seconds and turn reading into a real SSB plan.</p>
        </div>
        <div className="px-6 py-5">
          <ul className="space-y-2.5">
            {perks.map((p) => <li key={p} className="flex items-start gap-2.5 text-sm font-semibold text-[#33415c]"><CheckCircle2 size={18} className="mt-px shrink-0 text-green-600" /> {p}</li>)}
          </ul>
          <Link href={`/login?mode=signup&next=${encodeURIComponent(pathname)}`} onClick={() => setShow(null)} className="btn-gold mt-5 block w-full !py-3 text-center">Create free account</Link>
          <p className="mt-3 text-center text-sm text-[#4d5b76]">Already a member? <Link href={`/login?next=${encodeURIComponent(pathname)}`} onClick={() => setShow(null)} className="font-bold text-[#1c4cb0] hover:underline">Log in</Link></p>
          <button onClick={later} className="mt-1 w-full py-1 text-xs font-semibold text-slate-400 hover:text-slate-600">Maybe later</button>
        </div>
      </div>
    </div>
  );
}
