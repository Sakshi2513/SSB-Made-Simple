import type { Metadata } from "next";
import Link from "next/link";
import DownloadLibrary from "@/components/DownloadLibrary";
import PageHero from "@/components/PageHero";
import { getDownloads } from "@/lib/content";

export const metadata: Metadata = { title: "Downloads", description: "Free SSB preparation PDFs and resources." };

export default async function DownloadsPage() {
  const downloads = await getDownloads();
  return (
    <>
      <PageHero image="page-downloads|oir" title="Downloads" subtitle="Free files to study offline." />
      <section className="bg-[#f3f6fc]">
        <div className="container-x py-10">
          <DownloadLibrary items={downloads} />
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-br from-[#0c2556] to-[#12306b] p-6 text-white">
            <p className="text-lg font-black">Want the full sets? See the premium study material.</p>
            <Link href="/study-material" className="btn-gold">Premium material</Link>
          </div>
        </div>
      </section>
    </>
  );
}
