"use client";

import Link from "next/link";
import { piqProgress } from "@/content/piq";
import { ghostBtn, Panel, Status, useCollection } from "./ui";

// Students who agreed to share their PIQ with the mentor.
export default function PiqAdmin() {
  const { rows, error } = useCollection("piq");
  const list = (rows ?? []).filter((r) => r.consent === true);
  return (
    <Panel title={`Student PIQs (${list.length})`}>
      {error && <Status msg={`Could not load: ${error}`} />}
      <ul className="divide-y divide-[#eef1f6]">
        {list.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <p className="font-extrabold text-[#0c2556]">{String(r.name || "Unnamed")}</p>
              <p className="text-xs text-[#6b7589]">{String(r.email ?? "")} · {piqProgress((r.data as Record<string, string>) ?? {})}% complete</p>
            </div>
            <span className="flex gap-2"><Link href={`/profile/print?uid=${r.id}`} target="_blank" className={ghostBtn}>View PIQ</Link><Link href={`/profile/questions?uid=${r.id}`} target="_blank" className={ghostBtn}>AI questions</Link></span>
          </li>
        ))}
      </ul>
      {list.length === 0 && !error && <p className="py-6 text-center text-sm text-[#6b7589]">No PIQs yet.</p>}
    </Panel>
  );
}
