// The details every user must give. Used by the form (browser) and the download check (server).
export const requiredDetails = ["name", "phone", "targetExam", "city", "state", "dob"] as const;

export const hasBasicDetails = (d: object | undefined) => requiredDetails.every((k) => String((d as Record<string, unknown> | undefined)?.[k] ?? "").trim() !== "");

// Returns the 10-digit Indian mobile number, or "" when it is not valid.
export function validPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? digits : "";
}
