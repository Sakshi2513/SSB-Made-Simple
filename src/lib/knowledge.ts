import "server-only";
import { adminDb } from "@/lib/firebaseAdmin";

// Sherpa's knowledge: the text of the platform's own guides, kept in Firestore (`knowledge`, one document per
// source file, readable only by the server). Each source is tagged with the product that unlocks it, so a
// student never gets paid material through the chatbot. Searched with a small BM25 ranking.
export type KDoc = { id: string; title: string; access: string; chunks: string[] };
type Row = { t: string; title: string; access: string; terms: Map<string, number>; len: number };

let cache: { at: number; rows: Row[]; df: Map<string, number>; avg: number } | null = null;
const TTL = 10 * 60_000;
const STOP = new Set("a an the and or of to in on for is are was were be been it its this that these those with as at by from how what why when which who do does did can could should would i me my you your we our they their not no yes about into than then so if but also".split(" "));

const tokens = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));

async function load() {
  if (cache && Date.now() - cache.at < TTL) return cache;
  const snap = await adminDb().collection("knowledge").get();
  const rows: Row[] = [];
  const df = new Map<string, number>();
  for (const d of snap.docs) {
    const k = d.data() as Partial<KDoc>;
    for (const c of k.chunks ?? []) {
      const tk = tokens(String(c));
      const terms = new Map<string, number>();
      for (const w of tk) terms.set(w, (terms.get(w) ?? 0) + 1);
      for (const w of terms.keys()) df.set(w, (df.get(w) ?? 0) + 1);
      rows.push({ t: String(c), title: String(k.title ?? ""), access: String(k.access ?? "free"), terms, len: tk.length });
    }
  }
  cache = { at: Date.now(), rows, df, avg: rows.reduce((a, r) => a + r.len, 0) / Math.max(1, rows.length) };
  return cache;
}

export const clearKnowledgeCache = () => { cache = null; };

// Top chunks for a question, from sources this student may use ("free" always; the rest by owned product).
export async function searchKnowledge(query: string, owned: Set<string>, all: boolean, max = 3) {
  const k = await load();
  const q = [...new Set(tokens(query))];
  if (!q.length || !k.rows.length) return [];
  const N = k.rows.length;
  const scored: { r: Row; s: number }[] = [];
  for (const r of k.rows) {
    if (!(all || r.access === "free" || owned.has(r.access))) continue;
    let s = 0;
    for (const w of q) {
      const f = r.terms.get(w);
      if (!f) continue;
      const n = k.df.get(w) ?? 1;
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      s += (idf * f * 2.2) / (f + 1.2 * (0.25 + 0.75 * (r.len / k.avg)));
    }
    if (s > 0) scored.push({ r, s });
  }
  scored.sort((a, b) => b.s - a.s);
  const out: { title: string; text: string }[] = [];
  for (const { r } of scored) {
    if (out.some((o) => o.text === r.t)) continue;
    out.push({ title: r.title, text: r.t });
    if (out.length >= max) break;
  }
  return out;
}
