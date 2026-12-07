import Link from "next/link";
import { ArrowRight, BookOpen, Check, Download, Quote, Sparkles, Star } from "lucide-react";
import BuyButton from "@/components/BuyButton";
import AiPromo from "@/components/AiPromo";
import { PreviewButton } from "@/components/home/BookPreview";
import { planMrp } from "@/config/site";
import { books, BUNDLE_ID, UPDATED } from "@/content/books";
import { packFor, packTopics, PLAN_ID, topicLabels, topTopic } from "@/content/materialAccess";
import { testimonials } from "@/content/home";
import { getProducts } from "@/lib/content";
import { getDriveTree } from "@/lib/drive";

const tone: Record<string, string> = { OIR: "#3b9cff", PPDT: "#8a63d2", TAT: "#ff8f1f", WAT: "#2f6b3a", SRT: "#d9534f", SDT: "#0f8f8f", GTO: "#4a7a2e", Interview: "#0c2556", GS: "#b8860b" };
const sampleTopic = (t: string) => (t === "GS" ? "General" : t);
const card = "rounded-3xl border border-[#dfe6f2] bg-white shadow-[0_18px_40px_-28px_rgba(12,37,86,0.5)]";

// Plan and packs first, then what is inside each topic, then reviews.
// Only counts are shown: no Drive file names or links ever reach the page.
export default async function PaidMaterial() {
  const [tree, products] = await Promise.all([getDriveTree(), getProducts()]);
  const plan = products.find((p) => p.id === PLAN_ID);
  if (!plan) return null;

  const counts = new Map<string, number>();
  for (const f of tree.material) counts.set(topTopic(f.topic), (counts.get(topTopic(f.topic)) ?? 0) + 1);
  counts.delete("PIQ"); // already a free download
  const topics = [...counts].sort(([a], [b]) => a.localeCompare(b));
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  const packs = products.filter((p) => p.type === "pack" && p.active !== false).sort((a, b) => a.order - b.order);
  const packTotal = packs.reduce((s, p) => s + p.price, 0);
  const off = plan.price < planMrp ? Math.round((1 - plan.price / planMrp) * 100) : 0;
  const filesIn = (id: string) => (packTopics[id] ?? []).reduce((s, t) => s + (counts.get(t) ?? 0), 0);

  const guidesBlock = (
    <div id="guides" className="mt-10 scroll-mt-28">
        {/* Service guides, sold separately from the topic packs */}
        <div className="overflow-hidden rounded-3xl border border-[#f0e2b4] bg-gradient-to-br from-[#fff6d8] via-[#fffbee] to-white p-5 ">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#9a6b00]">Service guides</p>
              <h3 className="mt-1 text-lg font-black text-[#0c2556]">Army, Navy and Air Force, one guide each</h3>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#3d6b24]/25 bg-[#e4f1dc] px-3.5 py-1.5 text-xs font-extrabold text-[#3d6b24]"><Check size={14} strokeWidth={3} /> {UPDATED}</span>
          </div>

          <ul className="mt-4 space-y-3">
            {books.map((b) => {
              const p = products.find((x) => x.id === b.product)?.price ?? 59;
              return (
                <li key={b.slug} className="relative flex items-center gap-4 overflow-hidden rounded-2xl border border-[#e7dcc0] bg-white py-3 pl-5 pr-3 shadow-[0_14px_28px_-24px_rgba(12,37,86,0.6)]">
                  <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: b.accent }} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/books/${b.slug}/thumb.webp`} alt={`${b.title} cover`} width={54} height={76} loading="lazy" className="h-[76px] w-[54px] shrink-0 rounded-[5px] object-cover shadow-md ring-1 ring-black/10" />
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-black leading-tight text-[#0c2556]">{b.title}</h4>
                    <p className="mt-1 text-xs font-semibold text-[#6b7589]">{b.pages} pages · 90 days</p>
                    <PreviewButton slug={b.slug} title={b.title} pages={b.pages} shown={8} accent={b.accent} productId={b.product} price={p} className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-bold text-[#1c4cb0] hover:underline"><BookOpen size={13} /> Read 8 pages free</PreviewButton>
                  </div>
                  <div className="flex shrink-0 flex-col items-center gap-1.5">
                    <p className="text-xl font-black leading-none text-[#0c2556]">₹{p}</p>
                    <BuyButton productId={b.product} label="Buy" price={p} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0c2556] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#143a82]" />
                  </div>
                </li>
              );
            })}
          </ul>

          {(() => {
            const bundle = products.find((x) => x.id === BUNDLE_ID)?.price ?? 149;
            const singles = books.reduce((s, b) => s + (products.find((x) => x.id === b.product)?.price ?? 59), 0);
            return (
              <div className="relative mt-4 flex flex-col gap-4 overflow-hidden rounded-2xl bg-gradient-to-r from-[#0c2556] via-[#12306b] to-[#0c2556] p-5 text-white md:p-5">
                <div className="absolute -right-8 -top-12 h-40 w-40 rounded-full bg-gold/30 blur-3xl" aria-hidden="true" />
                <div className="relative flex flex-wrap items-center gap-x-4 gap-y-2">
                  <div className="relative hidden h-16 w-24 sm:block" aria-hidden="true">
                    {books.map((b, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={b.slug} src={`/books/${b.slug}/thumb.webp`} alt="" width={44} height={62} className="absolute top-0 h-16 w-11 rounded-[4px] object-cover shadow-lg ring-1 ring-white/40" style={{ left: i * 22, transform: `rotate(${(i - 1) * 6}deg)` }} />
                    ))}
                  </div>
                  <div>
                    <p className="text-[0.7rem] font-black uppercase tracking-[0.16em] text-gold">Best value · all three</p>
                    <h4 className="text-lg font-black leading-tight">All 3 service guides</h4>
                    <p className="text-xs font-semibold text-white/70">142 pages · 90 days access{singles > bundle ? ` · you save ₹${singles - bundle}` : ""}</p>
                  </div>
                </div>
                <div className="relative flex flex-wrap items-center gap-x-4 gap-y-2">
                  {singles > bundle && <s className="text-lg font-bold text-white/50 decoration-red-400 decoration-2">₹{singles}</s>}
                  <span className="text-4xl font-black leading-none text-gold-gradient">₹{bundle}</span>
                  <BuyButton productId={BUNDLE_ID} label="Get all 3" price={bundle} className="btn-gold btn-shine ml-auto whitespace-nowrap !px-5 !py-2.5 !text-sm" />
                </div>
              </div>
            );
          })()}
        </div>
    </div>
  );

  return (
    <div className="space-y-10">
      {/* 1. Plan and packs */}
      <section aria-labelledby="choose">
        <div className="overflow-hidden rounded-3xl border border-[#c9d6ef] bg-white shadow-[0_18px_40px_-28px_rgba(12,37,86,0.5)]">
        <div className="flex min-h-[8.5rem] items-center justify-between gap-3 bg-gradient-to-r from-[#0c2556] to-[#1c4cb0] p-5 text-white">
          <div className="min-w-0">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-gold">Premium study material</p>
            <h2 id="choose" className="mt-1 text-2xl font-black leading-tight">Choose how to unlock</h2>
            <Link href="/profile/library" className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline">Already bought? Open your library</Link>
          </div>
          <BookOpen size={44} className="shrink-0 text-gold" aria-hidden="true" />
        </div>
        <div className="bg-[#f8faff] p-4">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0c2556] via-[#12306b] to-[#0a1d45] p-5 text-white shadow-[0_24px_44px_-28px_rgba(12,37,86,0.85)]">
          <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-gold/25 blur-3xl" aria-hidden="true" />
          <div className="relative flex flex-wrap items-start justify-between gap-x-5 gap-y-3">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1.5 rounded-full bg-gold px-2.5 py-0.5 text-[0.65rem] font-black uppercase tracking-[0.14em] text-[#0c2556]"><Sparkles size={11} /> Best value</p>
              <h3 className="mt-2 text-xl font-black uppercase leading-tight">{plan.name}</h3>
              <p className="mt-1 text-xs font-semibold text-white/70">{total} files · {topics.length} topics · 90 days access</p>
            </div>
            <div className="text-right">
              {off > 0 && (
                <p className="flex items-center justify-end gap-2">
                  <s className="text-sm font-bold text-white/55 decoration-red-400 decoration-2"><span className="sr-only">Original price </span>₹{planMrp.toLocaleString("en-IN")}</s>
                  <span className="rounded-full bg-gradient-to-r from-[#ff5a4d] to-[#ff8a3d] px-2 py-0.5 text-[0.65rem] font-black uppercase">{off}% off</span>
                </p>
              )}
              <p className="mt-1 text-4xl font-black leading-none text-gold">₹{plan.price}</p>
            </div>
          </div>
          <ul className="relative mt-4 grid gap-x-4 gap-y-1.5 border-t border-white/15 pt-4 sm:grid-cols-2">
            {["OIR, TAT, WAT, SRT, SDT sets", "GTO guides and lecturettes", "Interview questions", "All three service guides", "PPDT tests", "Day-by-day plan", "AI questions from your PIQ"].map((x) => (
              <li key={x} className="flex items-center gap-2 text-[0.82rem] font-semibold text-white/90"><Check size={14} strokeWidth={3.2} className="shrink-0 text-gold" />{x}</li>
            ))}
          </ul>
          <BuyButton productId={plan.id} label="Enroll now" price={plan.price} className="btn-gold btn-shine relative mt-4 w-full !py-2.5 !text-sm" />
          <p className="relative mt-2 text-center text-[0.68rem] text-white/60">{packTotal > plan.price ? `The four packs alone cost ₹${packTotal.toLocaleString("en-IN")} · ` : ""}Secure payment by Razorpay</p>
        </div>

        <div className="mt-6"><AiPromo /></div>

        <p className="mb-3 mt-6 text-xs font-extrabold uppercase tracking-wider text-[#4d5b76]">Or buy one topic pack</p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {packs.map((p) => {
            const t = packTopics[p.id] ?? [];
            return (
              <li key={p.id} className={`${card} relative flex flex-col overflow-hidden p-4 pt-5`}>
                <span className="absolute inset-x-0 top-0 h-1.5" style={{ background: p.accent }} />
                <h3 className="text-sm font-black leading-tight text-[#0c2556]">{p.name}</h3>
                <p className="mt-1.5 text-2xl font-black text-[#0c2556]">₹{p.price}<span className="ml-1 text-xs font-bold text-[#6b7589]">lifetime</span></p>
                <p className="mt-1 text-xs font-semibold text-[#4d5b76]">{filesIn(p.id)} files · {t.join(", ")}</p>
                <ul className="mt-2 space-y-1">
                  {p.features.slice(0, 3).map((f) => (
                    <li key={f} className="flex items-start gap-1.5 text-xs text-[#33415c]"><Check size={15} className="mt-0.5 shrink-0 text-[#3d6b24]" /> {f}</li>
                  ))}
                </ul>
                <div className="mt-auto pt-3">
                  <BuyButton productId={p.id} label="Buy pack" price={p.price} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0c2556] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#143a82]" />
                  <a href={`/study-material?topic=${t[0]}#free`} className="mt-2 flex items-center justify-center gap-1.5 text-xs font-bold text-[#1c4cb0] hover:underline"><Download size={13} /> Try a free sample first</a>
                </div>
              </li>
            );
          })}
        </ul>

        {guidesBlock}
        </div>
        </div>
      </section>

      {/* 2. What is inside */}
      {topics.length > 0 && (
        <section aria-labelledby="inside">
          <h2 id="inside" className="text-xl font-black text-[#0c2556]">What is inside</h2>
          <p className="mt-1 text-[#4d5b76]">{total} files across {topics.length} topics. Each one has a free sample to try.</p>
          <ul className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3">
            {topics.map(([topic, count]) => {
              const pack = products.find((p) => p.id === packFor(topic));
              return (
                <li key={topic} className={`${card} group relative overflow-hidden p-4`}>
                  <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: tone[topic] ?? "#1c4cb0" }} />
                  <p className="pl-1 text-3xl font-black text-[#0c2556]">{count}</p>
                  <p className="pl-1 text-sm font-extrabold leading-snug text-[#0c2556]">{topicLabels[topic] ?? topic}</p>
                  <p className="mt-1 pl-1 text-xs font-semibold text-[#6b7589]">{pack ? `In ${pack.name.replace(/ (Pack|Mega Pack)$/, "")} pack` : topic === "GS" ? "Buy from ₹59, or in the plan" : "Plan only"}</p>
                  {topic === "GS" && <p className="mt-1 pl-1 text-xs font-bold text-[#3d6b24]">Updated till Dec 2026</p>}
                  <a href={`/study-material?topic=${sampleTopic(topic)}#free`} className="mt-3 flex items-center gap-1 pl-1 text-xs font-bold text-[#1c4cb0] hover:underline">Free sample <ArrowRight size={12} /></a>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* 3. Reviews */}
      <section aria-labelledby="trust">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="trust" className="text-xl font-black text-[#0c2556]">What students say</h2>
          <p className="flex items-center gap-1 text-[#e0a800]" aria-label="5 out of 5 stars">{[0, 1, 2, 3, 4].map((i) => <Star key={i} size={17} fill="currentColor" />)}</p>
        </div>
        <ul className="mt-5 grid gap-4">
          {testimonials.slice(0, 3).map((t) => (
            <li key={t.name} className={`${card} flex flex-col p-5`}>
              <Quote size={22} className="text-gold" />
              <p className="mt-2 line-clamp-5 flex-1 text-sm leading-relaxed text-[#33415c]">{t.text}</p>
              <p className="mt-4 text-sm font-extrabold text-[#0c2556]">{t.name}</p>
              <p className="text-xs text-[#6b7589]">{t.role} · {t.place}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
