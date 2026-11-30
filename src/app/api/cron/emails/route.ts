// Timed emails (hold reminders, arrival details, review requests, the owner's morning summary).
// Vercel runs this every morning (vercel.json). With CRON_SECRET set in Vercel, only Vercel can call it.
import { sweep } from "@/lib/emails";
import { allow, clientIp } from "@/lib/notify";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const secret = (process.env.CRON_SECRET ?? "").trim();
  if (secret) {
    if (req.headers.get("authorization") !== `Bearer ${secret}`) return Response.json({ error: "Not allowed" }, { status: 401 });
  } else if (!(await allow(`cron:${clientIp(req.headers)}`, 6, 3600_000))) {
    return Response.json({ error: "Too many requests" }, { status: 429 });
  }
  const sent = await sweep();
  return Response.json({ ok: true, sent });
}
