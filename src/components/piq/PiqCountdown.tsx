"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { daysLeft, loadAttempts, upcomingAttempts, type Attempt } from "@/lib/piqStore";

export default function PiqCountdown({ uid }: { uid: string }) {
  const [upcoming, setUpcoming] = useState<Attempt[]>([]);
  useEffect(() => {
    loadAttempts(uid).then((a) => setUpcoming(upcomingAttempts(a))).catch(() => {});
  }, [uid]);
  return (
    <Link href="/profile" className="card flex flex-wrap items-center justify-between gap-3 border-gold md:col-span-2 lg:col-span-4">
      <span className="min-w-0 flex-1">
        {upcoming.length === 0 ? (
          <>
            <span className="block text-lg font-black">Fill your PIQ and add your SSB date</span>
            <span className="text-sm text-muted">Complete PIQ, countdowns and 30-day plan.</span>
          </>
        ) : (
          upcoming.map((a) => {
            const d = daysLeft(a.ssbDate);
            return (
              <span key={a.id} className="block">
                <span className="text-lg font-black">{d === 0 ? "Today" : `${d} day${d === 1 ? "" : "s"}`}</span>
                <span className="text-sm text-muted"> · {[a.entry || "SSB", a.board, a.ssbDate].filter(Boolean).join(" · ")}</span>
              </span>
            );
          })
        )}
      </span>
      <span className="btn-gold">Open my PIQ</span>
    </Link>
  );
}
