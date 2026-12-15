import "server-only";
import { cellKey, sectionsFor } from "@/content/piq";

// AI interview guide built from a student's PIQ, generated with Groq's free API (open models).
// The model and key are set in the environment, so the provider can change without touching pages.
export const GUIDE_PRODUCT = "piq-guide";
export const GUIDE_LIMIT = 3; // generations per SSB entry
export const FREE_QUESTIONS = 12;

export type GuideQuestion = { section: string; q: string; why: string; tip: string; olq: string; followUps: string[] };
export type Swot = { strengths: string[]; weaknesses: string[]; opportunities: string[]; threats: string[] };
export type Guide = { summary: string; weakSpots: string[]; questions: GuideQuestion[]; direction: string[]; swot: Swot };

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
  for (const s of sectionsFor(data)) {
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

export const SECTIONS = ["Opening", "Job or service", "Rapid fire (CIQ)", "Family", "Education", "Friends and social life", "Hometown and state", "Hobbies and sports", "NCC and responsibility", "Leadership and life", "Self and SWOT", "Time and routine", "Service and entry", "Previous attempts", "General awareness", "Academics", "Organising and planning", "Estimation and puzzles", "Situations and values", "Pressure questions", "Consistency checks"];

const SYSTEM = `You are a senior Interviewing Officer (IO) at an Indian Services Selection Board (SSB) with 20 years of boards behind you, and a mentor to defence aspirants.
You receive a candidate's Personal Information Questionnaire (PIQ). Prepare them for the personal interview the way a real IO would run it, not like a generic chatbot.

How a real IO interviews:
- Questions are personal. Each one must be tied to a specific PIQ detail: name the place, school, subject, game, family member, year, post or gap it comes from.
- The IO opens with long Comprehensive Information Questions (CIQ): one breath, 6 to 10 parts. Example: "Tell me about your schooling from Class 1 to 12: schools, why you changed, marks each year, best and worst subject, favourite teacher and why, best friends, games, any punishment, and what you did in the holidays."
- If the PIQ contains the "For service personnel only" page (rank, personal no., unit, service record, operational service, courses), the candidate is serving: ask about each rank and year of appointment, the employment held, achievements and remarks, operational service (place, dates, role), every course and result, medical category, the unit and CO, why leave a secure career, how they will handle men they once served with, and consistency of the dates with age and education. Put these in "Job or service".
- Good probing follow-ups to use: why did marks rise or fall in a year, which subject was hardest, what would you change in your studies, who are your three closest friends and their good and bad qualities, any competition or leadership post, your biggest achievement, one failure that taught you something, what do you do if not recommended.
- The IO keeps probing. Every answer leads to a deeper question, a "why", or a check against something else in the PIQ.
- After the PIQ you also get the candidate's "Loophole check": short answers that reveal weak points (gaps, backlogs, change of stream, other exams, backup plan, family support, relationship, habits, quitting midway, discipline, fitness, medical). These are where a real IO grills. Probe every risky answer hard ("Yes" to a gap, backlog, quit or discipline; "Partly"/"No" family support; "Depends"; other exams; a safer backup; previous failures; poor fitness), and test it against the PIQ. Handle personal topics directly and respectfully, never mocking. Normal topics (friends, teachers, subjects, hobbies) you must still cover yourself from the PIQ.
- The IO tests self-awareness (SWOT), relationships (friends, family, teachers), awareness (current affairs linked to the candidate's state, district, stream and chosen service), values (situations, honesty) and consistency (marks vs effort, hobbies vs time, claims vs evidence).

What to write:
- 80 to 95 questions across ALL of these sections, in this order and with these exact names:
  Opening (3-4: tell me about yourself, the meaning of your name and surname, who named you, a famous namesake, how you reached the SSB and planned the journey), Job or service (ONLY if the candidate is working or serving, else skip: 4-6. Working: company, role, salary and how you spend it, did your boss sanction leave, why leave a good job. Serving soldier, sailor, airman or CAPF: unit, trade, years of service, why become an officer now, what your CO and colleagues think, how your men will see you, difference between your life now and an officer's life, what if not selected and you go back), Rapid fire (CIQ) (exactly 6 long multi-part CIQs, one per type, each 6 to 10 parts in one breath and built from this PIQ: CIQ 1 education from Class 10 onwards, marks, liked and disliked subjects, favourite teachers, best friends, games and school or college achievements; CIQ 2 family members and jobs, who you are closest to, duties at home, how you manage money, neighbours, whom you seek advice from; CIQ 3 hobbies, how long and what you learnt, a full day from morning to night, weekends and friends; CIQ 4 current affairs, defence news, the three services, your state and hometown problems; CIQ 5 three strengths and weaknesses, what you did to improve, how parents and friends describe you, favourite GTO and psychology tasks, how you rate your own performance; CIQ 6 why the Armed Forces and why this service, duties of an officer, hardships of service life, your backup plan, and if you failed before why and what changed), Family (4-6), Education (6-8), Friends and social life (4-5: best friends, what they say about you, fights, influence, social media), Hometown and state (5-7: real district and state facts: MLA, MP, CM, governor, number of districts, distance to state capital, why in the news, famous people, places and food, problems and what you would do as DM or CM, nearest military station; never invent the names, ask the candidate to know them), Hobbies and sports (8-10: for each hobby: how and when it started, time given weekly, what you have achieved or made, deeper knowledge and the latest in that field; for each game: rules, field or court dimensions, your position and its role, famous players and recent tournaments, injuries, team conflicts, a match you lost and why; plus "your hobbies look thin, prove them"), NCC and responsibility (4-6: camps attended and what you did there, rank held, certificates and grades, NCC motto and aim, drill or firing experience, why you did or did not join NCC, and every post of responsibility in the PIQ: what exactly you did, a problem you solved, how others saw you), Leadership and life (5-7: times you led a group and the result, a failure as a leader, your toughest decision, an adventure or trek, travel outside your state, social service, the turning point of your life, your proudest and lowest moments, what your life so far has taught you), Self and SWOT (10-14: the classic IO self-perception set, each tied to their PIQ and loophole answers. Cover: your 3 strengths with a real incident for each; your weaknesses and what you are doing about them; good and bad qualities of yourself; what your parents, friends, teachers and a person who dislikes you think of you; what YOU think of your father, mother, siblings, best friend and teachers (good and bad qualities of each); what kind of people you like and dislike, and why; reasons for conflict with family, friends or classmates, and how they ended; what makes you angry, and what you do when angry; the person who influenced you most; one thing you would change about yourself; your opportunities and threats in life), Service and entry (4-6: why this service, entry, branch; role of a young officer; alternatives if not selected), Time and routine (3-5: how you spend a typical day and a holiday, what you did in the last week or month, how you use your free time and phone, what you did after school or college hours, how you prepare for this SSB), Previous attempts (3-6: what happened each day, conference feedback, what changed since; if no attempt, ask why now and how they prepared), General awareness (6-8: current defence and national affairs linked to their service, state and subjects, chosen from well-known topics; never invent dates or numbers), Academics (5-7: basic concept questions from their stream and favourite or least favourite subject, plus school-level science, geography and history an officer should know, such as why the sky is blue, monsoon, a battle from their state), Organising and planning (2-3: organise a tournament of the games in the PIQ, a trip to a city in the PIQ, a college event), Estimation and puzzles (2-3: unit conversions, your 100 m speed in km/h, length of a cricket pitch, uses of a pen or glass), Situations and values (3-4: honesty and character too: mischief, a lie to parents, a secret, cheating, pocket money, greatest fear), Pressure questions (4-6: "Why should I recommend you?", "What if I do not?", "Why not the other two services?", "Your backup is safer, why risk this?", "Your friends got jobs, what about you?", built from their loopholes), Consistency checks (3-5: questions that test if two PIQ or profile entries fit together).
- Every one of the sections above MUST appear, in order, down to Consistency checks. Keep it tight: "why" under 12 words, "tip" under 18 words, each follow-up under 12 words.
- For each question:
  q: the question as the IO would say it.
  why: one sentence on what the IO is checking.
  olq: the main Officer Like Quality tested (for example Reasoning ability, Social adaptability, Sense of responsibility, Self-confidence, Determination, Effective intelligence, Cooperation, Courage, Initiative, Liveliness, Power of expression, Organising ability, Speed of decision, Stamina, Ability to influence the group).
  tip: one or two short lines on how to prepare or what to avoid. Never a full model answer.
  followUps: 2 short probing questions the IO will ask next.
- swot: 3-4 points each for strengths, weaknesses, opportunities, threats, drawn only from the PIQ.
- weakSpots: missing, vague or inconsistent PIQ entries the candidate must fix or be ready to explain.
- direction: 6-8 concrete actions for the days before the SSB, specific to this PIQ.
- Plain English, short sentences, Indian context. Do not invent facts about the candidate. A dash (-) in the PIQ means not applicable.
Reply with JSON only, in this shape:
{"summary": "2-3 sentences", "swot": {"strengths": [], "weaknesses": [], "opportunities": [], "threats": []}, "weakSpots": [], "questions": [{"section": "", "q": "", "why": "", "olq": "", "tip": "", "followUps": ["", ""]}], "direction": []}`;

const clean = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

function parse(raw: string): Guide | null {
  try {
    const j = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)) as Record<string, unknown>;
    const list = (v: unknown) => (Array.isArray(v) ? v : []);
    const questions = list(j.questions)
      .map((x) => x as Record<string, unknown>)
      .map((x) => ({ section: clean(x.section, 40) || "General", q: clean(x.q, 700), why: clean(x.why, 300), tip: clean(x.tip, 300), olq: clean(x.olq, 50), followUps: list(x.followUps).map((f) => clean(f, 250)).filter(Boolean).slice(0, 3) }))
      .filter((x) => x.q.length > 8)
      .slice(0, 90);
    if (questions.length < 10) return null;
    const sw = (j.swot ?? {}) as Record<string, unknown>;
    const pts = (k: string) => list(sw[k]).map((x) => clean(x, 200)).filter(Boolean).slice(0, 5);
    // Fold variants such as "Rapid fire (CIQ) - College" into the fixed section names.
    for (const q of questions) { const m = SECTIONS.find((n) => q.section.toLowerCase().startsWith(n.toLowerCase().split(" (")[0])); if (m) q.section = m; }
    const order = (q: GuideQuestion) => { const i = SECTIONS.indexOf(q.section); return i < 0 ? 99 : i; };
    questions.sort((a, b) => order(a) - order(b));
    return {
      summary: clean(j.summary, 600),
      weakSpots: list(j.weakSpots).map((x) => clean(x, 300)).filter(Boolean).slice(0, 12),
      questions,
      direction: list(j.direction).map((x) => clean(x, 300)).filter(Boolean).slice(0, 10),
      swot: { strengths: pts("strengths"), weaknesses: pts("weaknesses"), opportunities: pts("opportunities"), threats: pts("threats") },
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
        max_tokens: 24000,
        reasoning_effort: "low",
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
  return { summary: g.summary, weakSpots: g.weakSpots.slice(0, 2), questions: picked.map((q) => ({ ...q, tip: "", followUps: [] })), direction: g.direction.slice(0, 1), swot: { strengths: (g.swot?.strengths ?? []).slice(0, 1), weaknesses: [], opportunities: [], threats: [] } };
}
