// Which paid product opens which "Study Material" topic folder.
// The 30-day plan opens everything: it includes the packs, and also gets the topics no pack covers.
export const PLAN_ID = "plan-30day";

export const packTopics: Record<string, string[]> = {
  "pack-oir": ["OIR"],
  "pack-tat-wat-srt": ["TAT", "WAT", "SRT", "SDT"],
  "pack-gto": ["GTO"],
  "pack-interview": ["Interview"],
};

export const topicLabels: Record<string, string> = { GS: "Army, Navy and Air Force books", PIQ: "PIQ form", SDT: "Self Description (SDT)" };

export const topTopic = (topic: string) => topic.split(" · ")[0] || "General";

export const packFor = (topic: string) => Object.keys(packTopics).find((id) => packTopics[id].some((t) => t.toLowerCase() === topic.toLowerCase()));
