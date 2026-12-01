import type { Metadata } from "next";
import { Suspense } from "react";
import PageHero from "@/components/PageHero";
import PiqForm from "@/components/piq/PiqForm";

export const metadata: Metadata = { title: "Fill your PIQ", robots: { index: false, follow: false } };

export default function PiqPage() {
  return (
    <>
      <div className="print:hidden"><PageHero title="Fill your PIQ" subtitle="Personal Information Questionnaire" /></div>
      <section className="bg-[#f3f6fc] print:bg-white">
        <div className="container-x py-10">
          <Suspense fallback={<p className="py-16 text-center text-[#6b7589]">Loading...</p>}>
            <PiqForm />
          </Suspense>
        </div>
      </section>
    </>
  );
}
