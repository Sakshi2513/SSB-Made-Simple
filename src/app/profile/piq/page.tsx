import type { Metadata } from "next";
import { Suspense } from "react";
import PageHero from "@/components/PageHero";
import ProfileNav from "@/components/piq/ProfileNav";
import PiqForm from "@/components/piq/PiqForm";

export const metadata: Metadata = { title: "Fill your PIQ", robots: { index: false, follow: false } };

export default function PiqPage() {
  return (
    <>
      <div className="print:hidden"><PageHero title="Fill your PIQ" subtitle="Personal Information Questionnaire" /></div>
      <ProfileNav />
      <section className="bg-slate-50 print:bg-white">
        <div className="container-x py-10">
          <Suspense fallback={<p className="py-16 text-center text-[#6b7589]">Loading...</p>}>
            <PiqForm />
          </Suspense>
        </div>
      </section>
    </>
  );
}
