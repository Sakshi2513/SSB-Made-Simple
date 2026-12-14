import Link from "next/link";
import { ArrowRight, Check, Sparkles } from "lucide-react";

// Promo for AI interview questions built from the student's own PIQ.
export default function AiPromo({ wide = false, flat = false }: { wide?: boolean; flat?: boolean }) {
  return (
    <div className={flat ? "rounded-2xl border border-slate-200 bg-white p-6" : `relative overflow-hidden rounded-3xl border border-[#cfd9f5] bg-gradient-to-br from-[#eef3ff] via-white to-[#fff6dc] p-5 shadow-[0_18px_40px_-28px_rgba(12,37,86,0.5)] ${wide ? "sm:p-8" : ""}`}>
      {!flat && <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#3b6cff]/10 blur-2xl" />}
      <div className={wide ? "relative grid items-center gap-6 md:grid-cols-[1.4fr_1fr]" : "relative"}>
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-navy px-3 py-1 text-[0.68rem] font-extrabold uppercase tracking-wider text-gold">
            <Sparkles size={13} /> New · AI powered
          </span>
          <h3 className={`mt-3 font-black leading-tight text-navy ${wide ? "text-2xl sm:text-3xl" : "text-xl"}`}>Know your interview questions before the IO asks</h3>
          <p className="mt-2 text-sm text-[#4d5b76]">Fill your PIQ and our AI reads it like an Interviewing Officer: 60+ questions with the follow-ups an IO really asks: rapid-fire CIQs, SWOT, friends, hometown, general awareness and your past SSBs.</p>
          <ul className="mt-3 grid gap-1.5 text-[0.82rem] font-semibold text-navy sm:grid-cols-2">
            {["Built from your own PIQ", "IO follow-ups and OLQs", "Your SWOT and weak spots", "Download as PDF"].map((x) => (
              <li key={x} className="flex items-center gap-2"><Check size={14} strokeWidth={3.2} className="shrink-0 text-[#2f6b3a]" />{x}</li>
            ))}
          </ul>
        </div>
        <div className={wide ? "" : "mt-4"}>
          <Link href="/profile/questions" className="btn-gold btn-shine flex w-full items-center justify-center gap-2 !py-2.5 !text-sm">
            Try 12 questions free <ArrowRight size={16} />
          </Link>
          <p className="mt-2 text-center text-[0.7rem] text-[#4d5b76]">Full set ₹99 · Included in the 30-Day Plan</p>
        </div>
      </div>
    </div>
  );
}
