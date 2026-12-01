"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import BuyButton from "@/components/BuyButton";
import { UPDATED } from "@/content/books";
import { ChevronLeft, ChevronRight, Download, Lock, X } from "lucide-react";

type Props = { slug: string; title: string; pages: number; shown: number; accent: string; productId: string; price: number };

// Cover thumbnail, three buttons and a full-screen page viewer for the first pages of a book.
export function BookButtons({ slug, title, pages, shown, accent, productId, price }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* One slim glass bar at the bottom of the card. */}
      <button onClick={() => setOpen(true)} aria-label={`Preview ${title}`} className="group/bar absolute inset-x-5 bottom-5 z-10 flex items-center gap-3.5 rounded-2xl border border-white/25 bg-black/70 p-2.5 pr-4 text-left transition hover:border-white/50 hover:bg-black/80">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/books/${slug}/thumb.webp`} alt="" width={44} height={62} loading="lazy" className="h-[62px] w-11 shrink-0 rounded-[4px] object-cover shadow-lg ring-1 ring-white/30" />
        <span className="min-w-0 flex-1">
          <span className="block text-[0.7rem] font-extrabold uppercase tracking-[0.16em]" style={{ color: accent }}>Complete guide · {pages} pages</span>
          <span className="block truncate text-sm font-bold text-white">Read the first {shown} pages free</span>
          <span className="mt-0.5 inline-flex items-center gap-1 text-[0.68rem] font-semibold text-white/70"><span className="h-1.5 w-1.5 rounded-full bg-[#6ee07a]" aria-hidden="true" />{UPDATED}</span>
        </span>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#0c2556] transition group-hover/bar:translate-x-0.5" style={{ background: accent }}><ChevronRight size={18} /></span>
      </button>

      {open && <Viewer slug={slug} title={title} pages={pages} shown={shown} accent={accent} productId={productId} price={price} onClose={() => setOpen(false)} />}
    </>
  );
}

// A plain button that opens the same viewer. Used on the Books page.
export function PreviewButton({ slug, title, pages, shown, accent, productId, price, className = "", children }: Props & { className?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className={className}>{children}</button>
      {open && <Viewer slug={slug} title={title} pages={pages} shown={shown} accent={accent} productId={productId} price={price} onClose={() => setOpen(false)} />}
    </>
  );
}

function Viewer({ slug, title, pages, shown, accent, productId, price, onClose }: Props & { onClose: () => void }) {
  const [i, setI] = useState(0); // 0..shown-1 are pages; shown is the unlock slide
  const last = shown;
  const startX = useRef<number | null>(null);
  const go = useCallback((d: number) => setI((v) => Math.min(last, Math.max(0, v + d))), [last]);

  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", key);
    };
  }, [go]);

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#05080f]" role="dialog" aria-modal="true" aria-label={`${title} preview`}>
      <div className="flex items-center justify-between gap-3 px-4 py-3 text-white">
        <p className="min-w-0 truncate text-sm font-extrabold">{title} <span className="font-medium text-white/60">· {i < last ? `Page ${i + 1} of ${pages}` : "End of preview"} · {UPDATED}</span></p>
        <div className="ml-auto hidden items-center gap-2 sm:flex">
          <Link href="/downloads?topic=General" onClick={onClose} className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-3 py-1.5 text-xs font-bold hover:bg-white/10"><Download size={14} /> Free sample</Link>
          <BuyButton productId={productId} label={`Buy full book ₹${price}`} price={price} className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-3 py-1.5 text-xs font-black text-[#0c2556] hover:brightness-110" />
        </div>
        <button onClick={onClose} aria-label="Close preview" autoFocus className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 hover:bg-white/20"><X size={20} /></button>
      </div>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-2 md:px-16"
        onTouchStart={(e) => (startX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (startX.current === null) return;
          const dx = e.changedTouches[0].clientX - startX.current;
          if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
          startX.current = null;
        }}
      >
        <button onClick={() => go(-1)} disabled={i === 0} aria-label="Previous page" className="absolute left-2 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/30 disabled:opacity-25 md:left-5"><ChevronLeft size={22} /></button>
        {i < last ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={`/books/${slug}/p${i + 1}.webp`} alt={`${title}, page ${i + 1}`} className="max-h-[calc(100dvh-8.5rem)] max-w-full rounded-md bg-white object-contain shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]" />
        ) : (
          <div className="mx-auto max-w-md rounded-3xl border border-white/15 bg-white/[0.06] p-8 text-center text-white">
            <Lock className="mx-auto" style={{ color: accent }} size={34} />
            <h3 className="mt-3 text-2xl font-black">Keep reading</h3>
            <p className="mt-2 text-white/75">You have seen {shown} of {pages} pages. The full book is yours for ₹{price} for 90 days, and the material is fully {UPDATED.replace("Updated", "updated")}.</p>
            <BuyButton productId={productId} label={`Buy full book ₹${price}`} price={price} className="btn-gold btn-shine mt-5 w-full !py-3" />
            <Link href="/books" onClick={onClose} className="mt-3 block text-sm font-bold text-white/80 hover:underline">All 3 guides for ₹149</Link>
            <Link href="/downloads?topic=General" onClick={onClose} className="mt-3 inline-flex items-center justify-center gap-2 text-sm font-bold text-white/80 hover:underline"><Download size={15} /> Or download the free sample</Link>
          </div>
        )}
        <button onClick={() => go(1)} disabled={i === last} aria-label="Next page" className="absolute right-2 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/30 disabled:opacity-25 md:right-5"><ChevronRight size={22} /></button>
      </div>

      <div className="flex justify-center gap-1.5 overflow-x-auto px-4 py-3" role="tablist" aria-label="Pages">
        {Array.from({ length: shown + 1 }, (_, n) => (
          <button key={n} role="tab" aria-selected={n === i} aria-label={n < shown ? `Page ${n + 1}` : "Unlock"} onClick={() => setI(n)} className={`h-1.5 shrink-0 rounded-full transition-all ${n === i ? "w-8" : "w-4 bg-white/30 hover:bg-white/50"}`} style={n === i ? { background: accent } : undefined} />
        ))}
      </div>
    </div>
  );
}
