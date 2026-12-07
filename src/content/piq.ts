// The Personal Information Questionnaire (DIPR 107-A layout), described as data so the
// form, the printable copy and the progress bar all stay in step.
export type Field = { k: string; label: string; tip?: string; ex?: string; type?: "text" | "date" | "select" | "area"; options?: string[] };
export type Table = { k: string; head: string[]; cols: string[]; rows: string[] };
export type Section = { id: string; no: string; title: string; fields?: Field[]; table?: Table; tip?: string };

const yesNo = ["Yes", "No"];
const rows = (n: number) => Array.from({ length: n }, (_, i) => String(i + 1));

export const piqSections: Section[] = [
  {
    id: "personal", no: "2-3", title: "Name",
    fields: [
      { k: "name", ex: "FIRST NAME MIDDLE NAME SURNAME", label: "Name in CAPITALS", tip: "Exactly as on your matriculation certificate." },
      { k: "father", ex: "Father's full name", label: "Father's name" },
    ],
  },
  {
    id: "residence", no: "4", title: "Residence",
    tip: "Write place, district and state. Know the population and a few facts about each place.",
    fields: [
      { k: "resMax", ex: "Town, District, State (Population)", label: "Place of maximum residence (with approx. population)", type: "area" },
      { k: "resPresent", ex: "Town, District, State (Population)", label: "Present residence (with approx. population)", type: "area" },
      { k: "resPermanent", ex: "Town, District, State (Population)", label: "Permanent residence (with approx. population)", type: "area" },
      { k: "districtHq", label: "Is it a district headquarters?", type: "select", options: yesNo },
    ],
  },
  {
    id: "background", no: "5", title: "Background",
    fields: [
      { k: "stateDistrict", ex: "State, District", label: "State and district" },
      { k: "religion", ex: "Your religion", label: "Religion" },
      { k: "category", label: "SC / ST / OBC, if any", type: "select", options: ["None", "SC", "ST", "OBC"] },
      { k: "motherTongue", ex: "Your mother tongue", label: "Mother tongue" },
      { k: "dob", label: "Date of birth", type: "date" },
      { k: "marital", label: "Marital status", type: "select", options: ["Single", "Married", "Widower"] },
    ],
  },
  {
    id: "family", no: "6", title: "Family",
    tip: "Be accurate. The Interviewing Officer often asks about each family member.",
    fields: [
      { k: "parentsAlive", label: "Are your parents alive?", type: "select", options: yesNo },
      { k: "ageAtDeath", ex: "Age in years (Father / Mother)", label: "If not, your age at the time of their death" },
    ],
    table: {
      k: "family", head: ["Particulars", "Education", "Occupation", "Monthly income"], cols: ["edu", "job", "income"],
      rows: ["Father", "Mother", "Guardian", "Elder brother / sister 1", "Elder brother / sister 2", "Younger brother / sister 1", "Younger brother / sister 2"],
    },
  },
  {
    id: "education", no: "7", title: "Education",
    tip: "Marks, years and institutions must match your certificates. Be ready to explain any gap or fall in marks.",
    table: {
      k: "edu", head: ["Qualification", "Institution", "Board / University", "Year", "Div. and marks %", "Medium", "Boarder / Day scholar", "Outstanding achievement"],
      cols: ["school", "board", "year", "marks", "medium", "stay", "award"],
      rows: ["Matric / Hr. Sec.", "10+2 or equivalent", "Graduation", "Post-graduation / Professional"],
    },
  },
  {
    id: "physical", no: "8-9", title: "Age, height and occupation",
    fields: [
      { k: "age", ex: "Years and months", label: "Age (years and months)" },
      { k: "height", ex: "Height in metres (0.00)", label: "Height (in metres)" },
      { k: "weight", ex: "Weight in kg", label: "Weight (in kg)" },
      { k: "occupation", ex: "Occupation, monthly income (or NIL)", label: "Present occupation and personal monthly income, if any" },
    ],
  },
  {
    id: "ncc", no: "10", title: "NCC training",
    fields: [
      { k: "ncc", label: "NCC training?", type: "select", options: yesNo },
      { k: "nccTotal", ex: "Duration in years / months", label: "Total training (duration)" },
      { k: "nccWing", ex: "Army / Navy / Air", label: "Wing" },
      { k: "nccDivision", ex: "Junior / Senior division", label: "Division" },
      { k: "nccCert", ex: "A / B / C certificate", label: "Certificate obtained" },
    ],
  },
  {
    id: "sports", no: "11 (a)", title: "Games and sports",
    tip: "List only games you really play. Expect questions on rules, positions and your best moment.",
    table: { k: "sport", head: ["No.", "Game / sport", "Duration", "Represented (school, college...)", "Outstanding achievement"], cols: ["name", "duration", "level", "award"], rows: rows(4) },
  },
  {
    id: "activities", no: "11 (b-d)", title: "Hobbies, activities and responsibility",
    fields: [
      { k: "hobbies", ex: "Hobby 1, Hobby 2, Hobby 3", label: "Hobbies / interests", type: "area", tip: "Choose ones you can talk about in depth." },
      { k: "posts", ex: "Post held (where, when)", label: "Positions of responsibility held (NCC, scouting, sports, other)", type: "area", tip: "Class monitor, captain, event organiser and similar all count." },
    ],
    table: { k: "extra", head: ["No.", "Activity group", "Duration", "Outstanding achievement"], cols: ["name", "duration", "award"], rows: rows(3) },
  },
  {
    id: "service", no: "12-13", title: "Commission and service",
    fields: [
      { k: "commission", label: "Nature of commission", type: "select", options: ["Permanent", "Short Service"] },
      { k: "serviceChoice", ex: "1st choice, 2nd choice, 3rd choice", label: "Choice of service (in order)", tip: "Know why you chose this order." },
      { k: "chances", ex: "Army __, Navy __, Air Force __", label: "Chances already availed in all three services" },
    ],
  },
  {
    id: "previous", no: "14", title: "Previous interviews",
    tip: "Declare every earlier attempt. Boards have records.",
    table: { k: "prev", head: ["No.", "Type of entry", "SSB no. and place", "Date", "Chest / batch no."], cols: ["entry", "board", "date", "chest"], rows: rows(5) },
  },
];

