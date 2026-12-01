import type { Metadata } from "next";
import { Suspense } from "react";
import PageHero from "@/components/PageHero";
import PiqPrint from "@/components/piq/PiqPrint";

export const metadata: Metadata = { title: "Print PIQ", robots: { index: false, follow: false } };

export default function PiqPrintPage() {
  return (
    <>
      <div className="print:hidden"><PageHero title="Print PIQ" subtitle="A practice copy of your filled form." /></div>
      <section className="bg-[#f3f6fc] print:bg-white">
        <div className="container-x py-10 print:p-0">
          <Suspense fallback={<p className="py-16 text-center text-[#6b7589]">Loading...</p>}>
            <PiqPrint />
          </Suspense>
        </div>
      </section>
    </>
  );
}
