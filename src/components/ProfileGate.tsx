"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { db } from "@/lib/firebase";
import { entryTypes } from "@/content/piq";
import { ageFrom, hasBasicDetails, validPhone } from "@/content/basicDetails";

const input = "w-full rounded-xl border border-[#dfe6f2] bg-[#f6f8fc] px-3.5 py-2.5 text-sm font-medium text-[#0c2556] outline-none focus:border-[#1c4cb0] focus:bg-white";
const label = "mb-1 block text-xs font-bold uppercase tracking-wider text-[#4d5b76]";
const open = ["/login", "/privacy-policy", "/terms", "/refund-policy", "/contact"];

type Details = { name: string; phone: string; targetExam: string; city: string; state: string; dob: string; updatesConsent: boolean; parentConsent: boolean };

// Any logged-in user with missing basic details must fill them before using the site.
export default function ProfileGate() {
  const { user, signOut } = useAuth();
  const pathname = usePathname();
  const [need, setNeed] = useState(false);
  const [form, setForm] = useState<Details>({ name: "", phone: "", targetExam: "", city: "", state: "", dob: "", updatesConsent: false, parentConsent: false });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user || !db) return;
    return onSnapshot(
      doc(db, "users", user.uid),
      (s) => {
        if (!s.exists()) return; // the profile record is created just after sign-up
        const d = s.data();
        setNeed(!hasBasicDetails(d));
        setForm((f) => ({
          ...f,
          name: f.name || String(d.name || user.displayName || ""),
          phone: f.phone || String(d.phone ?? ""),
          targetExam: f.targetExam || String(d.targetExam ?? ""),
          city: f.city || String(d.city ?? ""),
          state: f.state || String(d.state ?? ""),
          dob: f.dob || String(d.dob ?? ""),
        }));
      },
      () => {},
    );
  }, [user]);

  if (!user || !need || open.includes(pathname)) return null;

  const set = (k: keyof Details, v: string | boolean) => setForm({ ...form, [k]: v });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const clean = { ...form, name: form.name.trim(), phone: validPhone(form.phone), targetExam: form.targetExam.trim(), city: form.city.trim(), state: form.state.trim() };
    if (!clean.phone) return setError("Enter a valid 10-digit mobile number.");
    if (!hasBasicDetails(clean)) return setError("Please fill every field.");
    const age = ageFrom(clean.dob);
    if (age < 13) return setError("You must be at least 13 to use this service.");
    if (age < 18 && !clean.parentConsent) return setError("Please confirm your parent or guardian's permission.");
    if (age < 18) clean.updatesConsent = false;
    setBusy(true);
    setError("");
    try {
      await setDoc(doc(db!, "users", user!.uid), { ...clean, detailsAt: serverTimestamp() }, { merge: true });
      setNeed(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-[#08142e]/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Complete your details">
      <form onSubmit={save} className="mx-auto my-6 max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
        <h2 className="text-xl font-black text-[#0c2556]">Complete your details</h2>
        <p className="mt-1 text-sm text-[#4d5b76]">Required once, before you download or buy.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className={label} htmlFor="g-name">Full name</label><input id="g-name" required className={input} value={form.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" /></div>
          <div><label className={label} htmlFor="g-phone">Mobile number</label><input id="g-phone" required inputMode="tel" className={input} value={form.phone} onChange={(e) => set("phone", e.target.value)} autoComplete="tel" /></div>
          <div><label className={label} htmlFor="g-dob">Date of birth</label><input id="g-dob" required type="date" max="2015-12-31" className={input} value={form.dob} onChange={(e) => set("dob", e.target.value)} autoComplete="bday" /></div>
          <div className="sm:col-span-2"><label className={label} htmlFor="g-exam">Target exam / entry</label><input id="g-exam" required list="g-exams" className={input} value={form.targetExam} onChange={(e) => set("targetExam", e.target.value)} placeholder="NDA, CDS, AFCAT..." /><datalist id="g-exams">{entryTypes.map((t) => <option key={t} value={t} />)}</datalist></div>
          <div><label className={label} htmlFor="g-city">City</label><input id="g-city" required className={input} value={form.city} onChange={(e) => set("city", e.target.value)} autoComplete="address-level2" /></div>
          <div><label className={label} htmlFor="g-state">State</label><input id="g-state" required className={input} value={form.state} onChange={(e) => set("state", e.target.value)} autoComplete="address-level1" /></div>
        </div>
        {form.dob && ageFrom(form.dob) < 18 && (
          <label className="mt-4 flex items-start gap-2.5 rounded-xl bg-[#fff6d8] p-3 text-sm font-semibold text-[#33415c]">
            <input type="checkbox" required checked={form.parentConsent} onChange={(e) => set("parentConsent", e.target.checked)} className="mt-1" />
            <span>I am under 18. My parent or guardian has read the privacy policy and agrees to my using this service.</span>
          </label>
        )}
        <label hidden={Boolean(form.dob) && ageFrom(form.dob) < 18} className="mt-4 flex items-start gap-2.5 text-sm text-[#33415c] [&[hidden]]:hidden">
          <input type="checkbox" checked={form.updatesConsent} onChange={(e) => set("updatesConsent", e.target.checked)} className="mt-1" />
          <span>Send me SSB updates and offers by WhatsApp, phone or email (optional).</span>
        </label>
        <p className="mt-3 text-xs text-[#6b7589]">We store these details as described in our <Link href="/privacy-policy" className="font-bold text-[#1c4cb0] underline">privacy policy</Link>.</p>
        {error && <p role="alert" className="mt-3 text-sm font-bold text-red-600">{error}</p>}
        <button disabled={busy} className="btn-gold mt-4 w-full !py-3">{busy ? "Saving..." : "Save and continue"}</button>
        <button type="button" onClick={() => signOut()} className="mt-3 w-full text-sm font-bold text-[#6b7589] hover:underline">Log out</button>
      </form>
    </div>
  );
}
