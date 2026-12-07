// Quick interview profile asked after the PIQ. Follow-ups appear only when an earlier answer makes them relevant,
// so each student answers a different number of questions. Answers are stored in the PIQ data under "ip_" keys.
export type IpQuestion = { k: string; group: string; q: string; hint?: string; options?: string[]; show?: (a: Record<string, string>) => boolean };

const yn = ["Yes", "No"];
const is = (k: string, ...v: string[]) => (a: Record<string, string>) => v.includes(a[k]);
const isnt = (k: string, ...v: string[]) => (a: Record<string, string>) => Boolean(a[k]) && !v.includes(a[k]);

const list: Omit<IpQuestion, "k">[] = [
  // Now
  { group: "You now", q: "What are you doing at present?", options: ["Studying", "Working", "Only preparing", "Other"] },
  { group: "You now", q: "Where do you work and what is your role?", show: is("ip_1", "Working") },
  { group: "You now", q: "Your stream of study", options: ["Science (PCM)", "Science (PCB)", "Engineering", "Commerce", "Arts / Humanities", "Other"] },
  { group: "You now", q: "Favourite subject, and why?", hint: "One line is enough." },
  { group: "You now", q: "Subject you liked least, and why?" },
  { group: "You now", q: "Favourite teacher and what you learnt from them" },
  // Gaps and bottlenecks
  { group: "Gaps and setbacks", q: "Any gap year, drop or break in studies?", options: yn },
  { group: "Gaps and setbacks", q: "What did you do in the gap, and why did it happen?", show: is("ip_7", "Yes") },
  { group: "Gaps and setbacks", q: "Any backlog, failed subject or big fall in marks?", options: yn },
  { group: "Gaps and setbacks", q: "Which one, and what happened?", show: is("ip_9", "Yes") },
  { group: "Gaps and setbacks", q: "Your biggest failure so far" },
  { group: "Gaps and setbacks", q: "Your biggest achievement so far" },
  // Choices
  { group: "Your choice", q: "Why this service and not the other two?", hint: "Army, Navy or Air Force: your real reason." },
  { group: "Your choice", q: "Would you join the other two services if offered?", options: ["Yes", "No", "Depends"] },
  { group: "Your choice", q: "Are you preparing for or have you written any other exams?", options: yn },
  { group: "Your choice", q: "Which exams (for example UPSC, SSC, state police, CAPF, GATE, jobs)?", show: is("ip_15", "Yes") },
  { group: "Your choice", q: "What will you do if you are not recommended this time?", hint: "Your honest backup plan." },
  { group: "Your choice", q: "Why should the board recommend you?" },
  { group: "Your choice", q: "SSB attempts before this one", options: ["None", "1", "2", "3 or more"] },
  { group: "Your choice", q: "What do you think went wrong last time, and what have you changed?", show: isnt("ip_19", "None") },
  // Family
  { group: "Family", q: "Anyone in your family or relatives in the forces?", options: yn },
  { group: "Family", q: "Who, which service and rank?", show: is("ip_21", "Yes") },
  { group: "Family", q: "Does your family support your decision to join?", options: ["Fully", "Partly", "No"] },
  { group: "Family", q: "What are their concerns, and how are you handling them?", show: is("ip_23", "Partly", "No") },
  { group: "Family", q: "Are you the only son / only earning hope of the family?", options: yn },
  // Friends and relationships
  { group: "Friends", q: "Name your best friend and what they do" },
  { group: "Friends", q: "Three words your friends would use for you" },
  { group: "Friends", q: "Have you had a serious fight or fall-out with a friend?", options: yn },
  { group: "Friends", q: "What happened and how did it end?", show: is("ip_28", "Yes") },
  { group: "Friends", q: "Are you in a relationship?", options: ["Yes", "No", "Prefer not to say"] },
  { group: "Friends", q: "Does your partner know and support your decision to join?", options: ["Yes", "No", "Not discussed"], show: is("ip_30", "Yes") },
  // Habits and fitness
  { group: "Habits", q: "Do you smoke or drink?", options: ["Never", "Occasionally", "Regularly"] },
  { group: "Habits", q: "Newspaper or news reading", options: ["Daily", "Sometimes", "Rarely"] },
  { group: "Habits", q: "Which newspaper or source?", show: is("ip_33", "Daily", "Sometimes") },
  { group: "Habits", q: "Time on social media per day", options: ["Under 1 hour", "1-3 hours", "More than 3 hours"] },
  { group: "Habits", q: "Can you run 2.4 km in under 10 minutes?", options: ["Yes", "No", "Not sure"] },
  { group: "Habits", q: "Can you swim?", options: yn },
  { group: "Habits", q: "Someone you admire (role model), and why" },
];

export const ipQuestions: IpQuestion[] = list.map((x, i) => ({ ...x, k: `ip_${i + 1}` }));
export const ipVisible = (a: Record<string, string>) => ipQuestions.filter((q) => !q.show || q.show(a));
export const ipComplete = (a: Record<string, string>) => ipVisible(a).every((q) => a[q.k]?.trim());
export const ipText = (a: Record<string, string>) =>
  ipVisible(a).filter((q) => a[q.k]?.trim()).map((q) => `${q.q}: ${a[q.k].trim()}`).join("\n");
