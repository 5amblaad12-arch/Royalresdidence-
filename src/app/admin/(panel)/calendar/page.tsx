import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { bookingsBetween, blocksBetween } from "@/lib/data";
import { isHolding } from "@/lib/availability";
import { addDays, monthName, todayInEgypt, fmtDay, eachNight, nightsBetween } from "@/lib/dates";
import { Icon, PageHead, Card, Empty, Flash } from "@/components/AdminUI";
import { addBlock, deleteBlock } from "../actions";

export const dynamic = "force-dynamic";
const COLOR: Record<string, string> = { CONFIRMED: "#3C161A", CHECKED_IN: "#2F7D64", COMPLETED: "#B59A94", RECEIPT_SENT: "#6B4FA0", AWAITING_DEPOSIT: "#8B6D38", REQUEST: "#B8925A" };

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ m?: string; e?: string }> }) {
  await requireStaff();
  const sp = await searchParams;
  const today = todayInEgypt();
  const m = /^\d{4}-\d{2}$/.test(sp.m ?? "") ? sp.m! : today.slice(0, 7);
  const [y, mo] = m.split("-").map(Number);
  const start = `${m}-01`;
  const end = new Date(Date.UTC(y, mo, 1)).toISOString().slice(0, 10);
  const prev = new Date(Date.UTC(y, mo - 2, 1)).toISOString().slice(0, 7);
  const next = end.slice(0, 7);
  const lead = (new Date(start + "T00:00:00Z").getUTCDay() + 6) % 7;
  const gridStart = addDays(start, -lead);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const [stays, blocks] = await Promise.all([bookingsBetween(cells[0], addDays(cells[41], 1)), blocksBetween(cells[0], addDays(cells[41], 1))]);
  const now = Date.now();
  const live = stays.filter((b) => isHolding(b, now));
  const inMonth = (d: string) => d >= start && d < end;
  const booked = new Set<string>(); for (const b of live) for (const d of eachNight(b.checkIn, b.checkOut)) if (inMonth(d)) booked.add(d);
  const blockedN = new Set<string>(); for (const k of blocks) for (const d of eachNight(k.from, k.to)) if (inMonth(d) && !booked.has(d)) blockedN.add(d);
  const days = nightsBetween(start, end);
  const arrivals = live.filter((b) => inMonth(b.checkIn)).length;
  return (
    <div>
      <Flash m={sp.e ? 'Check the dates — "to" must be after "from".' : undefined} bad />
      <PageHead kicker={<><Icon name="calendar" size={14} />Calendar</>} title={<>{monthName(mo - 1)} <span className="muted">{y}</span></>} sub={`${booked.size} of ${days} nights booked (${Math.round((booked.size / days) * 100)}%) · ${arrivals} arrival${arrivals === 1 ? "" : "s"} · ${blockedN.size} blocked`}>
        <div className="ad-seg">
          <Link href={`/admin/calendar?m=${prev}`} aria-label="Previous month"><Icon name="left" size={16} /></Link>
          <Link href="/admin/calendar" className={m === today.slice(0, 7) ? "on" : ""}>Today</Link>
          <Link href={`/admin/calendar?m=${next}`} aria-label="Next month"><Icon name="right" size={16} /></Link>
        </div>
      </PageHead>
      <div className="ad-legend" style={{ marginBottom: 12 }}>{[["#3C161A", "Confirmed"], ["#2F7D64", "Checked in"], ["#6B4FA0", "Receipt to check"], ["#8B6D38", "Held — waiting for deposit"], ["#C9BFB1", "Blocked"]].map(([c, t]) => <span key={t}><i style={{ background: c }} />{t}</span>)}</div>
      <div className="ad-cal">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="ad-cal-h">{d}</div>)}
        {cells.map((d, idx) => {
          const night = live.filter((b) => b.checkIn <= d && d < b.checkOut);
          const outs = live.filter((b) => b.checkOut === d && !night.some((x) => x.id === b.id));
          const blk = blocks.filter((k) => k.from <= d && d < k.to);
          const monday = idx % 7 === 0;
          return (
            <div key={d} className={`ad-cal-d ${!inMonth(d) ? "off" : ""} ${d === today ? "today" : ""} ${d < today ? "past" : ""}`}>
              <b>{Number(d.slice(8))}</b>
              {night.map((b) => {
                const s = b.checkIn === d, e = addDays(d, 1) === b.checkOut;
                return <Link key={b.id} className={`ad-ev ${s ? "s" : ""} ${e ? "e" : ""} ${!s && !monday ? "mid" : ""}`} href={`/admin/bookings/${b.id}`} style={{ background: COLOR[b.status] ?? "#777" }} title={`${b.name} · ${b.ref} · ${fmtDay(b.checkIn)} → ${fmtDay(b.checkOut)}`}>{b.name}</Link>;
              })}
              {blk.map((k) => <span key={k.id} className={`ad-ev ${k.from === d ? "s" : ""} ${addDays(d, 1) === k.to ? "e" : ""}`} style={{ background: "#C9BFB1", color: "#4A3B3A" }}>{k.reason || "Blocked"}</span>)}
              {outs.map((b) => <span key={`o${b.id}`} className="ad-out">↩ {b.name.split(" ")[0]} leaves</span>)}
            </div>
          );
        })}
      </div>

      <div className="ad-2 mt24">
        <Card title="Block dates" icon="x">
          <p className="small muted" style={{ marginTop: -6, marginBottom: 14 }}>For maintenance, family use, or bookings you take elsewhere. The website won't sell these nights.</p>
          <form action={addBlock} className="ad-fields">
            <input type="hidden" name="m" value={m} />
            <label className="field"><span>First night blocked</span><input type="date" name="from" required /></label>
            <label className="field"><span>Free again from</span><input type="date" name="to" required /></label>
            <label className="field wide"><span>Reason</span><input name="reason" placeholder="e.g. Maintenance" /></label>
            <div className="wide"><button className="btn btn-navy btn-sm" type="submit"><Icon name="x" size={14} />Block these dates</button></div>
          </form>
        </Card>
        <Card title="Blocked dates" icon="calendar">
          {blocks.length ? blocks.map((k) => (
            <form key={k.id} action={deleteBlock} className="ad-line">
              <input type="hidden" name="bid" value={k.id} /><input type="hidden" name="m" value={m} />
              <span className="ad-line-i"><Icon name="x" size={16} /></span>
              <div className="ad-line-t"><b>{fmtDay(k.from)} → {fmtDay(k.to)}</b><small>{k.reason || "Blocked"}</small></div>
              <button className="btn btn-light btn-sm" type="submit">Unblock</button>
            </form>
          )) : <Empty icon="check" title="Nothing blocked in this view" />}
        </Card>
      </div>
    </div>
  );
}
