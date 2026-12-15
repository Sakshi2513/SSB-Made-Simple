import { ArrowRight, BookOpen, Check, Download, Star } from "lucide-react";
import Reveal from "@/components/Reveal";
import BuyButton from "@/components/BuyButton";
import AiPromo from "@/components/AiPromo";
import { PreviewButton } from "@/components/home/BookPreview";
import { planMrp } from "@/config/site";
import { books, BUNDLE_ID, UPDATED } from "@/content/books";
import { packFor, packTopics, PLAN_ID, topicLabels, topTopic } from "@/content/materialAccess";
import { getProducts, getTestimonials } from "@/lib/content";
import { getDriveTree } from "@/lib/drive";

const tone: Record<string, string> = { OIR: "#3b9cff", PPDT: "#8a63d2", TAT: "#ff8f1f", WAT: "#2f6b3a", SRT: "#d9534f", SDT: "#0f8f8f", GTO: "#4a7a2e", Interview: "#0c2556", GS: "#b8860b" };
const sampleTopic = (t: string) => (t === "GS" ? "General" : t);
const card = "rounded-2xl border border-slate-200 bg-white";
function Head({ id, eyebrow, title, sub }: { id: string; eyebrow: string; title: string; sub: string }) {
  return (
    <Reveal className="mb-8">
      <p className="inline-flex items-center gap-2 rounded-full border border-[#c9d6ef] bg-white px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-[#1c4cb0]"><span className="h-1.5 w-1.5 rotate-45 bg-gold" aria-hidden="true" />{eyebrow}</p>
      <h2 id={id} className="mt-2 text-2xl font-black tracking-tight text-[#0c2556] md:text-3xl">{title}</h2>
      <span className="mt-3 block h-1 w-12 rounded-full bg-gold" aria-hidden="true" />
      <p className="mt-3 text-sm text-slate-500">{sub}</p>
    </Reveal>
  );
}
const navyBtn = "inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0c2556] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#143a82]";