export const entryTypes = ["NDA", "CDS", "AFCAT", "SSC Tech", "TGC", "TES", "NCC Special Entry", "JAG", "ACC", "Territorial Army"];
export const results = ["Awaiting", "Screened out", "Conference out", "Recommended", "Merit in", "Merit out", "Medically unfit"];

export const cellKey = (table: string, row: number, col: string) => `${table}_${row}_${col}`;

// Fields that most candidates legitimately leave blank do not count against progress.
const optional = new Set(["ageAtDeath", "nccTotal", "nccWing", "nccDivision", "nccCert"]);

function needed(): string[] {
  const need: string[] = [];
  for (const s of piqSections) for (const f of s.fields ?? []) if (!optional.has(f.k)) need.push(f.k);
  need.push(cellKey("family", 0, "job"), cellKey("family", 1, "job"), cellKey("edu", 0, "school"), cellKey("edu", 0, "marks"), cellKey("edu", 1, "school"), cellKey("edu", 1, "marks"), cellKey("sport", 0, "name"));
  return need;
}

export function piqProgress(data: Record<string, string>): number {
  const need = needed();
  return Math.round((need.filter((k) => data[k]?.trim()).length / need.length) * 100);
}

// Text fields still blank (selects are left for the student to choose).
const selects = new Set(piqSections.flatMap((s) => (s.fields ?? []).filter((f) => f.type === "select" || f.type === "date").map((f) => f.k)));
export const blankFields = (data: Record<string, string>) => needed().filter((k) => !data[k]?.trim() && !selects.has(k));

// Fields that do not apply get a dash automatically.
export function autoDash(data: Record<string, string>): Record<string, string> {
  const d = { ...data };
  const dash = (k: string) => { if (!d[k]?.trim()) d[k] = "-"; };
  if (d.parentsAlive === "Yes") dash("ageAtDeath");
  if (d.ncc === "No") ["nccTotal", "nccWing", "nccDivision", "nccCert"].forEach(dash);
  return d;
}

// One task a day for the 30 days before the SSB date.
export const dayPlan = [
  "Complete your PIQ", "Understand the five days of SSB", "Practise OIR: verbal", "Practise OIR: non-verbal", "Write 2 PPDT stories",
  "Narrate a PPDT story aloud", "Write 3 TAT stories", "WAT: 60 words", "SRT: 30 situations", "Write your self-description",
  "Revise your PIQ and prepare family questions", "Education questions from your PIQ", "Current affairs: national", "Current affairs: international", "Defence knowledge: ranks and commands",
  "Group discussion practice", "Lecturette: 3 topics", "GTO tasks: learn the rules", "Full psychology mock test", "Review your mock answers",
  "Hobbies and sports questions", "Interview: rapid-fire questions", "Mock interview", "Physical fitness check", "PPDT and TAT timed practice",
  "WAT and SRT timed practice", "Revise current affairs", "Collect documents and call letter", "Pack, plan travel and rest", "Light revision and sleep well",
];
