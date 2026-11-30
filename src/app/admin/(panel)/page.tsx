import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { all, one } from "@/lib/db";
import { bookingsBetween, blocksBetween, toArrange, toBooking } from "@/lib/data";
import { getSettings } from "@/lib/settings";
import { isHolding } from "@/lib/availability";
import { addDays, eachNight, fmtDay, fmtRange, todayInEgypt, nightsBetween, monthName, weekday } from "@/lib/dates";
import { usd } from "@/lib/money";
import { waLink } from "@/lib/wa";
import { WaIcon } from "@/components/ui";
import { Icon, Avatar, Card, Stat, Ring, Status, Pill, Empty, Flash } from "@/components/AdminUI";
import { setStatus } from "./actions";

export const dynamic = "force-dynamic";

export default async function Today({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const s = await requireStaff();
  const { denied } = await searchParams;
  const owner = s.role === "OWNER";
  const today = todayInEgypt();
  const mStart = today.slice(0, 8) + "01";
  const [y, mo] = today.split("-").map(Number);
  const mEnd = new Date(Date.UTC(y, mo, 1)).toISOString().slice(0, 10);
  const daysInMonth = nightsBetween(mStart, mEnd);
  const now = Date.now();
  const stripEnd = addDays(today, 14);

  const nowRows = await all(`SELECT b.*, (SELECT COALESCE(SUM(amount_usd),0) FROM payments p WHERE p.booking_id = b.id AND p.status='CONFIRMED') AS paid FROM bookings b
    WHERE b.status IN ('CONFIRMED','CHECKED_IN','RECEIPT_SENT') AND ((b.check_in <= ? AND b.check_out > ?) OR b.check_out = ? OR b.check_in = ?) ORDER BY b.check_in`, [today, today, today, today]);
  const nextRow = await one(`SELECT * FROM bookings WHERE status IN ('CONFIRMED','RECEIPT_SENT') AND check_in > ? ORDER BY check_in LIMIT 1`, [today]);
  const withPaid = (r: Record<string, unknown>) => ({ ...toBooking(r), paid: Number(r.paid ?? 0) });
  const staying = nowRows.map(withPaid).find((b) => b.checkIn <= today && b.checkOut > today);
  const leaving = nowRows.map(withPaid).find((b) => b.checkOut === today && b.id !== staying?.id);
  const arrivingToday = nowRows.map(withPaid).find((b) => b.checkIn === today && b.id !== staying?.id);
  const next = nextRow ? toBooking(nextRow) : null;
  const [st, monthStays, stripStays, stripBlocks, arrange, actionRows, recentRows, extrasRow, moneyRow, upcoming] = await Promise.all([
    getSettings(), bookingsBetween(mStart, mEnd), bookingsBetween(today, stripEnd), blocksBetween(today, stripEnd), toArrange(10),
    all("SELECT * FROM bookings WHERE status IN ('REQUEST','AWAITING_DEPOSIT','RECEIPT_SENT') ORDER BY created_at DESC LIMIT 20"),
    all("SELECT * FROM bookings ORDER BY created_at DESC LIMIT 5"),
    one<{ t: number; c: number; cost: number }>(`SELECT COALESCE(SUM(i.line_usd),0) AS t, COUNT(*) AS c, COALESCE(SUM(i.cost_usd),0) AS cost FROM booking_items i JOIN bookings b ON b.id = i.booking_id
      WHERE i.date >= ? AND i.date < ? AND i.status != 'CANCELLED' AND b.status IN ('CONFIRMED','CHECKED_IN','COMPLETED','RECEIPT_SENT')`, [mStart, mEnd]),
    one<{ t: number }>("SELECT COALESCE(SUM(amount_usd),0) AS t FROM payments WHERE status = 'CONFIRMED' AND created_at >= ?", [Date.parse(mStart + "T00:00:00+02:00")]),
    all(`SELECT b.*, (SELECT COALESCE(SUM(amount_usd),0) FROM payments p WHERE p.booking_id = b.id AND p.status='CONFIRMED') AS paid FROM bookings b
      WHERE b.check_in <= ? AND b.check_out >= ? AND b.status IN ('CONFIRMED','CHECKED_IN','RECEIPT_SENT') ORDER BY b.check_in`, [addDays(today, 7), today]),
  ]);

  let nights = 0;
  for (const b of monthStays) if (isHolding(b, now)) nights += eachNight(b.checkIn, b.checkOut).filter((d) => d >= mStart && d < mEnd).length;
  const pct = daysInMonth ? (nights / daysInMonth) * 100 : 0;
  const action = actionRows.map(toBooking).filter((b) => isHolding(b, now) || b.status === "RECEIPT_SENT");
  const recent = recentRows.map(toBooking);
  const arrivals = upcoming.map((r) => ({ ...toBooking(r), paid: Number(r.paid) })).filter((b) => b.checkIn >= today);
  const departures = upcoming.map(toBooking).filter((b) => b.checkOut >= today && b.checkOut <= addDays(today, 7) && b.status === "CHECKED_IN");
  const hour = Number(new Date().toLocaleString("en-GB", { timeZone: "Africa/Cairo", hour: "numeric", hour12: false }));
  const first = (s.name || "").split(" ")[0];
  const extras = Number(extrasRow?.t ?? 0), cost = Number(extrasRow?.cost ?? 0);
  const liveStrip = stripStays.filter((b) => isHolding(b, now));
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i));
  const receipts = action.filter((b) => b.status === "RECEIPT_SENT").length;

  const summary: string[] = [];
  if (action.length) summary.push(`<b>${action.length}</b> booking${action.length === 1 ? " needs" : "s need"} you${receipts ? ` (${receipts} receipt${receipts === 1 ? "" : "s"} to check)` : ""}`);
  if (arrivals.length) summary.push(`<b>${arrivals.length}</b> arriving this week`);
  if (arrange.length) summary.push(`<b>${arrange.length}</b> experience${arrange.length === 1 ? "" : "s"} to arrange`);
  const line = summary.length ? summary.join(" · ") + "." : "Everything is calm. No requests, receipts or arrivals waiting.";

  return (
    <div>
      {denied ? <Flash m="Only the owner can open that page." bad /> : null}
      <section className="ad-hello">
        <img src="/photos/feluccas.webp" alt="" />
        <small>{weekday(today)} {fmtDay(today).replace(/^\w+ /, "")} {y} · Aswan</small>
        <h1>{hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"}{first ? <>, <i>{first}</i></> : null}.</h1>
        <p dangerouslySetInnerHTML={{ __html: line }} />
        <div className="ad-hello-a">
          <Link className="btn btn-gold" href="/admin/bookings/new"><Icon name="plus" size={17} stroke={2.2} />New booking</Link>
          {action.length ? <Link className="btn btn-glass" href="/admin/bookings?f=action"><Icon name="alert" size={17} />Review {action.length}</Link> : null}
          <Link className="btn btn-glass" href="/admin/calendar"><Icon name="calendar" size={17} />Calendar</Link>
        </div>
      </section>


      <section className={`ad-now ${staying ? "busy" : ""}`}>
        <div className="ad-now-h"><span className={`ad-live ${staying ? "on" : ""}`}><i />{staying ? "Occupied now" : "Empty tonight"}</span><span className="ad-now-t">{weekday(today)} {fmtDay(today).replace(/^\w+ /, "")}</span></div>
        {staying ? (() => {
          const night = nightsBetween(staying.checkIn, today) + 1, left = nightsBetween(today, staying.checkOut), due = Math.round((staying.totalUsd - staying.paid) * 100) / 100;
          return (
            <div className="ad-now-b">
              <Avatar name={staying.name} size={56} />
              <div className="ad-now-who">
                <Link href={`/admin/bookings/${staying.id}`}><b>{staying.name}</b></Link>
                <small>{staying.ref} · {staying.guests} guest{staying.guests === 1 ? "" : "s"}{staying.country ? ` · ${staying.country}` : ""}</small>
                <div className="ad-now-bar"><i style={{ width: `${(night / staying.nights) * 100}%` }} /></div>
                <small>Night <b>{night}</b> of {staying.nights} · leaves <b>{left === 1 ? "tomorrow" : fmtDay(staying.checkOut)}</b> by {st.checkOutTime}</small>
              </div>
              <div className="ad-now-side">
                {staying.status !== "CHECKED_IN" ? <Pill tone="amber">Not checked in yet</Pill> : <Status s={staying.status} />}
                {due > 0 ? <Pill tone="amber">{usd(due)} to collect</Pill> : <Pill tone="green">Paid</Pill>}
              </div>
              <div className="ad-now-a">
                {staying.phone ? <a className="btn btn-wa btn-sm" href={waLink(staying.phone, `Hi ${staying.name.split(" ")[0]}! `)} target="_blank" rel="noopener"><WaIcon size={14} />WhatsApp</a> : null}
                {staying.phone ? <a className="btn btn-light btn-sm" href={`tel:${staying.phone.replace(/[^\d+]/g, "")}`}><Icon name="phone" size={14} />Call</a> : null}
                {staying.status !== "CHECKED_IN" ? <form action={setStatus}><input type="hidden" name="id" value={staying.id} /><input type="hidden" name="status" value="CHECKED_IN" /><button className="btn btn-navy btn-sm" type="submit"><Icon name="bed" size={14} />Mark checked in</button></form>
                  : <form action={setStatus}><input type="hidden" name="id" value={staying.id} /><input type="hidden" name="status" value="COMPLETED" /><button className="btn btn-light btn-sm" type="submit"><Icon name="out" size={14} />Check out{left > 1 ? " early" : ""}</button></form>}
                <Link className="btn btn-light btn-sm" href={`/admin/bookings/${staying.id}`}>Open booking</Link>
              </div>
            </div>
          );
        })() : (
          <div className="ad-now-b">
            <span className="ad-now-empty"><Icon name="bed" size={26} /></span>
            <div className="ad-now-who"><b>Nobody is staying tonight</b>
              <small>{next ? <>Next guest: <Link href={`/admin/bookings/${next.id}`}><b>{next.name}</b></Link> arrives {fmtDay(next.checkIn)} ({nightsBetween(today, next.checkIn) === 1 ? "tomorrow" : `in ${nightsBetween(today, next.checkIn)} days`}) · {next.guests} guests</> : "No upcoming confirmed stays yet."}</small>
            </div>
            <div className="ad-now-a"><Link className="btn btn-light btn-sm" href="/admin/calendar"><Icon name="calendar" size={14} />Calendar</Link><Link className="btn btn-navy btn-sm" href="/admin/bookings/new"><Icon name="plus" size={14} />Add a booking</Link></div>
          </div>
        )}
        {leaving || arrivingToday ? (
          <div className="ad-now-today">
            {leaving ? <div><Icon name="out" size={15} /><span><b>{leaving.name}</b> checks out today by {st.checkOutTime}{leaving.totalUsd - leaving.paid > 0 ? ` · collect ${usd(leaving.totalUsd - leaving.paid)}` : ""}</span>
              {leaving.status === "CHECKED_IN" ? <form action={setStatus}><input type="hidden" name="id" value={leaving.id} /><input type="hidden" name="status" value="COMPLETED" /><button className="btn btn-light btn-sm" type="submit">Mark checked out</button></form> : null}</div> : null}
            {arrivingToday ? <div><Icon name="flag" size={15} /><span><b>{arrivingToday.name}</b> arrives today from {st.checkInTime}{arrivingToday.arrival ? ` · ${arrivingToday.arrival}` : ""}</span>{arrivingToday.status !== "CHECKED_IN" ? <form action={setStatus}><input type="hidden" name="id" value={arrivingToday.id} /><input type="hidden" name="status" value="CHECKED_IN" /><button className="btn btn-navy btn-sm" type="submit">Mark checked in</button></form> : null}<Link className="btn btn-light btn-sm" href={`/admin/bookings/${arrivingToday.id}`}>Open</Link></div> : null}
          </div>
        ) : null}
      </section>

      <div className="ad-stats">
        <Stat icon="bed" label={`Booked · ${monthName(mo - 1)}`} value={`${nights}/${daysInMonth}`} note={`${daysInMonth - nights} nights free`}><Ring pct={pct} size={54} /></Stat>
        <Stat icon="alert" tone={action.length ? "amber" : "green"} label="Need your action" value={action.length} note={action.length ? "requests & receipts" : "all clear"} />
        <Stat icon="spark" label={`Experiences · ${monthName(mo - 1)}`} value={usd(extras)} note={`${Number(extrasRow?.c ?? 0)} booked${owner ? ` · margin ${usd(extras - cost)}` : ""}`} />
        <Stat icon="wallet" tone="green" label={`Money in · ${monthName(mo - 1)}`} value={usd(Number(moneyRow?.t ?? 0))} note="confirmed payments" />
      </div>

      <Card className="mt24" title="Next 14 days" icon="calendar" aside={<div className="ad-legend"><span><i style={{ background: "var(--navy)" }} />Booked</span><span><i style={{ background: "var(--gold)" }} />Held</span><span><i style={{ background: "#C9BFB1" }} />Blocked</span><span><i style={{ background: "var(--green)", borderRadius: "50%", width: 8, height: 8 }} />Arrival</span></div>}>
        <div className="ad-strip">
          {days.map((d) => {
            const b = liveStrip.find((x) => x.checkIn <= d && d < x.checkOut);
            const blk = stripBlocks.some((k) => k.from <= d && d < k.to);
            const cls = b ? (["CONFIRMED", "CHECKED_IN"].includes(b.status) ? "full" : "held") : blk ? "blocked" : "";
            const arr = liveStrip.some((x) => x.checkIn === d);
            return (
              <Link key={d} href={b ? `/admin/bookings/${b.id}` : `/admin/calendar?m=${d.slice(0, 7)}`} className={`ad-day ${cls} ${d === today ? "today" : ""} ${arr ? "in" : ""}`} title={b ? `${b.name} · ${b.ref}` : blk ? "Blocked" : "Free"}>
                <small>{d === today ? "Today" : weekday(d).slice(0, 3)}</small><b>{Number(d.slice(8))}</b><i />
              </Link>
            );
          })}
        </div>
      </Card>

      <div className="ad-grid mt24">
        <div className="ad-col">
          <Card title="Needs your action" icon="alert" pad={false} aside={<Link className="link small" href="/admin/bookings?f=action">See all</Link>}>
            {action.length ? (
              <div className="ad-rows">{action.map((b) => (
                <Link key={b.id} href={`/admin/bookings/${b.id}`} className="ad-row">
                  <Avatar name={b.name} />
                  <div className="ad-row-t"><b>{!b.seen ? <span className="ad-new-dot" title="New" /> : null}{b.name}</b><small>{b.ref} · {b.guests} guests</small></div>
                  <div className="ad-row-m"><span>{fmtRange(b.checkIn, b.checkOut)}</span><small>{b.nights} nights</small></div>
                  <div className="ad-row-s"><Status s={b.status} /></div>
                  <div className="ad-money">{usd(b.totalUsd)}<small>{b.status === "RECEIPT_SENT" ? "check receipt" : "deposit " + usd(b.depositUsd)}</small></div>
                </Link>))}
              </div>
            ) : <Empty icon="check" title="Nothing waiting">New website bookings and uploaded receipts show up here.</Empty>}
          </Card>

          <Card title="Arriving this week" icon="flag" aside={departures.length ? <span>Leaving: {departures.map((b) => `${b.name.split(" ")[0]} (${fmtDay(b.checkOut)})`).join(", ")}</span> : null}>
            {arrivals.length ? arrivals.map((b) => (
              <div key={b.id} className="ad-arr">
                <div className="ad-arr-d" style={{ flex: "none" }}><small>{weekday(b.checkIn).slice(0, 3)}</small><b>{Number(b.checkIn.slice(8))}</b></div>
                <div><Link href={`/admin/bookings/${b.id}`} style={{ textDecoration: "none" }}><b>{b.name}</b></Link><small>{b.arrival || "Arrival time not given"} · {b.nights} nights · {b.guests} guests</small></div>
                {b.totalUsd - b.paid > 0 ? <Pill tone="amber">{usd(b.totalUsd - b.paid)} to collect</Pill> : <Pill tone="green">Paid</Pill>}
                {b.phone ? <a className="btn btn-wa btn-sm" href={waLink(b.phone, `Hi ${b.name.split(" ")[0]}! Looking forward to welcoming you to Aswan on ${fmtDay(b.checkIn)}.`)} target="_blank" rel="noopener" aria-label={`WhatsApp ${b.name}`}><WaIcon size={15} /></a> : null}
              </div>
            )) : <Empty icon="flag" title="No arrivals in the next 7 days" />}
          </Card>

          <Card title="Latest bookings" icon="list" pad={false} aside={<Link className="link small" href="/admin/bookings?f=all">All bookings</Link>}>
            <div className="ad-rows">{recent.map((b) => (
              <Link key={b.id} href={`/admin/bookings/${b.id}`} className="ad-row">
                <Avatar name={b.name} size={36} />
                <div className="ad-row-t"><b>{b.name}</b><small>{b.ref} · booked {new Date(b.createdAt).toLocaleDateString("en-GB", { timeZone: "Africa/Cairo", day: "numeric", month: "short" })}</small></div>
                <div className="ad-row-m"><span>{fmtRange(b.checkIn, b.checkOut)}</span><small>{b.guests} guests</small></div>
                <div className="ad-row-s"><Status s={b.status} /></div>
                <Icon name="right" size={18} className="ad-chev" />
              </Link>))}
              {!recent.length ? <Empty title="No bookings yet">They'll appear here as soon as the first guest books.</Empty> : null}
            </div>
          </Card>
        </div>

        <div className="ad-col ad-sticky">
          <Card title="To arrange" icon="spark" aside={<span>next 10 days</span>}>
            {arrange.length ? arrange.map((i) => (
              <div key={i.id} className="ad-task">
                <div className="ad-task-d"><small>{weekday(i.date).slice(0, 3)}</small><b>{Number(i.date.slice(8))}</b></div>
                <div>
                  <b>{i.title}{i.unit === "PERSON" ? ` × ${i.qty}` : ""}</b>
                  <p>{i.time ? `${i.time} · ` : ""}{i.guest} ({i.ref}) · {i.partner || "no partner chosen"}</p>
                  <div className="ad-task-a">
                    {i.partnerPhone ? <a className="btn btn-wa btn-sm" href={waLink(i.partnerPhone, `Hi ${i.partner}, booking for ${fmtDay(i.date)}${i.time ? ` at ${i.time}` : ""}: ${i.title}${i.unit === "PERSON" ? ` for ${i.qty} people` : ""}. Guest: ${i.guest}. Pickup at The Royal Nile Residence.${i.title.toLowerCase().includes("pickup") && i.arrival ? ` Arrival: ${i.arrival}.` : ""} Can you confirm?`)} target="_blank" rel="noopener"><WaIcon size={14} />Message {i.partner.split(" ")[0]}</a> : null}
                    <Link className="btn btn-light btn-sm" href={`/admin/bookings/${i.bookingId}`}>Open booking</Link>
                  </div>
                </div>
              </div>
            )) : <Empty icon="check" title="Everything is arranged" />}
          </Card>

          <Card title="Good to know" icon="book">
            <div className="ad-tip"><Icon name="money" size={17} /><span>Prices in pounds use <b>1 USD = {st.rates.EGP} EGP</b>. {owner ? <Link className="link" href="/admin/settings#rates">Update rate</Link> : null}</span></div>
            <div className="ad-tip"><Icon name="clock" size={17} /><span>Unpaid bookings are held for <b>{st.holdHours} hours</b>, then the dates free up automatically.</span></div>
            <div className="ad-tip"><Icon name="globe" size={17} /><span>Share your booking link: <b>theroyalnile.com/book</b></span></div>
          </Card>
        </div>
      </div>
    </div>
  );
}
