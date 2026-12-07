import type { Metadata } from "next";
import { Suspense } from "react";
import PageHero from "@/components/PageHero";
import ProfileNav from "@/components/piq/ProfileNav";
import PiqPrint from "@/components/piq/PiqPrint";

export const metadata: Metadata = { title: "My PIQ copy", robots: { index: false, follow: false } };

export default function PiqPrintPage() {
  return (
    <>
      <div className="print:hidden"><PageHero title="Your PIQ" subtitle="View, edit, print or download your filled form." /></div>
      <ProfileNav />
      <section className="bg-slate-50 print:bg-white">
        <div className="container-x py-10 print:p-0">
          <Suspense fallback={<p className="py-16 text-center text-[#6b7589]">Loading...</p>}>
            <PiqPrint />
          </Suspense>
        </div>
      </section>
    </>
  );
}
