import "server-only";
import { packFor, PLAN_ID, topTopic } from "@/content/materialAccess";
import type { DriveFile, DriveTree } from "@/lib/drive";

// Product id -> files it opens. Packs use their Premium folder; the plan also gets the
// Study Material topics that no pack covers (PPDT, books and so on).
export function filesByProduct(tree: DriveTree): Record<string, DriveFile[]> {
  const out: Record<string, DriveFile[]> = { ...tree.premium };
  const extra = tree.material.filter((f) => !packFor(topTopic(f.topic)));
  out[PLAN_ID] = [...(out[PLAN_ID] ?? []), ...extra];
  return out;
}