// Plan, packs, service guides, the free zone (children), what is inside, then reviews.
// Only counts are shown: no Drive file names or links ever reach the page.
export default async function PaidMaterial({ children }: { children?: React.ReactNode }) {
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

  const bundle = products.find((x) => x.id === BUNDLE_ID)?.price ?? 149;
  const singles = books.reduce((s, b) => s + (products.find((x) => x.id === b.product)?.price ?? 59), 0);
  const reviews = (await getTestimonials()).slice(0, 3);

  return (
    <div className="space-y-20">
      <section id="plan" aria-labelledby="plan-h" className="scroll-mt-28">
        <Head id="plan-h" eyebrow="Pricing" title="Pick how you want to prepare" sub="One-time payment. No subscription. Secure checkout by Razorpay." />
        <div className="grid gap-4 lg:grid-cols-[5fr_7fr]">
          <Reveal className="relative isolate flex flex-col overflow-hidden rounded-3xl border-2 border-gold/60 bg-[#0c2556] p-7 text-white md:p-8">
            <span className="bg-grid absolute inset-0 -z-10 opacity-30" aria-hidden="true" />
            <span className="tristripe absolute inset-x-0 top-0" aria-hidden="true" />
            <Star size={150} fill="currentColor" className="absolute -bottom-10 -right-8 -z-10 text-white/[0.05]" aria-hidden="true" />
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-lg font-black">{plan.name}</h3>
              <span className="shrink-0 rounded-full bg-gold px-3 py-1 text-[0.65rem] font-black uppercase tracking-wider text-[#0c2556] motion-safe:animate-pulse">Best value</span>
            </div>
            <p className="mt-5 flex flex-wrap items-baseline gap-x-3">
              <span className="text-5xl font-black tracking-tight">₹{plan.price}</span>
              {off > 0 && <><s className="text-lg text-white/40">₹{planMrp.toLocaleString("en-IN")}</s><span className="text-sm font-bold text-gold">{off}% off</span></>}
            </p>
            <p className="mt-2 text-sm text-white/60">{total} files · {topics.length} topics · 90 days access</p>
            <BuyButton productId={plan.id} label="Get the full plan" price={plan.price} className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gold px-5 py-3 text-sm font-black text-[#0c2556] hover:brightness-95" />
            <ul className="mt-6 space-y-3 border-t border-white/10 pt-6">
              {["OIR, TAT, WAT, SRT, SDT sets", "PPDT tests", "GTO guides and lecturettes", "Interview questions", "AI questions from your PIQ", "All three service guides", "Day-by-day plan"].map((x) => (
                <li key={x} className="flex items-center gap-3 text-sm text-white/85"><Check size={16} strokeWidth={3} className="shrink-0 text-gold" />{x}</li>
              ))}
            </ul>
            {packTotal > plan.price && <p className="mt-auto pt-6 text-xs text-white/50">The four topic packs alone cost ₹{packTotal.toLocaleString("en-IN")}.</p>}
          </Reveal>

          <ul id="packs" className="grid scroll-mt-28 gap-4 sm:grid-cols-2">
            {packs.map((p, i) => {
              const t = packTopics[p.id] ?? [];
              return (
                <Reveal as="li" key={p.id} delay={i * 90} className={`${card} flex flex-col p-6 transition duration-300 hover:-translate-y-1.5 hover:border-[#1c4cb0]/40 hover:shadow-lg`}>
                  <span className="-mx-6 -mt-6 mb-5 h-1.5 rounded-t-2xl" style={{ background: p.accent }} aria-hidden="true" />
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-600"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: p.accent }} />{p.name}</h3>
                  <p className="mt-3 text-3xl font-black tracking-tight text-[#0c2556]">₹{p.price}<span className="ml-1.5 text-xs font-semibold text-slate-400">lifetime</span></p>
                  <p className="mt-1 text-xs text-slate-500">{filesIn(p.id)} files · {t.join(", ")}</p>
                  <ul className="mt-4 space-y-2">
                    {p.features.slice(0, 3).map((f) => <li key={f} className="flex items-start gap-2 text-[0.82rem] text-slate-600"><Check size={15} className="mt-0.5 shrink-0 text-[#1c4cb0]" /> {f}</li>)}
                  </ul>
                  <div className="mt-auto pt-5">
                    <BuyButton productId={p.id} label="Buy pack" price={p.price} className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#0c2556] px-4 py-2.5 text-sm font-bold text-[#0c2556] hover:bg-[#0c2556] hover:text-white" />
                    <a href={`/study-material?topic=${t[0]}#free`} className="mt-2 flex items-center justify-center gap-1.5 text-xs font-bold text-[#1c4cb0] hover:underline"><Download size={13} /> Free sample</a>
                  </div>
                </Reveal>
              );
            })}
          </ul>
        </div>
      </section>

      <section id="guides" aria-labelledby="guides-h" className="scroll-mt-28">
        <Head id="guides-h" eyebrow="Service guides" title="Know the service you are joining" sub={`One guide each for Army, Navy and Air Force. ${UPDATED}.`} />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {books.map((b, i) => {
            const p = products.find((x) => x.id === b.product)?.price ?? 59;
            return (
              <Reveal as="li" key={b.slug} delay={i * 90} className={`group ${card} relative isolate flex flex-col items-center overflow-hidden p-6 text-center transition duration-300 hover:-translate-y-1.5 hover:border-[#1c4cb0]/40 hover:shadow-lg`}>
                <span className="absolute inset-x-0 top-0 -z-10 h-28" style={{ background: `${b.accent}1f` }} aria-hidden="true" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/books/${b.slug}/thumb.webp`} alt={`${b.title} cover`} width={108} height={150} loading="lazy" className="h-[150px] w-[108px] rounded-md object-cover ring-1 ring-black/10 transition duration-300 group-hover:-rotate-3 group-hover:scale-105" />
                <div className="mt-4 flex w-full flex-1 flex-col items-center">
                  <h3 className="text-sm font-black leading-tight text-[#0c2556]">{b.title}</h3>
                  <p className="mt-1 text-xs font-semibold text-slate-500">{b.pages} pages · 90 days</p>
                  <PreviewButton slug={b.slug} title={b.title} pages={b.pages} shown={8} accent={b.accent} productId={b.product} price={p} className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#1c4cb0] hover:underline"><BookOpen size={13} /> Read 8 pages free</PreviewButton>
                  <div className="mt-auto w-full pt-4">
                    <p className="mb-2 text-2xl font-black text-[#0c2556]">₹{p}</p>
                    <BuyButton productId={b.product} label="Buy" price={p} className={navyBtn} />
                  </div>
                </div>
              </Reveal>
            );
          })}
          <Reveal as="li" delay={270} className="group flex flex-col items-center rounded-2xl border-2 border-gold bg-[#fffbee] p-6 text-center transition duration-300 hover:-translate-y-1.5 hover:border-[#1c4cb0]/40 hover:shadow-lg">
            <div className="flex h-[150px] items-center transition duration-300 group-hover:scale-105" aria-hidden="true">
              {books.map((b, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={b.slug} src={`/books/${b.slug}/thumb.webp`} alt="" width={72} height={100} className="-mx-3 h-[108px] w-[78px] rounded-md object-cover ring-2 ring-white" style={{ transform: `rotate(${(i - 1) * 7}deg)` }} />
              ))}
            </div>
            <h3 className="mt-4 text-sm font-black text-[#0c2556]">All 3 guides</h3>
            <p className="mt-1 text-xs font-semibold text-slate-500">90 days{singles > bundle ? ` · save ₹${singles - bundle}` : ""}</p>
            <div className="mt-auto w-full pt-4">
              <p className="mb-2 text-2xl font-black text-[#0c2556]">{singles > bundle && <s className="mr-2 text-sm font-bold text-slate-400">₹{singles}</s>}₹{bundle}</p>
              <BuyButton productId={BUNDLE_ID} label="Get all 3" price={bundle} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gold px-4 py-2.5 text-sm font-black text-[#0c2556] hover:brightness-95" />
            </div>
          </Reveal>
        </ul>
      </section>

      <Reveal><AiPromo wide flat /></Reveal>

      {children}

      {topics.length > 0 && (
        <section id="inside" aria-labelledby="inside-h" className="scroll-mt-28">
          <Head id="inside-h" eyebrow="What is inside" title={`${total} files, ${topics.length} topics`} sub="Every topic has a free sample. Try it before you buy." />
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-3">
            {topics.map(([topic, count], i) => {
              const pack = products.find((p) => p.id === packFor(topic));
              return (
                <Reveal as="li" key={topic} delay={(i % 3) * 80} className={`${card} flex flex-col border-t-4 p-4 transition duration-300 hover:-translate-y-1.5 hover:border-[#1c4cb0]/40 hover:shadow-lg`}>
                  <p className="text-3xl font-black" style={{ color: tone[topic] ?? "#1c4cb0" }}>{count}</p>
                  <p className="text-sm font-extrabold leading-snug text-[#0c2556]">{topicLabels[topic] ?? topic}</p>
                  <p className="mt-1 text-xs font-semibold text-slate-500">{pack ? `In ${pack.name.replace(/ (Pack|Mega Pack)$/, "")} pack` : topic === "GS" ? "Buy from ₹59, or in the plan" : "Plan only"}</p>
                  <a href={`/study-material?topic=${sampleTopic(topic)}#free`} className="mt-auto flex items-center gap-1 pt-3 text-xs font-bold text-[#1c4cb0] hover:underline">Free sample <ArrowRight size={12} /></a>
                </Reveal>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="trust">
        <Head id="trust" eyebrow="Reviews" title="What students say" sub="From aspirants preparing with us." />
        <ul className="grid gap-4 md:grid-cols-3">
          {reviews.map((r, i) => (
            <Reveal as="li" key={r.name} delay={i * 110} className={`${card} flex flex-col p-6 transition duration-300 hover:-translate-y-1.5 hover:border-[#1c4cb0]/40 hover:shadow-lg`}>
              <p className="flex gap-0.5 text-[#e0a800]" aria-label="5 out of 5 stars">{[0, 1, 2, 3, 4].map((i) => <Star key={i} size={14} fill="currentColor" />)}</p>
              <p className="mt-2 line-clamp-5 flex-1 text-sm leading-relaxed text-slate-700">{r.text}</p>
              <p className="mt-3 text-sm font-extrabold text-[#0c2556]">{r.name}</p>
              <p className="text-xs text-slate-500">{r.role} · {r.place}</p>
            </Reveal>
          ))}
        </ul>
      </section>
    </div>
  );
}
