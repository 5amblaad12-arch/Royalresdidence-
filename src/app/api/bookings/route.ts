import { createWebsiteBooking } from "@/lib/data";
import { allow, clientIp } from "@/lib/notify";
import { notify } from "@/lib/emails";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return Response.json({ error: "Bad request." }, { status: 400 }); }
  // Bots fill the hidden "website" field; pretend all is well and do nothing.
  if (typeof body.website === "string" && body.website.trim()) return Response.json({ error: "Please message us on WhatsApp to book." }, { status: 400 });
  const ip = clientIp(req.headers);
  if (!(await allow(`book:${ip}`, 6, 3600_000))) return Response.json({ error: "Too many bookings from this connection. Please message us on WhatsApp." }, { status: 429 });

  const r = await createWebsiteBooking({
    checkIn: String(body.checkIn ?? ""), checkOut: String(body.checkOut ?? ""), guests: Number(body.guests),
    extras: Array.isArray(body.extras) ? (body.extras as { experienceId: number; date: string; qty?: number }[]) : [],
    name: String(body.name ?? ""), email: String(body.email ?? ""), phone: String(body.phone ?? ""), country: String(body.country ?? ""),
    arrival: String(body.arrival ?? ""), notes: String(body.notes ?? ""), payMethod: String(body.payMethod ?? ""), currency: String(body.currency ?? "USD"),
  }, ip);
  if (!r.ok) return Response.json({ error: r.error }, { status: 400 });

  // Emails: alert the owner, and tell the guest what happens next. Never blocks the booking.
  await notify("a_new", r.booking.id);
  await notify(r.booking.status === "REQUEST" ? "g_request" : "g_received", r.booking.id);

  return Response.json({ ok: true, token: r.token, ref: r.ref });
}
