import type { Metadata } from "next";
import { Suspense } from "react";
import PageHero from "@/components/PageHero";
import ProfileNav from "@/components/piq/ProfileNav";
import PiqHome from "@/components/piq/PiqHome";

export const metadata: Metadata = { title: "My Profile", robots: { index: false, follow: false } };

export default function ProfilePage() {
  return (
    <>
      <div className="print:hidden"><PageHero image="page-dashboard|command-task" title="My Profile" subtitle="Your SSB dates, PIQ, plan and library in one place." /></div>
      <ProfileNav />
      <section className="bg-slate-50 print:bg-white">
        <div className="container-x py-10">
          <Suspense fallback={<p className="py-16 text-center text-[#6b7589]">Loading...</p>}>
            <PiqHome />
          </Suspense>
        </div>
      </section>
    </>
  );
}
