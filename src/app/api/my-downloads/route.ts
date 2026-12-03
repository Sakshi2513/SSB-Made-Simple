import { adminAuth, adminConfigured } from "@/lib/firebaseAdmin";
import { downloadsOf } from "@/lib/downloadLog";

// The logged-in user's own download history, newest first.
export async function GET(req: Request) {
  if (!adminConfigured()) return Response.json({ error: "Not configured." }, { status: 503 });
  const idToken = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!idToken) return Response.json({ error: "Please log in." }, { status: 401 });
  let uid: string;
  try {
    uid = (await adminAuth().verifyIdToken(idToken)).uid;
  } catch {
    return Response.json({ error: "Session expired." }, { status: 401 });
  }
  const snap = await downloadsOf(uid).orderBy("at", "desc").limit(100).get();
  const items = snap.docs.map((d) => {
    const x = d.data();
    return { id: d.id, title: String(x.title ?? ""), topic: String(x.topic ?? ""), fileName: String(x.fileName ?? ""), premium: Boolean(x.premium), at: x.at?.toMillis?.() ?? 0 };
  });
  return Response.json({ items }, { headers: { "Cache-Control": "private, no-store" } });
}
