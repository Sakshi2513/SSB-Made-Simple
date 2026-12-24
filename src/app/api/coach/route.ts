import { logError } from "@/lib/errorLog";
import { limited, tooMany } from "@/lib/rateLimit";
import { ownedProducts } from "@/lib/premiumAccess";
import { clearCoach, todayCoach } from "@/lib/coach";

export const maxDuration = 30;

const hdr = { "Cache-Control": "private, no-store" };
const fail = (error: string, status: number) => Response.json({ error }, { status, headers: hdr });

// GET: today's tasks with Sherpa, how yesterday went, and the one thing Sherpa wants the student to fix.
export async function GET(req: Request) {
  const access = await ownedProducts(req);
  if (access instanceof Response) return access;
  if (tooMany(`coach:${access.uid}`, 30)) return limited();
  try {
    return Response.json(await todayCoach(access.uid, access.owned.size > 0, access.admin), { headers: hdr });
  } catch (e) {
    await logError("Sherpa coach", e);
    return fail("Could not load today's plan.", 502);
  }
}

// POST {clear: true}: forget everything Sherpa has noted about this student.
export async function POST(req: Request) {
  const access = await ownedProducts(req);
  if (access instanceof Response) return access;
  if (tooMany(`coach:${access.uid}`, 30)) return limited();
  const b = (await req.json().catch(() => ({}))) as { clear?: unknown };
  if (b.clear !== true) return fail("Nothing to do.", 400);
  try {
    await clearCoach(access.uid);
    return Response.json({ ok: true }, { headers: hdr });
  } catch (e) {
    await logError("Sherpa coach clear", e);
    return fail("Could not clear Sherpa's notes.", 502);
  }
}
