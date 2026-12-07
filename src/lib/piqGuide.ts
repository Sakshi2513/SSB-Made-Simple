import "server-only";
import { cellKey, piqSections } from "@/content/piq";

// AI interview guide built from a student's PIQ, generated with Groq's free API (open models).
// The model and key are set in the environment, so the provider can change without touching pages.
export const GUIDE_PRODUCT = "piq-guide";
export const GUIDE_LIMIT = 3; // generations per SSB entry
export const FREE_QUESTIONS = 5;

export type GuideQuestion = { section: string; q: string; why: string; tip: string };
export type Guide = { summary: string; weakSpots: string[]; questions: GuideQuestion[]; direction: string[] };

const services: Record<string, string> = { army: "Indian Army", navy: "Indian Navy", iaf: "Indian Air Force" };

// The PIQ as plain labelled lines, in the order of the real form. Empty answers are left out.
export function piqText(data: Record<string, string>, entry: { service?: string; entry?: string; course?: string; board?: string; ssbDate?: string }) {
  const lines: string[] = [
    `Service: ${services[entry.service ?? ""] ?? "Not given"}`,
    `Entry: ${entry.entry || "Not given"}`,
    `Course: ${entry.course || "Not given"}`,
    `Selection board: ${entry.board || "Not given"}`,
    `SSB date: ${entry.ssbDate || "Not given"}`,
  ];
  for (const s of piqSections) {
    const part: string[] = [];
    for (const f of s.fields ?? []) if (data[f.k]?.trim()) part.push(`${f.label}: ${data[f.k].trim()}`);
    if (s.table) {
      s.table.rows.forEach((row, i) => {
        const cells = s.table!.cols.map((c, j) => [s.table!.head[j + 1], data[cellKey(s.table!.k, i, c)]?.trim()]).filter(([, v]) => v);
        if (cells.length) part.push(`${/^\d+$/.test(row) ? `${s.table!.head[1]} ${row}` : row}: ${cells.map(([h, v]) => `${h} ${v}`).join("; ")}`);
      });
    }
    if (part.length) lines.push(`\n[${s.title}]`, ...part);
  }
  return lines.join("\n").slice(0, 12000);
}

const SYSTEM = `You are an experienced Interviewing Officer (IO) at an Indian Services Selection Board (SSB) and a mentor to defence aspirants.
You receive a candidate's Personal Information Questionnaire (PIQ). Prepare them for the personal interview.

Rules:
- Ask the questions a real IO would ask THIS candidate. Every question must come from a specific PIQ detail (name the place, subject, game, family member, year or gap it comes from). Avoid generic questions unless they are standard openers.
- Cover, where the PIQ allows: opening and rapid-fire, family, education (marks, subjects, gaps, drops), hometown and district facts, hobbies and sports (rules, positions, achievements), NCC and responsibilities, service and entry choice (why this service, why this entry, other options), previous SSB attempts and what changed, and self-awareness (strengths, weaknesses, friends, teachers).
- "why" explains in one sentence what the IO is checking (an Officer Like Quality or a PIQ detail).
- "tip" gives a short pointer on how to prepare or answer honestly. Never write a full model answer.
- weakSpots: missing, vague or inconsistent PIQ entries the candidate must fix or be ready to explain.
- direction: 6-8 concrete actions for the next 30 days, specific to this PIQ.
- Plain English, short sentences, Indian context. Do not invent facts about the candidate.
Reply with JSON only, in this shape:
{"summary": "2-3 sentences", "weakSpots": ["..."], "questions": [{"section": "...", "q": "...", "why": "...", "tip": "..."}], "direction": ["..."]}
Give 45 to 60 questions. Use these section names only: Opening, Family, Education, Hometown, Hobbies and sports, NCC and responsibility, Service and entry, Previous attempts, Self-awareness.`;

const clean = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

function parse(raw: string): Guide | null {
  try {
    const j = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)) as Record<string, unknown>;
    const list = (v: unknown) => (Array.isArray(v) ? v : []);
    const questions = list(j.questions)
      .map((x) => x as Record<string, unknown>)
      .map((x) => ({ section: clean(x.section, 40) || "General", q: clean(x.q, 300), why: clean(x.why, 300), tip: clean(x.tip, 300) }))
      .filter((x) => x.q.length > 8)
      .slice(0, 80);
    if (questions.length < 10) return null;
    return {
      summary: clean(j.summary, 600),
      weakSpots: list(j.weakSpots).map((x) => clean(x, 300)).filter(Boolean).slice(0, 12),
      questions,
      direction: list(j.direction).map((x) => clean(x, 300)).filter(Boolean).slice(0, 10),
    };
  } catch {
    return null;
  }
}

export const aiConfigured = () => Boolean(process.env.GROQ_API_KEY);

// One call to Groq's OpenAI-compatible endpoint. Retries once if the reply is not usable JSON.
export async function generateGuide(piq: string): Promise<Guide> {
  const model = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        temperature: 0.6,
        max_tokens: 16000,
        reasoning_effort: "medium",
        // JSON mode on the first try; if Groq rejects the reply as invalid JSON (400), retry without it and parse ourselves.
        ...(attempt === 0 ? { response_format: { type: "json_object" } } : {}),
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: `Candidate PIQ:\n${piq}` },
        ],
      }),
    });
    if (res.status === 429) throw new Error("BUSY");
    if (!res.ok) {
      console.error("Groq error", res.status, (await res.text()).slice(0, 500));
      if (res.status === 400 && attempt < 2) continue;
      throw new Error(`AI service error (${res.status})`);
    }
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const guide = parse(json.choices?.[0]?.message?.content ?? "");
    if (guide) return guide;
  }
  throw new Error("The AI reply could not be read. Please try again.");
}

// Free users see a spread of questions from different sections, and a taste of the rest.
export function preview(g: Guide): Guide {
  const picked: GuideQuestion[] = [];
  const seen = new Set<string>();
  for (const q of g.questions) if (picked.length < FREE_QUESTIONS && !seen.has(q.section)) { picked.push(q); seen.add(q.section); }
  for (const q of g.questions) if (picked.length < FREE_QUESTIONS && !picked.includes(q)) picked.push(q);
  return { summary: g.summary, weakSpots: g.weakSpots.slice(0, 2), questions: picked.map((q) => ({ ...q, tip: "" })), direction: g.direction.slice(0, 1) };
}
