import "server-only";
import { books } from "@/content/books";
import { packFor, PLAN_ID, topTopic } from "@/content/materialAccess";
import type { DriveFile, DriveTree } from "@/lib/drive";

// Product id -> files it opens. Packs use their Premium folder; each book opens its PDF from
// Study Material/GS (the bundle and the plan include the three book products); the plan also gets
// the Study Material topics that no pack covers (PPDT and so on).
export function filesByProduct(tree: DriveTree): Record<string, DriveFile[]> {
  const out: Record<string, DriveFile[]> = { ...tree.premium };
  const gs = tree.material.filter((f) => topTopic(f.topic) === "GS");
  for (const b of books) out[b.product] = [...(out[b.product] ?? []), ...gs.filter((f) => b.match.test(f.name))];
  const extra = tree.material.filter((f) => !packFor(topTopic(f.topic)) && topTopic(f.topic) !== "GS");
  out[PLAN_ID] = [...(out[PLAN_ID] ?? []), ...extra];
  return out;
}
