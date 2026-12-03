"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";
import { Download, LogOut, Settings } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { db } from "@/lib/firebase";
import { panel } from "./MissionCard";

type Profile = { name?: string; targetExam?: string };
const btn = "inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50";

export default function AccountBar() {
  const { user, role, signOut } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile>({});

  useEffect(() => {
    if (!user || !db) return;
    getDoc(doc(db, "users", user.uid)).then((s) => setProfile((s.data() as Profile) ?? {})).catch(() => {});
  }, [user]);

  if (!user) return null;
  const name = profile.name || user.displayName || "Aspirant";
  return (
    <div className={`${panel} flex flex-wrap items-center gap-4 p-4`}>
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#0c2556] text-lg font-black text-gold">{name.charAt(0).toUpperCase()}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-lg font-black text-slate-900">Welcome, {name}</p>
        <p className="truncate text-sm text-slate-500">{user.email} · Target exam: {profile.targetExam || "Not set"}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href="/study-material#free" className={btn}><Download size={15} /> Free material</Link>
        {role === "admin" && <Link href="/admin" className={btn}><Settings size={15} /> Admin</Link>}
        <button onClick={() => signOut().then(() => router.push("/"))} className={btn}><LogOut size={15} /> Log out</button>
      </div>
    </div>
  );
}
