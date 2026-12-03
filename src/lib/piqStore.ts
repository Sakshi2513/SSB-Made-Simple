"use client";

import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

export type PiqData = Record<string, string>;
export type Attempt = { id: string; ssbDate: string; board: string; service: string; entry: string; course: string; goal: string; batch: string; chest: string; roll: string; result: string; notes: string; data: PiqData; done: number[] };
export type Master = { data: PiqData; consent: boolean };

// piq/{uid} holds the master form; piq/{uid}/attempts/{id} holds one copy per SSB entry.
const need = () => {
  if (!db) throw new Error("Firebase is not configured.");
  return db;
};

export async function loadMaster(uid: string): Promise<Master> {
  const s = await getDoc(doc(need(), "piq", uid));
  return { data: (s.data()?.data as PiqData) ?? {}, consent: Boolean(s.data()?.consent) };
}

export async function saveMaster(uid: string, m: Master, who: { name: string; email: string }) {
  await setDoc(doc(need(), "piq", uid), { ...m, ...who, updatedAt: serverTimestamp() });
}

const toAttempt = (id: string, d: Record<string, unknown>): Attempt => ({
  id,
  ssbDate: String(d.ssbDate ?? ""),
  board: String(d.board ?? ""),
  service: String(d.service ?? ""),
  entry: String(d.entry ?? ""),
  course: String(d.course ?? ""),
  goal: String(d.goal ?? ""),
  batch: String(d.batch ?? ""),
  chest: String(d.chest ?? ""),
  roll: String(d.roll ?? ""),
  result: String(d.result ?? ""),
  notes: String(d.notes ?? ""),
  data: (d.data as PiqData) ?? {},
  done: (d.done as number[]) ?? [],
});

export async function loadAttempts(uid: string): Promise<Attempt[]> {
  const s = await getDocs(collection(need(), "piq", uid, "attempts"));
  return s.docs.map((d) => toAttempt(d.id, d.data())).sort((a, b) => b.ssbDate.localeCompare(a.ssbDate));
}

export async function loadAttempt(uid: string, id: string): Promise<Attempt | null> {
  const s = await getDoc(doc(need(), "piq", uid, "attempts", id));
  return s.exists() ? toAttempt(id, s.data()) : null;
}

export async function addAttempt(uid: string, a: Omit<Attempt, "id">) {
  return (await addDoc(collection(need(), "piq", uid, "attempts"), { ...a, createdAt: serverTimestamp() })).id;
}

export async function updateAttempt(uid: string, a: Attempt) {
  const { id, ...rest } = a;
  await setDoc(doc(need(), "piq", uid, "attempts", id), { ...rest, updatedAt: serverTimestamp() }, { merge: false });
}

export async function removeAttempt(uid: string, id: string) {
  await deleteDoc(doc(need(), "piq", uid, "attempts", id));
}

// Whole days from today (local time) to the SSB date; negative once it has passed.
export function daysLeft(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  const now = new Date();
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86_400_000);
}

// Every SSB still to come, soonest first. Each has its own countdown and plan.
export const upcomingAttempts = (list: Attempt[]) => [...list].filter((a) => a.ssbDate && daysLeft(a.ssbDate) >= 0).sort((a, b) => a.ssbDate.localeCompare(b.ssbDate));
