import { getDriveTree, streamDriveFile } from "@/lib/drive";
import { filesByProduct } from "@/lib/entitlements";
import { ownedProducts } from "@/lib/premiumAccess";

// Delivers one premium PDF, only after checking the purchase on the server.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await ownedProducts(req);
  if (access instanceof Response) return access;
  const { id } = await params;
  const tree = await getDriveTree();
  for (const [pid, list] of Object.entries(filesByProduct(tree))) {
    const file = list.find((f) => f.id === id);
    if (file && (access.admin || access.owned.has(pid))) return streamDriveFile(file, false);
  }
  return Response.json({ error: "You do not have access to this file." }, { status: 403 });
}
