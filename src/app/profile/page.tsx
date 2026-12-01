import type { Metadata } from "next";
import { Suspense } from "react";
import PageHero from "@/components/PageHero";
import PiqHome from "@/components/piq/PiqHome";

export const metadata: Metadata = { title: "My SSB Profile", robots: { index: false, follow: false } };

export default function ProfilePage() {
  return (
    <>
      <div className="print:hidden"><PageHero title="My SSB Profile" subtitle="Your PIQ, SSB dates and 30-day plan." /></div>
      <section className="bg-[#f3f6fc] print:bg-white">
        <div className="container-x py-10">
          <Suspense fallback={<p className="py-16 text-center text-[#6b7589]">Loading...</p>}>
            <PiqHome />
          </Suspense>
        </div>
      </section>
    </>
  );
}
