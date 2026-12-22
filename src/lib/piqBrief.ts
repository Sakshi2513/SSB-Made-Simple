import "server-only";
import { adminDb } from "@/lib/firebaseAdmin";
import { cellKey, sectionsFor } from "@/content/piq";
import { ipQuestions } from "@/content/interviewProfile";

// What the mock interview may know about a student: the parts of the PIQ an Interviewing Officer really probes.
// Left out on purpose: name, parents' names, date of birth, religion, category, mother tongue, marital status,
// height, weight, every income, service numbers, unit address, and the private loophole answers (relationships,
// habits, discipline, medical, family money).
const skipField = new Set(["name", "father", "dob", "religion", "category", "motherTongue", "marital", "height", "weight", "svcBatch", "svcPersonalNo", "svcUnit", "svcMedical"]);
const skipCol = new Set(["income"]);
const keepIp = new Set(["ip_now", "ip_job", "ip_stream", "ip_gap", "ip_gapWhy", "ip_backlog", "ip_backlogWhat", "ip_switch", "ip_exams", "ip_examsWhich", "ip_backup", "ip_otherSvc", "ip_attempts", "ip_lastResult", "ip_family", "ip_onlySon", "ip_quit", "ip_run", "ip_swim", "ip_serving", "ip_servDetail"]);
const ok = (v?: string) => Boolean(v && v.trim() && v.trim() !== "-");

// The PIQ copy for the student's nearest SSB (or the master form), as plain text. Empty if there is too little.
export async function piqBrief(uid: string): Promise<string> {
  let data: Record<string, string> = {};
  let entry = "";
  try {
    const db = adminDb();
    data = ((await db.collection("piq").doc(uid).get()).data()?.data as Record<string, string>) ?? {};
    const at = (await db.collection("piq").doc(uid).collection("attempts").get()).docs.map((d) => d.data()).filter((a) => a.data && Object.keys(a.data).length);
    const today = new Date().toISOString().slice(0, 10);
    const up = at.filter((a) => String(a.ssbDate ?? "") >= today).sort((a, b) => String(a.ssbDate).localeCompare(String(b.ssbDate)));
    const pick = up[0] ?? at.sort((a, b) => String(b.ssbDate ?? "").localeCompare(String(a.ssbDate ?? "")))[0];
    if (pick) {
      data = { ...data, ...(pick.data as Record<string, string>) };
      entry = [pick.entry, pick.service].filter(Boolean).join(", ");
    }
  } catch {
    return "";
  }

  return renderBrief(data, entry);
}

// Pure, so it can be checked without the database.
export function renderBrief(data: Record<string, string>, entry: string): string {
  const lines: string[] = [];
  if (entry) lines.push(`Entry: ${entry}`);
  for (const s of sectionsFor(data)) {
    if (s.id === "personal") continue;
    for (const f of s.fields ?? []) if (!skipField.has(f.k) && ok(data[f.k])) lines.push(`${f.label}: ${data[f.k].trim()}`);
    const t = s.table;
    if (!t) continue;
    t.rows.forEach((row, i) => {
      const cells = t.cols.map((c, j) => (skipCol.has(c) || !ok(data[cellKey(t.k, i, c)]) ? "" : `${t.head[j + 1]}: ${data[cellKey(t.k, i, c)].trim()}`)).filter(Boolean);
      if (cells.length) lines.push(`${/^\d+$/.test(row) ? `${s.title} ${row}` : row}: ${cells.join("; ")}`);
    });
  }
  for (const q of ipQuestions) if (keepIp.has(q.k) && ok(data[q.k])) lines.push(`${q.q} ${data[q.k].trim()}`);
  return lines.length >= 6 ? lines.join("\n").slice(0, 4000) : "";
}
