import "server-only";
import { Timestamp } from "firebase-admin/firestore";
import { adminConfigured, adminDb } from "@/lib/firebaseAdmin";

// Records a server-side failure so the admin can see it (Admin > Activity log). Never throws.
// Only the place and the message are kept: no request bodies, tokens or personal details.
export async function logError(where: string, error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(where, message);
  if (!adminConfigured()) return;
  try {
    await adminDb().collection("errorLog").add({ where: where.slice(0, 120), message: message.slice(0, 500), at: Timestamp.now() });
  } catch {}
}
