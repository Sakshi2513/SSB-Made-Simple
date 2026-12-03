"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, LayoutDashboard, Library } from "lucide-react";

const tabs = [
  { href: "/profile", label: "Overview", icon: LayoutDashboard },
  { href: "/profile/piq", label: "My PIQ", icon: ClipboardList },
  { href: "/profile/library", label: "Library", icon: Library },
];

export default function ProfileNav() {
  const pathname = usePathname();
  const current = pathname === "/profile/print" ? "/profile/piq" : pathname;
  return (
    <nav aria-label="My profile" className="border-b border-slate-200 bg-white print:hidden">
      <ul className="container-x grid grid-cols-3 md:flex md:gap-2">
        {tabs.map((t) => {
          const on = current === t.href;
          return (
            <li key={t.href}>
              <Link href={t.href} aria-current={on ? "page" : undefined} className={`flex items-center justify-center gap-2 border-b-[3px] px-2 py-3.5 text-sm font-bold transition md:px-5 ${on ? "border-[#1c4cb0] text-[#1c4cb0]" : "border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900"}`}>
                <t.icon size={18} className="shrink-0" /> {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
