"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CalendarDays, MessagesSquare, RadioTower, BarChart3, History, KeyRound, Quote, Sparkles, TicketPercent, Bell, BookOpen, ChevronRight, ClipboardCheck, CreditCard, Crown, HeartPulse, Menu, Package, Flag, Download, ExternalLink, FileText, HelpCircle, LayoutDashboard, Search, Settings, ShieldCheck, Users, X } from "lucide-react";
import { useCollection } from "./ui";
import { useAuth } from "@/context/AuthContext";
import Overview from "./Overview";
import ArticleAdmin from "./ArticleAdmin";
import NoticesAdmin from "./NoticesAdmin";
import DownloadsAdmin from "./DownloadsAdmin";
import QuestionsAdmin from "./QuestionsAdmin";
import UsersAdmin from "./UsersAdmin";
import ResultsAdmin from "./ResultsAdmin";
import SettingsAdmin from "./SettingsAdmin";
import ProductsAdmin from "./ProductsAdmin";
import PremiumAdmin from "./PremiumAdmin";
import PaymentsAdmin from "./PaymentsAdmin";
import ReportsAdmin from "./ReportsAdmin";
import DailyAdmin from "./DailyAdmin";
import GdAdmin from "./GdAdmin";
import SherpaAdmin from "./SherpaAdmin";
import BoardsAdmin from "./BoardsAdmin";
import HealthAdmin from "./HealthAdmin";
import PiqAdmin from "./PiqAdmin";
import { AccessManager, ActivityLog, AiMonitor, Coupons, Revenue, TestimonialsAdmin } from "./Extras";

// Grouped by what the admin is doing: students first, then money, then content.
const groups = [
  { name: "Home", items: [{ id: "overview", label: "Dashboard", Icon: LayoutDashboard, hint: "Stats and latest activity" }] },
  {
    name: "Students",
    items: [
      { id: "users", label: "Users", Icon: Users, hint: "Accounts, roles, access" },
      { id: "piq", label: "Student PIQs", Icon: FileText, hint: "PIQs, entries, AI questions" },
      { id: "results", label: "Test results", Icon: ClipboardCheck, hint: "Practice test attempts" },
      { id: "ai", label: "AI questions", Icon: Sparkles, hint: "Who generated, tries left" },
      { id: "access", label: "Grant access", Icon: KeyRound, hint: "Give or remove a product" },
    ],
  },
  {
    name: "Sales",
    items: [
      { id: "payments", label: "Payments", Icon: CreditCard, hint: "Orders and receipts" },
      { id: "products", label: "Products & prices", Icon: Package, hint: "Plans, packs, prices" },
      { id: "revenue", label: "Revenue", Icon: BarChart3, hint: "Monthly sales, CSV export" },
      { id: "coupons", label: "Coupons", Icon: TicketPercent, hint: "Discount codes" },
      { id: "premium", label: "Premium content", Icon: Crown, hint: "Paid files and access" },
    ],
  },
  {
    name: "Content",
    items: [
      { id: "daily", label: "Daily tasks", Icon: CalendarDays, hint: "What students do each day in the app" },
      { id: "gd", label: "GD topics", Icon: MessagesSquare, hint: "Current topic at each centre" },
      { id: "sherpa", label: "Sherpa knowledge", Icon: BookOpen, hint: "Guides Sherpa answers from" },
      { id: "boards", label: "Board updates", Icon: RadioTower, hint: "Recent boards, Army, Navy, IAF" },
      { id: "posts", label: "Blog posts", Icon: FileText, hint: "Write and publish posts" },
      { id: "materials", label: "Study guides", Icon: BookOpen, hint: "Free guides" },
      { id: "downloads", label: "Downloads", Icon: Download, hint: "Free PDFs and slides" },
      { id: "questions", label: "Test questions", Icon: HelpCircle, hint: "OIR and practice tests" },
      { id: "notices", label: "Notifications", Icon: Bell, hint: "Send notices to students" },
      { id: "testimonials", label: "Testimonials", Icon: Quote, hint: "Student reviews on the site" },
    ],
  },
  {
    name: "Quality",
    items: [
      { id: "reports", label: "Error reports", Icon: Flag, hint: "Mistakes flagged by students" },
      { id: "health", label: "Content health", Icon: HeartPulse, hint: "Broken links and gaps" },
    ],
  },
  { name: "Site", items: [{ id: "settings", label: "Settings", Icon: Settings, hint: "Banner, contacts, site options" }, { id: "log", label: "Activity log", Icon: History, hint: "Who changed what" }] },
];
const all = groups.flatMap((g) => g.items);

