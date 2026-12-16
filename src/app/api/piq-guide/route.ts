import { logError } from "@/lib/errorLog";
import { limited, tooMany } from "@/lib/rateLimit";
import { Timestamp } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebaseAdmin";
import { ownedProducts } from "@/lib/premiumAccess";
import { ioBankCount, ioQuestionBank } from "@/content/ioQuestionBank";
import { ipComplete, ipText } from "@/content/interviewProfile";
import { aiConfigured, generateGuide, GUIDE_LIMIT, GUIDE_PRODUCT, piqText, preview, type Guide } from "@/lib/piqGuide";

export const maxDuration = 120;

const PLAN = "plan-30day";
const nope = (error: string, status: number) => Response.json({ error }, { status, headers: { "Cache-Control": "private, no-store" } });

// GET ?attempt=ID (&uid=ID for the mentor): the saved guide, full for buyers and a preview for everyone else.
// POST {attempt, consent}: (re)generates it, up to GUIDE_LIMIT times per SSB entry.
async function context(req: Request, attemptId: string, uidParam?: string | null) {
  const access = await ownedProducts(req);
  if (access instanceof Response) return { error: access };
  const uid = access.admin && uidParam ? uidParam : access.uid;
  const full = access.admin || access.owned.has(GUIDE_PRODUCT) || access.owned.has(PLAN);
  const root = adminDb().collection("piq").doc(uid);
  return { access, uid, full, root, attempt: root.collection("attempts").doc(attemptId), saved: root.collection("guides").doc(attemptId) };
}

function reply(guide: Guide | null, count: number, full: boolean, at: number) {
  return Response.json(
    { guide: guide ? (full ? guide : preview(guide)) : null, bank: guide && full ? ioQuestionBank : null, bankCount: ioBankCount, total: guide?.questions.length ?? 0, counts: Object.entries((guide?.questions ?? []).reduce<Record<string, number>>((m, q) => ({ ...m, [q.section]: (m[q.section] ?? 0) + 1 }), {})), full, remaining: Math.max(0, GUIDE_LIMIT - count), at, ai: aiConfigured() },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const id = url.searchParams.get("attempt") ?? "";
  if (!id) return nope("Choose an SSB entry.", 400);
  const c = await context(req, id, url.searchParams.get("uid"));
  if ("error" in c) return c.error!;
  const s = await c.saved.get();
  const d = s.data();
  return reply((d?.guide as Guide) ?? null, Number(d?.count ?? 0), c.full, (d?.at as Timestamp | undefined)?.toMillis() ?? 0);
}

export async function POST(req: Request) {
  if (!aiConfigured()) return nope("The question generator is being set up. Please try again later.", 503);
  const body = (await req.json().catch(() => ({}))) as { attempt?: string; consent?: boolean };
  if (!body.attempt) return nope("Choose an SSB entry.", 400);
  if (body.consent !== true) return nope("Please agree to send your PIQ to the AI service.", 400);
  const c = await context(req, body.attempt);
  if ("error" in c) return c.error!;
  if (tooMany(`guide:${c.uid}`, 3)) return limited();

  const [master, attempt, saved] = await Promise.all([c.root.get(), c.attempt.get(), c.saved.get()]);
  if (!attempt.exists) return nope("This SSB entry was not found.", 404);
  const count = Number(saved.data()?.count ?? 0);
  if (count >= GUIDE_LIMIT) return nope(`You have used all ${GUIDE_LIMIT} generations for this SSB entry.`, 429);

  const a = attempt.data()!;
  const m = (master.data()?.data as Record<string, string>) ?? {};
  // Loophole answers always come from the master copy, the PIQ from the entry's copy.
  const data = { ...m, ...((a.data as Record<string, string>) ?? {}), ...Object.fromEntries(Object.entries(m).filter(([k]) => k.startsWith("ip_"))) };
  const filled = Object.values(data).filter((v) => String(v).trim()).length;
  if (filled < 8) return nope("Fill more of your PIQ first (name, family, education and hobbies at least).", 400);

  if (!ipComplete(data)) return nope("Complete the quick loophole check first.", 400);

  let guide: Guide;
  try {
    guide = await generateGuide(`${piqText(data, a)}

[Loophole check: the candidate's own answers]
${ipText(data)}`);
  } catch (e) {
    await logError("AI question generation", e);
    const busy = e instanceof Error && e.message === "BUSY";
    return nope(busy ? "Many students are generating right now. Please try again in a minute." : e instanceof Error ? e.message : "Could not generate.", busy ? 503 : 502);
  }
  const at = Timestamp.now();
  await c.saved.set({ guide, count: count + 1, at, model: process.env.GROQ_MODEL || "openai/gpt-oss-120b", aiConsentAt: at, entry: String(a.entry ?? ""), ssbDate: String(a.ssbDate ?? "") });
  return reply(guide, count + 1, c.full, at.toMillis());
}
