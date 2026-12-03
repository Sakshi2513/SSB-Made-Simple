import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebaseAdmin";
import type { DriveFile } from "@/lib/drive";

export const downloadsOf = (uid: string) => adminDb().collection("users").doc(uid).collection("downloads");

// Remembers what a user downloaded, for "My Downloads". A failure here never blocks the download.
export async function logDownload(uid: string, file: DriveFile, premium: boolean) {
  try {
    await downloadsOf(uid).doc(file.id).set(
      { title: file.title, topic: file.topic, fileName: file.name, premium, count: FieldValue.increment(1), at: FieldValue.serverTimestamp() },
      { merge: true },
    );
  } catch (e) {
    console.error("[downloads]", e instanceof Error ? e.message : e);
  }
}
