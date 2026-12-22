import { loadSettings, REQUEST_RUPEES, saveSettings, usageReport } from "@/lib/chatLimits";
import { ownedProducts } from "@/lib/premiumAccess";

export const maxDuration = 30;

async function admin(req: Request) {
  const a = await ownedProducts(req);
  if (a instanceof Response) return a;
  return a.admin ? null : Response.json({ error: "Admins only." }, { status: 403 });
}

const hdr = { "Cache-Control": "private, no-store" };

// GET: the switch, today's cap, and how much Sherpa has been used. POST {on?, cap?}: change the switch or the daily cap.
export async function GET(req: Request) {
  const no = await admin(req);
  if (no) return no;
  const [settings, report] = await Promise.all([loadSettings(), usageReport()]);
  return Response.json({ settings, ...report, rupees: REQUEST_RUPEES }, { headers: hdr });
}

export async function POST(req: Request) {
  const no = await admin(req);
  if (no) return no;
  const b = (await req.json().catch(() => ({}))) as { on?: unknown; cap?: unknown };
  const cap = b.cap === undefined ? undefined : Math.floor(Number(b.cap));
  if (cap !== undefined && !(cap >= 1 && cap <= 100000)) return Response.json({ error: "The daily cap must be between 1 and 100000." }, { status: 400 });
  await saveSettings({ on: typeof b.on === "boolean" ? b.on : undefined, cap });
  return Response.json({ ok: true, settings: await loadSettings() }, { headers: hdr });
}
