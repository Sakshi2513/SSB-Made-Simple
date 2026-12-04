import { getDriveTree, streamDriveFile, type DriveFile } from "@/lib/drive";
import { logDownload } from "@/lib/downloadLog";
import { makeTicket, readTicket } from "@/lib/downloadTicket";
import { filesByProduct } from "@/lib/entitlements";
import { ownedProducts } from "@/lib/premiumAccess";

export const maxDuration = 300; // large guides on slow mobile networks

type Params = { params: Promise<{ id: string }> };

async function findFile(id: string): Promise<{ file: DriveFile; products: string[] } | null> {
  const found = Object.entries(filesByProduct(await getDriveTree())).filter(([, list]) => list.some((f) => f.id === id));
  return found.length ? { file: found[0][1].find((f) => f.id === id)!, products: found.map(([pid]) => pid) } : null;
}

// Step 1: check the purchase and hand out a download link.
export async function POST(req: Request, { params }: Params) {
  const access = await ownedProducts(req);
  if (access instanceof Response) return access;
  const { id } = await params;
  const hit = await findFile(id);
  if (!hit || !(access.admin || hit.products.some((p) => access.owned.has(p)))) return Response.json({ error: "You do not have access to this file." }, { status: 403 });
  return Response.json({ url: `/api/premium-files/${id}?t=${makeTicket(access.uid, id, true)}` }, { headers: { "Cache-Control": "private, no-store" } });
}

// Step 2: the browser downloads the file with that link.
export async function GET(req: Request, { params }: Params) {
  const { id } = await params;
  const uid = readTicket(new URL(req.url).searchParams.get("t") ?? "", id, true);
  const hit = uid ? await findFile(id) : null;
  if (!uid || !hit) return Response.json({ error: "This download link has expired. Please click Download again." }, { status: 403 });
  const res = await streamDriveFile(hit.file, false);
  if (res.ok) await logDownload(uid, hit.file, true);
  return res;
}
