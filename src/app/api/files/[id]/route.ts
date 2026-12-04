import { hasBasicDetails } from "@/content/basicDetails";
import { adminAuth, adminConfigured, adminDb } from "@/lib/firebaseAdmin";
import { getDriveTree, streamDriveFile } from "@/lib/drive";
import { logDownload } from "@/lib/downloadLog";
import { makeTicket, readTicket } from "@/lib/downloadTicket";

export const maxDuration = 300;

// Free files still need a logged-in user who has given the basic details.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!adminConfigured()) return Response.json({ error: "Not configured." }, { status: 503 });
  const idToken = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!idToken) return Response.json({ error: "Please log in to download." }, { status: 401 });
  let uid: string;
  try {
    uid = (await adminAuth().verifyIdToken(idToken)).uid;
  } catch {
    return Response.json({ error: "Session expired. Please log in again." }, { status: 401 });
  }
  const user = await adminDb().collection("users").doc(uid).get();
  if (!hasBasicDetails(user.data())) return Response.json({ error: "Please complete your details first." }, { status: 403 });

  const { id } = await params;
  if (!(await getDriveTree()).free.some((f) => f.id === id)) return Response.json({ error: "File not found." }, { status: 404 });
  return Response.json({ url: `/api/files/${id}?t=${makeTicket(uid, id, false)}` }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const uid = readTicket(new URL(req.url).searchParams.get("t") ?? "", id, false);
  const file = uid ? (await getDriveTree()).free.find((f) => f.id === id) : undefined;
  if (!uid || !file) return Response.json({ error: "This download link has expired. Please click Download again." }, { status: 403 });
  const res = await streamDriveFile(file, false);
  if (res.ok) await logDownload(uid, file, false);
  return res;
}
