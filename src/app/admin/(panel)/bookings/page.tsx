import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { listBookings, sourceLabel } from "@/lib/data";
import { fmtRange } from "@/lib/dates";
import { usd } from "@/lib/money";
import { Icon, Avatar, PageHead, Status, PayBar, Empty } from "@/components/AdminUI";

export const dynamic = "force-dynamic";
const TABS = [["upcoming", "Upcoming"], ["action", "Needs action"], ["past", "Past"], ["cancelled", "Cancelled"], ["all", "All"]] as const;

export default async function Bookings({ searchParams }: { searchParams: Promise<{ f?: string; q?: string }> }) {
  await requireStaff();
  const sp = await searchParams;
  const f = TABS.some(([k]) => k === sp.f) ? sp.f! : "upcoming";
  const q = (sp.q ?? "").trim();
  const [rows, ...counts] = await Promise.all([
    listBookings({ filter: f === "all" ? undefined : f, q: q || undefined }),
    ...TABS.map(([k]) => listBookings({ filter: k === "all" ? undefined : k, q: q || undefined }).then((r) => r.length)),
  ]);
  const total = rows.reduce((a, b) => a + b.totalUsd, 0), paid = rows.reduce((a, b) => a + b.paid, 0);
  return (
    <div>
      <PageHead kicker={<><Icon name="list" size={14} />Bookings</>} title={q ? <>Results for “{q}”</> : "All your guests"} sub={q ? `${rows.length} booking${rows.length === 1 ? "" : "s"} found.` : "Every stay in one place: website, WhatsApp, Egypt Knight, Booking.com and Airbnb. Tap a guest to manage the booking."}>
        <Link className="btn btn-navy" href="/admin/bookings/new"><Icon name="plus" size={17} stroke={2.2} />New booking</Link>
      </PageHead>
      <div className="ad-toolbar">
        <div className="ad-seg">{TABS.map(([k, t], i) => <Link key={k} href={`/admin/bookings?f=${k}${q ? `&q=${encodeURIComponent(q)}` : ""}`} className={k === f ? "on" : ""}>{t}<em>{counts[i]}</em></Link>)}</div>
        <span style={{ flex: 1 }} />
        {rows.length ? <span className="small muted">{rows.length} shown · {usd(total)} total · <b style={{ color: "var(--green)" }}>{usd(paid)} paid</b></span> : null}
        {q ? <Link className="btn btn-light btn-sm" href={`/admin/bookings?f=${f}`}><Icon name="x" size={14} />Clear search</Link> : null}
      </div>
      <section className="ad-card flush">
        <div className="ad-rows">
          {rows.map((b) => (
            <Link key={b.id} href={`/admin/bookings/${b.id}`} className="ad-row">
              <Avatar name={b.name} />
              <div className="ad-row-t"><b>{!b.seen ? <span className="ad-new-dot" title="New" /> : null}{b.name}</b><small>{b.ref}{b.phone ? ` · ${b.phone}` : ""}</small></div>
              <div className="ad-row-m"><span>{fmtRange(b.checkIn, b.checkOut)}</span><small>{b.nights} nights · {b.guests} guests · {sourceLabel(b.source)}</small></div>
              <div className="ad-row-s"><Status s={b.status} /></div>
              <div className="ad-money">{usd(b.totalUsd)}<PayBar paid={b.paid} total={b.totalUsd} /><small>{b.paid >= b.totalUsd - 0.005 ? "fully paid" : `${usd(b.paid)} paid`}</small></div>
            </Link>
          ))}
          {!rows.length ? <Empty icon="search" title={q ? "No booking matches that search" : "No bookings here yet"}>{q ? "Try a surname, the booking reference (RN-…) or the last digits of the phone number." : "Bookings from the website and the ones you add yourself will show up here."}</Empty> : null}
        </div>
      </section>
    </div>
  );
}
