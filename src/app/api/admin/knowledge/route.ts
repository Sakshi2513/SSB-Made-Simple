import { adminDb } from "@/lib/firebaseAdmin";
import { clearKnowledgeCache } from "@/lib/knowledge";
import { ownedProducts } from "@/lib/premiumAccess";

export const maxDuration = 60;

async function admin(req: Request) {
  const a = await ownedProducts(req);
  if (a instanceof Response) return a;
  return a.admin ? null : Response.json({ error: "Admins only." }, { status: 403 });
}

// GET: the loaded sources. POST {id,title,access,chunks}: add or replace one. DELETE ?id=: remove one.
export async function GET(req: Request) {
  const no = await admin(req);
  if (no) return no;
  const snap = await adminDb().collection("knowledge").get();
  return Response.json({ docs: snap.docs.map((d) => ({ id: d.id, title: d.data().title, access: d.data().access, chunks: (d.data().chunks ?? []).length })) }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(req: Request) {
  const no = await admin(req);
  if (no) return no;
  const b = (await req.json().catch(() => ({}))) as { id?: string; title?: string; access?: string; chunks?: unknown };
  const id = String(b.id ?? "").replace(/[^a-z0-9-]/g, "").slice(0, 80);
  const chunks = Array.isArray(b.chunks) ? b.chunks.map((c) => String(c).slice(0, 1500)).filter(Boolean) : [];
  if (!id || !b.title || !b.access || !chunks.length) return Response.json({ error: "Needs id, title, access and chunks." }, { status: 400 });
  await adminDb().collection("knowledge").doc(id).set({ title: String(b.title).slice(0, 200), access: String(b.access).slice(0, 60), chunks, at: new Date() });
  clearKnowledgeCache();
  return Response.json({ ok: true, chunks: chunks.length });
}

export async function DELETE(req: Request) {
  const no = await admin(req);
  if (no) return no;
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!id) return Response.json({ error: "Missing id." }, { status: 400 });
  await adminDb().collection("knowledge").doc(id).delete();
  clearKnowledgeCache();
  return Response.json({ ok: true });
}
