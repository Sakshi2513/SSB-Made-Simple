import "server-only";
import { createSign } from "node:crypto";
import { cacheLife } from "next/cache";

// Reads PDFs from the "SSB Website" Google Drive folder, shared view-only with the service account.
// Folders: Free Downloads/<topic> (public) and Premium/<product id>/<topics> (buyers only).
// "Study Material" is for buyers only (see content/materialAccess). "Drafts" is never read.
export type DriveFile = { id: string; name: string; title: string; size: number; modified: string; topic: string };
export type DriveTree = { free: DriveFile[]; material: DriveFile[]; premium: Record<string, DriveFile[]> };

const FOLDER = "application/vnd.google-apps.folder";
const empty: DriveTree = { free: [], material: [], premium: {} };

export function driveConfigured() {
  return Boolean(process.env.GOOGLE_DRIVE_FOLDER_ID && process.env.FIREBASE_ADMIN_CLIENT_EMAIL && process.env.FIREBASE_ADMIN_PRIVATE_KEY);
}

let cached: { value: string; until: number } | null = null;

async function token(): Promise<string> {
  if (cached && cached.until > Date.now()) return cached.value;
  const now = Math.floor(Date.now() / 1000);
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({
    iss: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
    scope: "https://www.googleapis.com/auth/drive.readonly",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  })}`;
  const key = (process.env.FIREBASE_ADMIN_PRIVATE_KEY ?? "").replace(/\\n/g, "\n");
  const signature = createSign("RSA-SHA256").update(unsigned).sign(key, "base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${signature}` }),
  });
  if (!res.ok) throw new Error(`Drive sign-in failed (${res.status})`);
  const json = (await res.json()) as { access_token: string };
  cached = { value: json.access_token, until: Date.now() + 50 * 60_000 };
  return json.access_token;
}

type Entry = { id: string; name: string; mimeType: string; size?: string; modifiedTime?: string };

async function children(parent: string): Promise<Entry[]> {
  const q = new URLSearchParams({
    q: `'${parent}' in parents and trashed = false`,
    fields: "files(id,name,mimeType,size,modifiedTime)",
    pageSize: "1000",
    orderBy: "name",
  });
  const res = await fetch(`https://www.googleapis.com/drive/v3/files?${q}`, { headers: { Authorization: `Bearer ${await token()}` } });
  if (!res.ok) throw new Error(`Drive list failed (${res.status})`);
  return ((await res.json()) as { files?: Entry[] }).files ?? [];
}

const TYPES: Record<string, string> = {
  pdf: "application/pdf",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ppt: "application/vnd.ms-powerpoint",
};
const ext = (name: string) => name.split(".").pop()!.toLowerCase();

// PDF and PowerPoint files. Titles drop the extension, underscores and "(1)" copy marks.
const toFiles = (list: Entry[], topic: string): DriveFile[] =>
  list
    .filter((e) => e.mimeType !== FOLDER && TYPES[ext(e.name)])
    .map((e) => ({ id: e.id, name: e.name, title: e.name.replace(/\.[a-z]+$/i, "").replace(/\s*\(\d+\)$/, "").replace(/_/g, " "), size: Number(e.size ?? 0), modified: (e.modifiedTime ?? "").slice(0, 10), topic }));

const natural = (a: DriveFile, b: DriveFile) => a.topic.localeCompare(b.topic) || a.title.localeCompare(b.title, "en", { numeric: true });

// Files in a folder and all its subfolders (a few levels deep). The subfolder path becomes the topic.
async function walk(id: string, path: string[] = []): Promise<DriveFile[]> {
  const list = await children(id);
  const nested = path.length < 4 ? await Promise.all(list.filter((e) => e.mimeType === FOLDER).map((t) => walk(t.id, [...path, t.name.trim()]))) : [];
  return [...toFiles(list, path.join(" · ")), ...nested.flat()];
}

const readTopics = async (id: string) => (await walk(id)).sort(natural);

// Refreshed every two minutes, so new Drive files appear without a redeploy.
export async function getDriveTree(): Promise<DriveTree> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 180, expire: 86400 });
  if (!driveConfigured()) return empty;
  try {
    const top = await children(process.env.GOOGLE_DRIVE_FOLDER_ID!);
    const folder = (list: Entry[], name: string) => list.find((e) => e.mimeType === FOLDER && e.name.trim().toLowerCase() === name);
    const read = async (name: string) => {
      const f = folder(top, name);
      return f ? readTopics(f.id) : [];
    };
    const premium: Record<string, DriveFile[]> = {};
    const root = folder(top, "premium");
    if (root) {
      const packs = (await children(root.id)).filter((e) => e.mimeType === FOLDER);
      await Promise.all(packs.map(async (p) => { premium[p.name.trim()] = await readTopics(p.id); }));
    }
    return { free: await read("free downloads"), material: await read("study material"), premium };
  } catch (e) {
    console.error("[drive]", e instanceof Error ? e.message : e);
    return empty;
  }
}

// Streams one file through our server, so Drive itself stays private.
export async function streamDriveFile(file: DriveFile, shared: boolean): Promise<Response> {
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media`, {
    headers: { Authorization: `Bearer ${await token()}` },
    cache: "no-store",
  });
  if (!res.ok || !res.body) return Response.json({ error: "File is not available right now." }, { status: 502 });
  const ascii = file.name.replace(/[^\x20-\x7e]|["\\]/g, "_");
  const headers: Record<string, string> = {
    "Content-Type": TYPES[ext(file.name)] ?? "application/octet-stream",
    "Content-Disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(file.name)}`,
    "Cache-Control": shared ? "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400" : "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (file.size) headers["Content-Length"] = String(file.size);
  return new Response(res.body, { headers });
}
