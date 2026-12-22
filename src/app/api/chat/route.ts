import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebaseAdmin";
import { logError } from "@/lib/errorLog";
import { limited, tooMany } from "@/lib/rateLimit";
import { ownedProducts } from "@/lib/premiumAccess";
import { searchKnowledge } from "@/lib/knowledge";
import { piqBrief } from "@/lib/piqBrief";
import { chatConfigured, chatReply, FREE_DAILY, PREMIUM_DAILY, systemPrompt, type ChatMode, type ChatMsg } from "@/lib/chatbot";

export const maxDuration = 60;

const modes: ChatMode[] = ["ask", "site", "mentor", "practice", "check"];
const nope = (error: string, status: number, extra: object = {}) => Response.json({ error, ...extra }, { status, headers: { "Cache-Control": "private, no-store" } });
// Day boundary in India time, so the limit resets at midnight IST.
const today = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);


// First name, target exam and days to the next SSB, from the student's own account.
async function about(uid: string) {
  let name = "", exam = "", days: number | null = null;
  try {
    const u = (await adminDb().collection("users").doc(uid).get()).data();
    name = String(u?.name ?? "").trim().split(/\s+/)[0].slice(0, 30);
    exam = String(u?.targetExam ?? "").slice(0, 40);
  } catch {}
  try {
    const at = await adminDb().collection("piq").doc(uid).collection("attempts").limit(10).get();
    const now = Date.now();
    for (const d of at.docs) {
      const t = Date.parse(String(d.data().ssbDate ?? ""));
      if (!Number.isNaN(t)) {
        const n = Math.ceil((t - now) / 86_400_000);
        if (n >= 0 && (days === null || n < days)) days = n;
      }
    }
  } catch {}
  return { name, exam, days };
}

// GET: how many questions are left today.
export async function GET(req: Request) {
  const access = await ownedProducts(req);
  if (access instanceof Response) return access;
  const cap = access.admin ? 9999 : access.owned.size ? PREMIUM_DAILY : FREE_DAILY;
  const used = Number((await adminDb().collection("chatUsage").doc(`${access.uid}_${today()}`).get()).data()?.n ?? 0);
  const me = await about(access.uid);
  return Response.json({ left: Math.max(0, cap - used), cap, premium: access.owned.size > 0, name: me.name, days: me.days }, { headers: { "Cache-Control": "private, no-store" } });
}

// POST {mode, messages:[{role,content}]}: one reply from the mentor bot.
export async function POST(req: Request) {
  if (!chatConfigured()) return nope("The mentor chat is being set up. Please try again later.", 503);
  const access = await ownedProducts(req);
  if (access instanceof Response) return access;
  if (tooMany(`chat:${access.uid}`, 8)) return limited();

  const body = (await req.json().catch(() => ({}))) as { mode?: string; messages?: { role?: string; content?: unknown }[]; piq?: boolean };
  const mode = modes.includes(body.mode as ChatMode) ? (body.mode as ChatMode) : "ask";
  const messages: ChatMsg[] = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-12)
    .map((m) => ({ role: m.role as "user" | "assistant", content: String(m.content).trim().slice(0, 2500) }));
  if (!messages.length || messages[messages.length - 1].role !== "user") return nope("Type your question first.", 400);

  const premium = access.owned.size > 0;
  const cap = access.admin ? 9999 : premium ? PREMIUM_DAILY : FREE_DAILY;
  const ref = adminDb().collection("chatUsage").doc(`${access.uid}_${today()}`);
  const used = Number((await ref.get()).data()?.n ?? 0);
  if (used >= cap) {
    return nope(premium ? "You have used today's questions. They come back tomorrow." : `You have used your ${FREE_DAILY} free questions for today. They come back tomorrow, or a paid plan gives you ${PREMIUM_DAILY} a day.`, 429, { left: 0, cap });
  }

  const me = await about(access.uid);

  let reply: string;
  try {
    let notes = "";
    if (mode !== "site" && mode !== "practice") {
      try {
        const users = messages.filter((m) => m.role === "user").slice(-2).map((m) => m.content).join(" ");
        const hits = await searchKnowledge(users, access.owned, access.admin || access.owned.has("plan-30day"));
        notes = hits.map((h) => `[${h.title}] ${h.text}`).join("\n---\n");
      } catch {}
    }
    // The PIQ is read here, from the student's own account, and only when they chose it for this interview.
    const piq = mode === "practice" && body.piq === true ? await piqBrief(access.uid) : "";
    reply = await chatReply(messages, systemPrompt(mode, { ...me, premium }, notes, piq), mode === "practice" ? "low" : "medium");
  } catch (e) {
    const busy = e instanceof Error && e.message === "BUSY";
    if (!busy) await logError("Mentor chat", e);
    return nope(busy ? "The mentor is busy right now. Please try again in a minute." : "The mentor could not answer. Please try again.", busy ? 503 : 502);
  }
  await ref.set({ n: FieldValue.increment(1), uid: access.uid, day: today() }, { merge: true });
  return Response.json({ reply, left: Math.max(0, cap - used - 1), cap }, { headers: { "Cache-Control": "private, no-store" } });
}
