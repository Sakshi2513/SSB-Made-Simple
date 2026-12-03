import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Gift } from "lucide-react";
import DownloadLibrary from "@/components/DownloadLibrary";
import PaidMaterial from "@/components/PaidMaterial";
import PageHero from "@/components/PageHero";
import StickySide from "@/components/StickySide";
import { getDownloads, getMaterials } from "@/lib/content";

export const metadata: Metadata = { title: "Study Material", description: "Plans, service guides, free downloads and notes for every SSB stage." };

const panel = "rounded-3xl border border-[#dfe6f2] bg-white p-4 shadow-[0_18px_40px_-28px_rgba(12,37,86,0.5)]";

// Premium packs are the main column; everything free sits in a side panel.
export default async function StudyMaterialPage() {
  const [materials, downloads] = await Promise.all([getMaterials(), getDownloads()]);
  return (
    <>
      <PageHero image="page-study|wat" title="Study Material" subtitle="Simple guides and notes for every part of the SSB." />
      <section className="bg-[#f3f6fc]">
        <div className="container-x py-8">
          <a href="#free" className="mb-6 flex items-center justify-center gap-2 rounded-xl bg-gold px-4 py-3 text-sm font-extrabold text-[#0c2556] lg:hidden"><Gift size={17} /> Jump to free material</a>
          <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
            <div className="min-w-0"><PaidMaterial /></div>
            <StickySide id="free" className="scroll-mt-28 space-y-4">
              <div className="overflow-hidden rounded-3xl border border-[#f0d577] bg-white shadow-[0_18px_40px_-28px_rgba(12,37,86,0.5)]">
                <div className="flex min-h-[8.5rem] items-center justify-between gap-3 bg-gradient-to-r from-[#ffe985] to-[#ffc800] p-5 text-[#0c2556]">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.18em]">Free zone</p>
                    <h2 className="mt-1 text-2xl font-black leading-tight">{downloads.filter((d) => d.file).length} free files</h2>
                    <p className="text-sm font-semibold">Pick a topic and try before you buy.</p>
                  </div>
                  <Gift size={44} className="shrink-0 opacity-80" aria-hidden="true" />
                </div>
                <div className="bg-[#fffdf5] p-4"><DownloadLibrary items={downloads} compact /></div>
              </div>
              <div className={panel}>
                <h2 className="text-sm font-black uppercase tracking-wider text-[#0c2556]">Free guides</h2>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {materials.map((m) => (
                    <li key={m.slug}>
                      <Link href={`/study-material/${m.slug}`} className="flex h-full items-center gap-2 rounded-xl bg-[#f3f6fc] p-3 text-sm font-bold text-[#0c2556] hover:bg-[#eef3fb]">
                        <span className="flex-1">{m.title}</span><ArrowRight size={14} className="shrink-0" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </StickySide>
          </div>
        </div>
      </section>
    </>
  );
}
