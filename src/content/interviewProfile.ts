// Quick loophole check asked after the PIQ. Follow-ups appear only when an earlier answer makes them relevant,
// so each student answers a different number of questions. Answers are stored in the PIQ data under "ip_" keys.
export type IpQuestion = { k: string; group: string; q: string; hint?: string; options?: string[]; multi?: boolean; show?: (a: Record<string, string>) => boolean };

const yn = ["Yes", "No"];
const picked = (x?: string) => (x ?? "").split(", ").filter(Boolean);
const is = (k: string, ...v: string[]) => (a: Record<string, string>) => picked(a[k]).some((x) => v.includes(x));
const isnt = (k: string, ...v: string[]) => (a: Record<string, string>) => Boolean(a[k]) && !v.includes(a[k]);

// Only the weak points (loopholes) an IO looks for. Normal topics such as friends, teachers and subjects
// are left to the AI, which asks them from the PIQ itself.
const list: IpQuestion[] = [
  { k: "ip_now", group: "You now", q: "What are you doing at present?", hint: "Choose all that apply.", multi: true, options: ["Studying", "Working", "Only preparing", "Other"] },
  { k: "ip_job", group: "You now", q: "Where do you work, and since when?", show: is("ip_now", "Working") },
  { k: "ip_serving", group: "You now", q: "Are you serving in the Armed Forces or CAPF?", hint: "Soldier, sailor, airman, or CAPF / police personnel.", options: ["No", "Yes, Army", "Yes, Navy", "Yes, Air Force", "Yes, CAPF / police"] },
  { k: "ip_servDetail", group: "You now", q: "Your rank, trade or branch, and years of service", show: isnt("ip_serving", "No") },
  { k: "ip_servCO", group: "You now", q: "Does your unit / CO know and support your SSB?", options: ["Yes", "No", "Partly"], show: isnt("ip_serving", "No") },
  { k: "ip_jobLeave", group: "You now", q: "Does your employer know you are at the SSB?", options: ["Yes", "No"], show: is("ip_now", "Working") },
  { k: "ip_stream", group: "You now", q: "Your stream of study", options: ["Science (PCM)", "Science (PCB)", "Engineering", "Commerce", "Arts / Humanities", "Other"] },
  { k: "ip_gap", group: "Studies", q: "Any gap year, drop or break in studies?", options: yn },
  { k: "ip_gapWhy", group: "Studies", q: "When, and why?", show: is("ip_gap", "Yes") },
  { k: "ip_backlog", group: "Studies", q: "Any backlog, failed subject or big fall in marks?", options: yn },
  { k: "ip_backlogWhat", group: "Studies", q: "Which one, and is it cleared?", show: is("ip_backlog", "Yes") },
  { k: "ip_switch", group: "Studies", q: "Did you change stream, course or college midway?", options: yn },
  { k: "ip_exams", group: "Choices", q: "Are you preparing for or have you written other exams?", options: yn },
  { k: "ip_examsWhich", group: "Choices", q: "Which ones?", hint: "For example UPSC, SSC, state police, CAPF, GATE, NEET.", show: is("ip_exams", "Yes") },
  { k: "ip_backup", group: "Choices", q: "Your backup plan if not recommended", hint: "Choose all that apply.", multi: true, options: ["Another govt exam / job", "Private job", "Family business / farming", "Higher studies", "No backup, only forces"] },
  { k: "ip_otherSvc", group: "Choices", q: "Would you join the other two services if offered?", options: ["Yes", "No", "Depends"] },
  { k: "ip_attempts", group: "Choices", q: "SSB attempts before this one", options: ["None", "1", "2", "3 or more"] },
  { k: "ip_lastResult", group: "Choices", q: "Result of your last attempt", options: ["Screened out", "Conference out", "Recommended, medically out", "Recommended, not in merit"], show: isnt("ip_attempts", "None") },
  { k: "ip_family", group: "Family", q: "Does your family support your decision to join?", options: ["Fully", "Partly", "No"] },
  { k: "ip_money", group: "Family", q: "Has your family faced a financial crisis?", options: yn },
  { k: "ip_onlySon", group: "Family", q: "Are you the only son / only earning hope of the family?", options: yn },
  { k: "ip_rel", group: "Personal", q: "Are you in a relationship?", options: ["Yes", "No", "Prefer not to say"] },
  { k: "ip_relSupport", group: "Personal", q: "Does your partner know and support your decision?", options: ["Yes", "No", "Not discussed"], show: is("ip_rel", "Yes") },
  { k: "ip_habits", group: "Personal", q: "Do you smoke or drink?", options: ["Never", "Occasionally", "Regularly"] },
  { k: "ip_social", group: "Personal", q: "Time on social media per day", options: ["Under 1 hour", "1-3 hours", "More than 3 hours"] },
  { k: "ip_news", group: "Personal", q: "How often do you read the news?", options: ["Daily", "Sometimes", "Rarely"] },
  { k: "ip_quit", group: "Personal", q: "Did you leave any team, club, NCC or course midway?", options: yn },
  { k: "ip_discipline", group: "Personal", q: "Any disciplinary action, suspension or police case ever?", options: yn },
  { k: "ip_disciplineWhat", group: "Personal", q: "What happened, briefly?", show: is("ip_discipline", "Yes") },
  { k: "ip_run", group: "Fitness", q: "Can you run 2.4 km in under 10 minutes?", options: ["Yes", "No", "Not sure"] },
  { k: "ip_swim", group: "Fitness", q: "Can you swim?", options: yn },
  { k: "ip_medical", group: "Fitness", q: "Any medical issue or past medical rejection?", options: yn },
];

export const ipQuestions = list;
export const ipVisible = (a: Record<string, string>) => ipQuestions.filter((q) => !q.show || q.show(a));
export const ipComplete = (a: Record<string, string>) => ipVisible(a).every((q) => a[q.k]?.trim());
export const ipText = (a: Record<string, string>) =>
  ipVisible(a).filter((q) => a[q.k]?.trim()).map((q) => `${q.q}: ${a[q.k].trim()}`).join("\n");
