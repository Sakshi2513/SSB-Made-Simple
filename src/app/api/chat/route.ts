import { logError } from "@/lib/errorLog";
import { limited, tooMany } from "@/lib/rateLimit";
import { ownedProducts } from "@/lib/premiumAccess";
import { searchKnowledge } from "@/lib/knowledge";
import { piqBrief } from "@/lib/piqBrief";
import { about, loadCoach, memoryText, remember } from "@/lib/coach";
import { chatConfigured, chatReply, systemPrompt, type ChatMode, type ChatMsg } from "@/lib/chatbot";
import { blocked, consume, FULL_MSG, limitsOf, loadUsed, meterOf, OFF_MSG, siteStatus } from "@/lib/chatLimits";

export const maxDuration = 60;

const modes: ChatMode[] = ["ask", "site", "mentor", "practice", "check"];
const nope = (error: string, status: number, extra: object = {}) => Response.json({ error, ...extra }, { status, headers: { "Cache-Control": "private, no-store" } });

// GET: what is left today on each meter, plus the student's first name and days to the SSB.
export async function GET(req: Request) {
  const access = await ownedProducts(req);
  if (access instanceof Response) return access;
  const premium = access.owned.size > 0;
  const limits = limitsOf(await loadUsed(access.uid), premium, access.admin);
  const me = await about(access.uid);
  const piq = (await piqBrief(access.uid)).length > 0;
  const { status } = await siteStatus();
  return Response.json({ left: limits.chat.left, cap: limits.chat.cap, limits, premium, name: me.name, days: me.days, piq, status }, { headers: { "Cache-Control": "private, no-store" } });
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
    .slice(mode === "practice" ? -20 : -12)
    .map((m) => ({ role: m.role as "user" | "assistant", content: String(m.content).trim().slice(0, 2500) }));
  if (!messages.length || messages[messages.length - 1].role !== "user") return nope("Type your question first.", 400);

  const premium = access.owned.size > 0;
  const used = await loadUsed(access.uid);
  const meter = meterOf(mode, messages[messages.length - 1].content, messages.length);
  // The owner's switch and the site-wide daily cap. A student already inside an interview may finish it. Admins are never stopped.
  if (!access.admin) {
    const { status } = await siteStatus();
    if (status === "off") return nope(OFF_MSG, 503, { status });
    if (status === "full" && meter !== "cont") return nope(FULL_MSG, 429, { status });
  }
  const stop = access.admin ? null : blocked(meter, limitsOf(used, premium, false), used, premium);
  if (stop) return nope(stop, 429, { limits: limitsOf(used, premium, access.admin) });

  const me = await about(access.uid);
  // What Sherpa has noted about this student from earlier interviews and answer checks.
  const coach = mode === "site" ? null : await loadCoach(access.uid).catch(() => null);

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
    reply = await chatReply(messages, systemPrompt(mode, { ...me, premium }, notes, piq, memoryText(coach)), mode === "practice" ? "low" : "medium");
  } catch (e) {
    const why = e instanceof Error ? e.message : "";
    // Groq's own daily allowance or the monthly Spend Limit: say so plainly instead of "try again in a minute".
    if (why === "DAILY") return nope(FULL_MSG, 503, { status: "full" });
    if (why === "SPEND") {
      await logError("Mentor chat: Groq Spend Limit reached", e);
      return nope(OFF_MSG, 503, { status: "off" });
    }
    const busy = why === "BUSY";
    if (!busy) await logError("Mentor chat", e);
    return nope(busy ? "The mentor is busy right now. Please try again in a minute." : "The mentor could not answer. Please try again.", busy ? 503 : 502);
  }
  const [limits] = await Promise.all([
    consume(access.uid, meter, used, premium, access.admin),
    coach ? remember(access.uid, mode, reply, coach).catch(() => {}) : null,
  ]);
  return Response.json({ reply, left: limits.chat.left, cap: limits.chat.cap, limits }, { headers: { "Cache-Control": "private, no-store" } });
}
