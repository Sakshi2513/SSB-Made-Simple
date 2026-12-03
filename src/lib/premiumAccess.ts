import "server-only";
import { adminAuth, adminConfigured, adminDb } from "@/lib/firebaseAdmin";

// Verifies the logged-in user on the server and returns the product ids they can open right now.
export async function ownedProducts(req: Request): Promise<{ owned: Set<string>; admin: boolean; uid: string } | Response> {
  if (!adminConfigured()) return Response.json({ error: "Not configured." }, { status: 503 });
  const idToken = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!idToken) return Response.json({ error: "Please log in." }, { status: 401 });
  let uid: string;
  try {
    uid = (await adminAuth().verifyIdToken(idToken)).uid;
  } catch {
    return Response.json({ error: "Session expired." }, { status: 401 });
  }
  const [user, enrollments] = await Promise.all([
    adminDb().collection("users").doc(uid).get(),
    adminDb().collection("enrollments").where("uid", "==", uid).get(),
  ]);
  const now = Date.now();
  const owned = new Set<string>();
  for (const d of enrollments.docs) {
    const expires = d.data().expiresAt as { toMillis(): number } | null | undefined;
    if (!expires || expires.toMillis() > now) owned.add(String(d.data().productId));
  }
  return { owned, uid, admin: user.data()?.role === "admin" };
}
