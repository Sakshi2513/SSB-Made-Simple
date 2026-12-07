// Built-in product catalogue. Prices here are the defaults: anything edited in /admin > Products
// (Firestore collection `products`) overrides these, both on the site and on the payment server.
export type Product = {
  id: string;
  name: string;
  price: number; // rupees
  type: "plan" | "pack" | "book";
  durationDays: number; // 0 = lifetime
  includes: string[]; // product ids unlocked together with this one
  features: string[];
  accent: string;
  order: number;
  active: boolean;
};

export const packIds = ["pack-oir", "pack-tat-wat-srt", "pack-gto", "pack-interview"];
export const bookIds = ["book-army", "book-navy", "book-airforce"];

export const builtinProducts: Product[] = [
  {
    id: "plan-30day",
    name: "30-Day SSB Action Plan",
    price: 999,
    type: "plan",
    durationDays: 90,
    includes: [...packIds, ...bookIds, "piq-guide"],
    features: ["All 8 SSB tasks, decoded", "40+ hands-on drills", "220+ interview questions", "Day-0 document checklist", "Every premium pack, all three service books and AI interview questions included"],
    accent: "#ffd21f",
    order: 0,
    active: true,
  },
  { id: "pack-oir", name: "OIR Practice Pack", price: 299, type: "pack", durationDays: 0, includes: [], features: ["2,000 OIR questions", "Timed practice sets", "Answer explanations"], accent: "#3b9cff", order: 1, active: true },
  { id: "pack-tat-wat-srt", name: "TAT + WAT + SRT Mega Pack", price: 499, type: "pack", durationDays: 0, includes: [], features: ["200 TAT images", "Word and situation banks", "Answer frameworks"], accent: "#ffd21f", order: 2, active: true },
  { id: "pack-gto", name: "GTO Preparation Pack", price: 699, type: "pack", durationDays: 0, includes: [], features: ["GTO drills", "Task-by-task strategies", "Lecturette topic bank"], accent: "#4a7a2e", order: 3, active: true },
  { id: "pack-interview", name: "Interview Master Pack", price: 599, type: "pack", durationDays: 0, includes: [], features: ["Interview framework", "220+ interview questions", "30-story personal bank"], accent: "#ff8f1f", order: 4, active: true },
  { id: "book-army", name: "Indian Army: Complete Guide", price: 59, type: "book", durationDays: 90, includes: [], features: ["60 pages", "Updated till Dec 2026", "Role, ranks, commands, equipment, interview Q&A"], accent: "#9bd45a", order: 10, active: true },
  { id: "book-navy", name: "Indian Navy: Complete Guide", price: 59, type: "book", durationDays: 90, includes: [], features: ["30 pages", "Updated till Dec 2026", "Organisation, ships, ranks, interview Q&A"], accent: "#6db4ff", order: 11, active: true },
  { id: "book-airforce", name: "Indian Air Force: Complete Guide", price: 59, type: "book", durationDays: 90, includes: [], features: ["52 pages", "Updated till Dec 2026", "Commands, aircraft, ranks, interview Q&A"], accent: "#ffd21f", order: 12, active: true },
  { id: "piq-guide", name: "AI Interview Questions (from your PIQ)", price: 99, type: "book", durationDays: 90, includes: [], features: ["60+ questions from your own PIQ, with the IO's follow-ups", "Rapid-fire CIQs, SWOT, general awareness and consistency checks", "OLQ tested and how to prepare each answer", "All your SSB entries, PDF download"], accent: "#1c4cb0", order: 14, active: true },
  { id: "bundle-books", name: "All 3 Service Guides", price: 149, type: "book", durationDays: 90, includes: bookIds, features: ["Army, Navy and Air Force guides", "142 pages in total", "Updated till Dec 2026"], accent: "#ff8f1f", order: 13, active: true },
];

export const getBuiltinProduct = (id: string) => builtinProducts.find((p) => p.id === id);
