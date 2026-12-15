import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import DownloadLibrary from "@/components/DownloadLibrary";
import PaidMaterial from "@/components/PaidMaterial";
import PageHero from "@/components/PageHero";
import { getDownloads, getMaterials } from "@/lib/content";

export const metadata: Metadata = { title: "Study Material", description: "Plans, service guides, free downloads and notes for every SSB stage." };

// One column: paid options first, then the free zone.
export default async function StudyMaterialPage() {
  const [materials, downloads] = await Promise.all([getMaterials(), getDownloads()]);
  return (
    <>
      <PageHero image="page-study|wat" title="Study Material" subtitle="Simple guides and notes for every part of the SSB." />
      <section className="bg-dots relative bg-[#f3f6fc]">
        <div className="container-x py-12">
          <PaidMaterial>
            <section id="free" aria-labelledby="free-h" className="scroll-mt-28">
              <h2 id="free-h" className="text-2xl font-black tracking-tight text-[#0c2556] md:text-3xl">Start free</h2>
              <p className="mt-2 text-sm text-slate-500">{downloads.filter((d) => d.file).length} free files. Pick a topic and try before you buy.</p>
              <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5"><DownloadLibrary items={downloads} compact /></div>
              <h3 className="mt-6 text-sm font-black uppercase tracking-wider text-[#0c2556]">Free guides</h3>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {materials.map((m) => (
                  <li key={m.slug}>
                    <Link href={`/study-material/${m.slug}`} className="flex h-full items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 text-sm font-bold text-[#0c2556] hover:border-[#0c2556]">
                      <span className="flex-1">{m.title}</span><ArrowRight size={14} className="shrink-0" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </PaidMaterial>
        </div>
      </section>
    </>
  );
}
