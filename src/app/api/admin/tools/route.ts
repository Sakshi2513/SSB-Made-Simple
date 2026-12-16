import { Timestamp, type CollectionReference } from "firebase-admin/firestore";
import { adminAuth, adminConfigured, adminDb } from "@/lib/firebaseAdmin";
import { grantAccess, loadProduct } from "@/lib/payments";
import { GUIDE_LIMIT } from "@/lib/piqGuide";

const ms = (v: unknown) => (v as Timestamp | undefined)?.toMillis?.() ?? 0;
const bad = (error: string, status = 400) => Response.json({ error }, { status });

// Every document, including sub-collections, keyed by its path. Timestamps become ISO strings.
async function dump(cols: CollectionReference[], out: Record<string, unknown> = {}) {
  for (const col of cols) {
    const refs = await col.listDocuments();
    for (const ref of refs) {
      const snap = await ref.get();
      if (snap.exists) out[ref.path] = JSON.parse(JSON.stringify(snap.data(), (_, v) => (v && typeof v === "object" && typeof v._seconds === "number" ? new Date(v._seconds * 1000).toISOString() : v)));
      await dump(await ref.listCollections(), out);
    }
  }
  return out;
}

// Admin-only actions that the Firestore rules keep away from the browser:
// AI-question tries, product access, coupons and the activity log. Every change is logged.
export async function POST(req: Request) {
  if (!adminConfigured()) return bad("The Firebase server key is not set.", 503);
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return bad("Please log in.", 401);
  let me: { uid: string; email: string };
  try {
    const d = await adminAuth().verifyIdToken(token);
    me = { uid: d.uid, email: d.email ?? "" };
  } catch {
    return bad("Session expired.", 401);
  }
  const db = adminDb();
  if ((await db.collection("users").doc(me.uid).get()).data()?.role !== "admin") return bad("Admins only.", 403);

  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const s = (k: string) => String(b[k] ?? "").trim();
  const log = (what: string) => db.collection("adminLog").add({ what, by: me.email || me.uid, at: Timestamp.now() });

  switch (b.action) {
    case "students": {
      // SSB entries and AI-question usage for every student.
      const [att, gd] = await Promise.all([db.collectionGroup("attempts").get(), db.collectionGroup("guides").get()]);
      const attempts = att.docs.filter((d) => d.ref.parent.parent?.parent.id === "piq").map((d) => ({ uid: d.ref.parent.parent!.id, id: d.id, ssbDate: String(d.get("ssbDate") ?? ""), entry: String(d.get("entry") ?? ""), service: String(d.get("service") ?? "") }));
      const guides = gd.docs.filter((d) => d.ref.parent.parent?.parent.id === "piq").map((d) => ({ uid: d.ref.parent.parent!.id, id: d.id, count: Number(d.get("count") ?? 0), at: ms(d.get("at")), entry: String(d.get("entry") ?? ""), ssbDate: String(d.get("ssbDate") ?? ""), total: (d.get("guide.questions") as unknown[] | undefined)?.length ?? 0 }));
      return Response.json({ attempts, guides, limit: GUIDE_LIMIT });
    }
    case "setTries": {
      const uid = s("uid"), id = s("attempt"), used = Math.max(0, Math.min(GUIDE_LIMIT, Number(b.used)));
      if (!uid || !id || Number.isNaN(used)) return bad("Missing details.");
      await db.collection("piq").doc(uid).collection("guides").doc(id).set({ count: used }, { merge: true });
      await log(`Set AI tries used to ${used}/${GUIDE_LIMIT} for ${uid} (entry ${id})`);
      return Response.json({ ok: true });
    }
    case "access": {
      const uid = s("uid");
      if (!uid) return bad("Missing student.");
      const q = await db.collection("enrollments").where("uid", "==", uid).get();
      return Response.json({ rows: q.docs.map((d) => ({ id: d.id, productId: d.get("productId"), expiresAt: ms(d.get("expiresAt")), source: String(d.get("source") ?? "") })) });
    }
    case "grant": {
      const uid = s("uid"), pid = s("productId");
      const p = pid ? await loadProduct(pid) : null;
      if (!uid || !p) return bad("Pick a student and a product.");
      await grantAccess(uid, p, `admin_${Date.now()}`);
      await db.collection("enrollments").doc(`${uid}_${p.id}`).set({ source: "admin" }, { merge: true });
      await log(`Granted ${p.name} to ${uid}`);
      return Response.json({ ok: true });
    }
    case "revoke": {
      const id = s("id");
      if (!id) return bad("Missing access.");
      await db.collection("enrollments").doc(id).delete();
      await log(`Removed access ${id}`);
      return Response.json({ ok: true });
    }
    case "coupons": {
      const q = await db.collection("coupons").get();
      return Response.json({ rows: q.docs.map((d) => ({ code: d.id, pct: Number(d.get("pct") ?? 0), limit: Number(d.get("limit") ?? 0), used: Number(d.get("used") ?? 0), expires: String(d.get("expires") ?? ""), product: String(d.get("product") ?? ""), active: d.get("active") !== false })) });
    }
    case "saveCoupon": {
      const code = s("code").toUpperCase().replace(/[^A-Z0-9]/g, "");
      const pct = Number(b.pct);
      if (!code || !(pct > 0 && pct <= 90)) return bad("Code and a discount between 1 and 90% are required.");
      await db.collection("coupons").doc(code).set({ pct, limit: Math.max(0, Number(b.limit) || 0), expires: s("expires"), product: s("product"), active: b.active !== false }, { merge: true });
      await log(`Saved coupon ${code} (${pct}% off)`);
      return Response.json({ ok: true });
    }
    case "deleteCoupon": {
      const code = s("code");
      if (!code) return bad("Missing code.");
      await db.collection("coupons").doc(code).delete();
      await log(`Deleted coupon ${code}`);
      return Response.json({ ok: true });
    }
    case "log": {
      if (s("what")) await log(s("what").slice(0, 200));
      const q = await db.collection("adminLog").orderBy("at", "desc").limit(100).get();
      return Response.json({ rows: q.docs.map((d) => ({ id: d.id, what: d.get("what"), by: d.get("by"), at: ms(d.get("at")) })) });
    }
    case "errors": {
      const q = await db.collection("errorLog").orderBy("at", "desc").limit(50).get();
      return Response.json({ rows: q.docs.map((d) => ({ id: d.id, where: d.get("where"), message: d.get("message"), at: ms(d.get("at")) })) });
    }
    case "backup": {
      const data = await dump(await db.listCollections());
      await log("Downloaded a database backup");
      return Response.json({ takenAt: new Date().toISOString(), data });
    }
  }
  return bad("Unknown action.");
}
