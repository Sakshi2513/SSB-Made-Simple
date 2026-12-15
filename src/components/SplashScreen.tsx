"use client";

import { useEffect, useState } from "react";

const HOLD = 4300, OUT = 900;

// Splash: a clipart badge fades in, three service lines draw beneath it, a gold star pops, then it fades to the site.
export default function SplashScreen() {
  const [phase, setPhase] = useState<"off" | "in" | "out">("off");

  useEffect(() => {
    if (sessionStorage.getItem("splash") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t0 = window.setTimeout(() => { sessionStorage.setItem("splash", "1"); setPhase("in"); }, 0);
    const t1 = window.setTimeout(() => setPhase("out"), HOLD);
    const t2 = window.setTimeout(() => setPhase("off"), HOLD + OUT);
    return () => { clearTimeout(t0); clearTimeout(t1); clearTimeout(t2); };
  }, []);

  if (phase === "off") return null;
  const skip = () => setPhase("out");
  return (
    <div
      onClick={skip}
      role="presentation"
      className="fixed inset-0 z-[100] flex cursor-pointer items-center justify-center bg-white"
      style={{ opacity: phase === "out" ? 0 : 1, transition: `opacity ${OUT}ms ease`, pointerEvents: phase === "out" ? "none" : "auto" }}
    >
      <div className="relative w-[min(56vw,250px)]">
        <span className="sp-glow pointer-events-none absolute left-1/2 top-[44%] -z-10 h-[125%] w-[125%] rounded-full" aria-hidden="true" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/splash-badge.webp" alt="SSB Made Simple" className="sp-badge block h-auto w-full mix-blend-multiply" />
        <span className="sp-starglow pointer-events-none absolute left-[-2%] top-[-2%] h-[26%] w-[26%] rounded-full" aria-hidden="true" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/splash-star.webp" alt="" aria-hidden="true" className="sp-star absolute left-[1%] top-[2%] h-auto w-[17%] mix-blend-multiply" />
        <svg viewBox="0 0 300 40" aria-hidden="true" className="mx-auto mt-2 block h-auto w-[72%] drop-shadow-[0_0_6px_rgba(59,156,255,0.5)]">
          <line x1="6" y1="8" x2="294" y2="8" stroke="#4a7a2e" strokeWidth="7" strokeLinecap="round" pathLength="1" className="sp-line" style={{ animationDelay: "1.0s" }} />
          <line x1="6" y1="22" x2="294" y2="22" stroke="#1c4cb0" strokeWidth="7" strokeLinecap="round" pathLength="1" className="sp-line" style={{ animationDelay: "1.35s" }} />
          <line x1="6" y1="36" x2="294" y2="36" stroke="#3b9cff" strokeWidth="7" strokeLinecap="round" pathLength="1" className="sp-line" style={{ animationDelay: "1.7s" }} />
        </svg>
      </div>
      <button onClick={skip} className="absolute bottom-6 right-6 rounded-full border border-slate-300 px-4 py-1.5 text-xs font-bold text-slate-500 hover:bg-slate-50">Skip</button>
      <style>{`
        .sp-badge{animation:sp-pop 1s cubic-bezier(.2,.8,.2,1) both}
        .sp-starglow{background:radial-gradient(circle,rgba(255,210,31,.75) 0%,rgba(255,210,31,0) 70%);filter:blur(6px);opacity:0;animation:sp-fade .7s ease 2.3s forwards}
        @keyframes sp-fade{to{opacity:1}}
        .sp-glow{background:radial-gradient(circle,rgba(255,210,31,.38) 0%,rgba(59,156,255,.30) 38%,rgba(59,156,255,0) 70%);filter:blur(18px);animation:sp-glow 2.4s ease-in-out infinite alternate}
        @keyframes sp-glow{from{opacity:.55;transform:translate(-50%,-50%) scale(.92)}to{opacity:1;transform:translate(-50%,-50%) scale(1.08)}}
        .sp-line{stroke-dasharray:1;stroke-dashoffset:1;animation:sp-draw .6s ease-out forwards}
        .sp-star{opacity:0;animation:sp-star .7s cubic-bezier(.3,1.6,.5,1) 2.3s forwards}
        @keyframes sp-pop{from{opacity:0;transform:scale(.9)}to{opacity:1;transform:scale(1)}}
        @keyframes sp-draw{to{stroke-dashoffset:0}}
        @keyframes sp-star{0%{opacity:0;transform:scale(0) rotate(-90deg)}100%{opacity:1;transform:scale(1) rotate(0)}}
      `}</style>
    </div>
  );
}
