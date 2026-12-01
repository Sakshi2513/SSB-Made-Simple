import Image from "next/image";
import { BookOpen, Check, Sparkles } from "lucide-react";
import BuyButton from "@/components/BuyButton";
import { PreviewButton } from "@/components/home/BookPreview";
import { books, BUNDLE_ID, UPDATED } from "@/content/books";
import { getProducts } from "@/lib/content";

// The three service guides and the bundle, shared by the home page and /books.
export default async function BookShelf() {
  const products = await getProducts();
  const price = (id: string, fallback: number) => products.find((p) => p.id === id)?.price ?? fallback;
  const bundle = price(BUNDLE_ID, 149);
  const singles = books.reduce((s, b) => s + price(b.product, 59), 0);
  const save = singles - bundle;

  return (
    <div>
      <ul className="grid gap-5 md:grid-cols-3">
        {books.map((b) => {
          const p = price(b.product, 59);
          return (
            <li key={b.slug} className="flex flex-col overflow-hidden rounded-3xl border border-[#dfe6f2] bg-white shadow-[0_18px_40px_-28px_rgba(12,37,86,0.5)]">
              <div className="relative flex justify-center bg-gradient-to-b from-[#eef3fb] to-white px-6 pb-2 pt-7">
                <span className="absolute inset-x-0 top-0 h-1.5" style={{ background: b.accent }} />
                <Image src={`/books/${b.slug}/p1.webp`} alt={`${b.title} cover`} width={220} height={311} sizes="220px" className="h-auto w-40 rounded-md shadow-[0_22px_36px_-14px_rgba(12,37,86,0.55)] ring-1 ring-black/10" />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="text-lg font-black text-[#0c2556]">{b.title}</h3>
                <p className="mt-1 text-sm text-[#4d5b76]">{b.blurb}</p>
                <p className="mt-3 flex items-center gap-2 text-xs font-bold text-[#3d6b24]"><Check size={14} /> {b.pages} pages · {UPDATED}</p>
                <p className="mt-3 text-3xl font-black text-[#0c2556]">₹{p}<span className="ml-1.5 text-xs font-bold text-[#6b7589]">90 days</span></p>
                <div className="mt-auto grid gap-2 pt-4">
                  <BuyButton productId={b.product} label={`Buy for ₹${p}`} price={p} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0c2556] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#143a82]" />
                  <PreviewButton slug={b.slug} title={b.title} pages={b.pages} shown={8} accent={b.accent} productId={b.product} price={p} className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#dfe6f2] px-5 py-2.5 text-sm font-bold text-[#0c2556] transition hover:border-[#0c2556]">
                    <BookOpen size={16} /> Read first 8 pages free
                  </PreviewButton>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="relative mt-6 overflow-hidden rounded-3xl bg-gradient-to-br from-[#10131b] via-[#252b3a] to-[#10131b] p-6 text-white md:p-8">
        <div className="absolute -right-10 -top-14 h-56 w-56 rounded-full bg-gold/25 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-gold px-3 py-1 text-[0.7rem] font-black uppercase tracking-[0.16em] text-[#0c2556]"><Sparkles size={13} /> Best value</p>
            <h3 className="mt-3 text-2xl font-black uppercase tracking-tight">All 3 service guides</h3>
            <p className="mt-1 text-white/70">Army, Navy and Air Force together, 142 pages, {UPDATED.replace("Updated", "updated")}.</p>
          </div>
          <div className="shrink-0 md:text-right">
            {singles > bundle && <p className="text-sm text-white/60"><s>₹{singles}</s> <span className="ml-1 font-bold text-[#8ee28a]">save ₹{save}</span></p>}
            <p className="text-5xl font-black leading-none text-gold-gradient">₹{bundle}</p>
            <BuyButton productId={BUNDLE_ID} label="Get all 3 guides" price={bundle} className="btn-gold btn-shine mt-3 w-full !py-3 md:w-56" />
          </div>
        </div>
      </div>
      <p className="mt-4 text-center text-xs text-[#6b7589]">Included free with the 30-day plan. Access lasts 90 days. Secure payment by Razorpay.</p>
    </div>
  );
}
