import { hasBasicDetails } from "@/content/basicDetails";
import { adminAuth, adminConfigured, adminDb } from "@/lib/firebaseAdmin";
import { getDriveTree, streamDriveFile } from "@/lib/drive";
import { logDownload } from "@/lib/downloadLog";

// Free files still need a logged-in user who has given the basic details.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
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
  const tree = await getDriveTree();
  const file = tree.free.find((f) => f.id === id);
  if (!file) return Response.json({ error: "File not found." }, { status: 404 });
  const res = await streamDriveFile(file, false);
  if (res.ok) await logDownload(uid, file, false);
  return res;
}
