import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// A short-lived signed pass for one file. It lets the browser download the file itself (with its own
// progress bar) instead of holding a large PDF in the page, where a login header would be needed.
const sign = (body: string) => createHmac("sha256", `download:${process.env.FIREBASE_ADMIN_PRIVATE_KEY ?? ""}`).update(body).digest("base64url");

export function makeTicket(uid: string, fileId: string, premium: boolean) {
  const body = Buffer.from(JSON.stringify({ uid, fileId, premium, exp: Date.now() + 5 * 60_000 })).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function readTicket(ticket: string, fileId: string, premium: boolean): string | null {
  const [body, mac] = ticket.split(".");
  if (!body || !mac) return null;
  const want = Buffer.from(sign(body));
  const got = Buffer.from(mac);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const t = JSON.parse(Buffer.from(body, "base64url").toString()) as { uid: string; fileId: string; premium: boolean; exp: number };
    return t.fileId === fileId && t.premium === premium && t.exp > Date.now() ? t.uid : null;
  } catch {
    return null;
  }
}
