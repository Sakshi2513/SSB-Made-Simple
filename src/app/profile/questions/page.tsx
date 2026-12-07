import type { Metadata } from "next";
import { Suspense } from "react";
import PageHero from "@/components/PageHero";
import ProfileNav from "@/components/piq/ProfileNav";
import PiqQuestions from "@/components/piq/PiqQuestions";

export const metadata: Metadata = { title: "AI Interview Questions", robots: { index: false, follow: false } };

export default function QuestionsPage() {
  return (
    <>
      <PageHero title="Interview Questions" eyebrow="My Profile" subtitle="Likely interview questions and direction, built from your PIQ." />
      <ProfileNav />
      <section className="bg-slate-50">
        <div className="container-x py-8">
          <Suspense fallback={<p className="py-16 text-center text-slate-500">Loading...</p>}>
            <PiqQuestions />
          </Suspense>
        </div>
      </section>
    </>
  );
}
