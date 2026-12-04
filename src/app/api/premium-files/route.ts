import { getDriveTree } from "@/lib/drive";
import { filesByProduct } from "@/lib/entitlements";
import { ownedProducts } from "@/lib/premiumAccess";

// Lists the premium PDFs for the packs this student has bought.
export async function GET(req: Request) {
  const access = await ownedProducts(req);
  if (access instanceof Response) return access;
  const tree = await getDriveTree();
  const files: Record<string, { id: string; title: string; topic: string; name: string; size: number }[]> = {};
  for (const [pid, list] of Object.entries(filesByProduct(tree))) {
    if (access.owned.has(pid)) files[pid] = list.map((f) => ({ id: f.id, title: f.title, topic: f.topic, name: f.name, size: f.size }));
  }
  return Response.json({ files }, { headers: { "Cache-Control": "private, no-store" } });
}