export default function AdminApp() {
  const { user, role, loading, configured } = useAuth();
  const [tab, setTab] = useState("overview");
  const [menu, setMenu] = useState(false);
  const [find, setFind] = useState<string | null>(null);
  const findRef = useRef<HTMLInputElement>(null);
  const reports = useCollection(role === "admin" ? "reports" : "__none");
  const openReports = (reports.rows ?? []).filter((r) => r.status !== "done").length;
  const badge: Record<string, number> = { reports: openReports };
  const matches = useMemo(() => (find === null ? [] : all.filter((i) => `${i.label} ${i.hint}`.toLowerCase().includes(find.toLowerCase()))), [find]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setFind(""); }
      if (e.key === "Escape") { setFind(null); setMenu(false); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => { if (find !== null) findRef.current?.focus(); }, [find]);

  useEffect(() => {
    const sync = () => {
      const h = window.location.hash.slice(1);
      if (all.some((i) => i.id === h)) setTab(h);
    };
    queueMicrotask(sync);
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const go = (id: string) => {
    setTab(id);
    setMenu(false);
    setFind(null);
    history.replaceState(null, "", `#${id}`);
    window.scrollTo({ top: 0 });
  };

  const box = "mx-auto max-w-xl rounded-3xl border border-[#dfe6f2] bg-white p-8 text-center shadow-[0_18px_40px_-28px_rgba(12,37,86,0.5)]";

  if (!configured) return <div className={box}>Firebase is not configured for this site.</div>;
  if (loading) return <p className="py-20 text-center text-[#6b7589]">Loading...</p>;
  if (!user)
    return (
      <div className={box}>
        <h2 className="text-xl font-black text-[#0c2556]">Admin login required</h2>
        <p className="mt-2 text-[#4d5b76]">Log in with your admin account to continue.</p>
        <Link href="/login" className="btn-gold btn-shine mt-5">Go to login</Link>
      </div>
    );
  if (role !== "admin")
    return (
      <div className={box}>
        <ShieldCheck className="mx-auto text-[#1c4cb0]" size={34} />
        <h2 className="mt-3 text-xl font-black text-[#0c2556]">This account is not an admin</h2>
        <p className="mt-2 text-sm text-[#4d5b76]">
          In Firebase Console, open Firestore, then the <code>users</code> collection, then the document with the ID below, and set the field <code>role</code> to <code>admin</code>. Then log out and back in.
        </p>
        <p className="mt-3 break-all rounded-lg bg-[#f3f6fc] p-2 font-mono text-xs text-[#0c2556]">{user.uid}</p>
      </div>
    );

  const current = all.find((i) => i.id === tab) ?? all[0];
  const group = groups.find((g) => g.items.some((i) => i.id === current.id))!;

  const nav = (
    <nav aria-label="Admin sections" className="space-y-4">
      {groups.map((g) => (
        <div key={g.name}>
          <p className="px-3 pb-1.5 text-[0.65rem] font-black uppercase tracking-[0.18em] text-slate-400">{g.name}</p>
          {g.items.map(({ id, label, Icon }) => (
            <button key={id} onClick={() => go(id)} aria-current={tab === id} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition ${tab === id ? "bg-[#0c2556] text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}>
              <Icon size={16} className={tab === id ? "text-gold" : "text-slate-400"} /> <span className="flex-1 text-left">{label}</span>
              {badge[id] ? <span className="rounded-full bg-red-500 px-1.5 text-[0.65rem] font-black text-white">{badge[id]}</span> : null}
            </button>
          ))}
        </div>
      ))}
    </nav>
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Top bar */}
      <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3">
        <button onClick={() => setMenu(true)} aria-label="Open menu" className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 lg:hidden"><Menu size={18} /></button>
        <div className="flex min-w-0 items-center gap-1.5 text-sm">
          <span className="hidden font-bold text-slate-400 sm:inline">Admin</span>
          <ChevronRight size={14} className="hidden text-slate-300 sm:inline" />
          <span className="hidden font-semibold text-slate-400 sm:inline">{group.name}</span>
          <ChevronRight size={14} className="hidden text-slate-300 sm:inline" />
          <span className="truncate font-black text-[#0c2556]">{current.label}</span>
        </div>
        <button onClick={() => setFind("")} className="ml-auto flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-500 hover:border-slate-300 sm:w-64">
          <Search size={15} /> <span className="hidden flex-1 text-left sm:inline">Jump to...</span>
          <kbd className="hidden rounded border border-slate-200 bg-white px-1.5 text-[0.65rem] font-bold text-slate-400 sm:inline">Ctrl K</kbd>
        </button>
        <Link href="/" target="_blank" className="hidden items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-bold text-[#1c4cb0] hover:bg-blue-50 md:flex"><ExternalLink size={14} /> Live site</Link>
      </div>

      <div className="grid lg:grid-cols-[15rem_1fr]">
        <aside className="hidden border-r border-slate-200 bg-slate-50/60 p-3 lg:block">
          <div className="sticky top-24">{nav}</div>
        </aside>

        <main className="min-w-0 bg-[#f6f8fc] p-4 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-[#1c4cb0] ring-1 ring-slate-200"><current.Icon size={20} /></span>
            <div>
              <h2 className="text-xl font-black text-[#0c2556]">{current.label}</h2>
              <p className="text-xs text-slate-500">{current.hint}</p>
            </div>
          </div>
        {tab === "overview" && <Overview go={go} />}
        {tab === "daily" && <DailyAdmin />}
        {tab === "gd" && <GdAdmin />}
        {tab === "sherpa" && <SherpaAdmin />}
        {tab === "boards" && <BoardsAdmin />}
        {tab === "posts" && <ArticleAdmin kind="posts" />}
        {tab === "materials" && <ArticleAdmin kind="materials" />}
        {tab === "downloads" && <DownloadsAdmin />}
        {tab === "questions" && <QuestionsAdmin />}
        {tab === "notices" && <NoticesAdmin />}
        {tab === "users" && <UsersAdmin />}
        {tab === "results" && <ResultsAdmin />}
        {tab === "piq" && <PiqAdmin />}
        {tab === "health" && <HealthAdmin go={go} />}
        {tab === "reports" && <ReportsAdmin />}
        {tab === "products" && <ProductsAdmin />}
        {tab === "premium" && <PremiumAdmin />}
        {tab === "payments" && <PaymentsAdmin />}
        {tab === "settings" && <SettingsAdmin />}
        {tab === "ai" && <AiMonitor />}
        {tab === "access" && <AccessManager />}
        {tab === "revenue" && <Revenue />}
        {tab === "coupons" && <Coupons />}
        {tab === "testimonials" && <TestimonialsAdmin />}
        {tab === "log" && <ActivityLog />}
        </main>
      </div>

      {/* Mobile menu */}
      {menu && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button aria-label="Close menu" onClick={() => setMenu(false)} className="absolute inset-0 bg-slate-900/40" />
          <div className="absolute inset-y-0 left-0 w-72 overflow-y-auto bg-white p-4 shadow-2xl">
            <div className="mb-4 flex items-center justify-between"><p className="font-black text-[#0c2556]">Admin</p><button onClick={() => setMenu(false)} aria-label="Close"><X size={20} /></button></div>
            {nav}
          </div>
        </div>
      )}

      {/* Jump to (Ctrl K) */}
      {find !== null && (
        <div className="fixed inset-0 z-50 grid place-items-start justify-center bg-slate-900/40 p-4 pt-[12vh]" onClick={() => setFind(null)}>
          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 border-b border-slate-200 px-4"><Search size={16} className="text-slate-400" />
              <input ref={findRef} value={find} onChange={(e) => setFind(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && matches[0]) go(matches[0].id); }} placeholder="Jump to a section..." className="w-full py-3.5 text-sm outline-none" />
            </div>
            <ul className="max-h-80 overflow-y-auto p-2">
              {matches.map(({ id, label, hint, Icon }) => (
                <li key={id}><button onClick={() => go(id)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-slate-100">
                  <Icon size={16} className="text-[#1c4cb0]" /><span className="flex-1"><span className="block text-sm font-bold text-slate-900">{label}</span><span className="text-xs text-slate-500">{hint}</span></span>
                  {badge[id] ? <span className="rounded-full bg-red-500 px-1.5 text-[0.65rem] font-black text-white">{badge[id]}</span> : null}
                </button></li>
              ))}
              {matches.length === 0 && <li className="px-3 py-6 text-center text-sm text-slate-500">No section found.</li>}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
