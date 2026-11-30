// For Egypt Knight Tours (signed requests only): book the residence for one of their guests, and list those bookings.
import { readLinked } from "@/lib/link";
import { createPartnerBooking, listPartnerBookings, STATUS_LABEL } from "@/lib/data";
import { notify } from "@/lib/emails";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const r = await readLinked(req); if (!r.ok) return r.res;
  const list = await listPartnerBookings();
  return Response.json({ bookings: list.map((b) => ({ ref: b.ref, checkIn: b.checkIn, checkOut: b.checkOut, nights: b.nights, guests: b.guests, name: b.name, status: b.status, statusLabel: STATUS_LABEL[b.status] ?? b.status, totalUsd: b.totalUsd, paidUsd: b.paid, partnerRef: b.partnerRef })) });
}

export async function POST(req: Request) {
  const r = await readLinked(req); if (!r.ok) return r.res;
  const x = r.body;
  const res = await createPartnerBooking({ checkIn: String(x.checkIn ?? ""), checkOut: String(x.checkOut ?? ""), guests: Number(x.guests), name: String(x.name ?? ""), phone: String(x.phone ?? ""),
    email: String(x.email ?? ""), notes: String(x.notes ?? ""), partnerRef: String(x.partnerRef ?? ""), staffName: String(x.staffName ?? "") });
  if (!res.ok) return Response.json({ error: res.error }, { status: 400 });
  const b = res.booking;
  await notify("a_egypt_knight", b.id);
  return Response.json({ ok: true, ref: b.ref, status: b.status, statusLabel: STATUS_LABEL[b.status], nights: b.nights, totalUsd: b.totalUsd });
}
