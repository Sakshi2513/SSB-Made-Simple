import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebaseAdmin";

// Used by checkout: returns the discount for a coupon, or an error message.
export async function couponFor(code: string, productId: string): Promise<{ pct: number; code: string } | { error: string }> {
  const c = code.trim().toUpperCase();
  const snap = await adminDb().collection("coupons").doc(c).get();
  const d = snap.data();
  if (!snap.exists || !d || d.active === false) return { error: "This coupon is not valid." };
  if (d.expires && String(d.expires) < new Date().toISOString().slice(0, 10)) return { error: "This coupon has expired." };
  if (d.limit > 0 && Number(d.used ?? 0) >= d.limit) return { error: "This coupon has been fully used." };
  if (d.product && d.product !== productId) return { error: "This coupon is not for this product." };
  return { pct: Number(d.pct), code: c };
}

export const bumpCoupon = (code: string) => adminDb().collection("coupons").doc(code).set({ used: FieldValue.increment(1) }, { merge: true });
