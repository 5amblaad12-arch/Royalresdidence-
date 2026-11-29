import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { listPartnerBookings, listSentRequests, STATUS_LABEL } from "@/lib/data";
import { ekReady, ekRequests, ekUrl } from "@/lib/egyptknight";
import { fmtRange } from "@/lib/dates";
import { usd } from "@/lib/money";
import { Icon, PageHead, Card, Status, Pill, Empty, Avatar } from "@/components/AdminUI";

export const dynamic = "force-dynamic";

export default async function EgyptKnightPage() {
  await requireStaff();
  const ready = ekReady();
  const [incoming, sent] = await Promise.all([listPartnerBookings(), listSentRequests()]);
  const live = ready ? await ekRequests(sent.map((x) => x.ref)) : null;
  const byRef = new Map((live?.ok ? live.data.requests : []).map((r) => [r.ref, r]));
  return (
    <div>
      <PageHead kicker={<><Icon name="link" size={14} />Partner link</>} title="Egypt Knight Tours" sub="Two separate businesses, linked. Egypt Knight can book the residence from its admin; you can book Egypt Knight tours for your guests from any booking.">
        {ready ? <a className="btn btn-light" href={`${ekUrl().replace(/\/$/, "")}/admin/corporate`} target="_blank" rel="noopener"><Icon name="ext" size={16} />Open Egypt Knight admin</a> : null}
      </PageHead>
      <div className={`ad-status ${ready ? "ok" : "bad"}`} style={{ marginBottom: 20 }}>
        <span className="ad-ico" style={ready ? { background: "var(--green-bg)", color: "var(--green)" } : { background: "var(--red-bg)", color: "var(--red)" }}><Icon name={ready ? "check" : "alert"} size={17} /></span>
        <div>{ready ? <><b>Connected</b><small>Bookings and tour requests move between the two sites automatically. Each side only sees its own records.</small></> : <><b>Not connected yet</b><small>In Vercel add <b>LINK_SECRET</b> (the same long random text on both sites) and <b>EGYPT_KNIGHT_URL</b>, then redeploy.</small></>}</div>
      </div>
      <div className="ad-col">
        <Card title="Booked by Egypt Knight" icon="bed" pad={false} aside={<span>Their guests staying with you · price per night is in Settings</span>}>
          <div className="ad-rows">
            {incoming.map((b) => (
              <Link key={b.id} href={`/admin/bookings/${b.id}`} className="ad-row">
                <Avatar name={b.name} />
                <div className="ad-row-t"><b>{b.name}</b><small>{b.ref}{b.partnerRef ? ` · their order ${b.partnerRef}` : ""}</small></div>
                <div className="ad-row-m"><span>{fmtRange(b.checkIn, b.checkOut)}</span><small>{b.guests} guests</small></div>
                <div className="ad-row-s"><Status s={b.status} /></div>
                <div className="ad-money">{usd(b.totalUsd)}<small>{usd(b.paid)} paid</small></div>
              </Link>))}
            {!incoming.length ? <Empty icon="bed" title="No bookings from Egypt Knight yet" /> : null}
          </div>
        </Card>
        <Card title="Sent to Egypt Knight" icon="send" pad={false} aside={<span>Tours you booked with them, with their live status</span>}>
          <div className="ad-rows">
            {sent.map((x) => { const r = byRef.get(x.ref); return (
              <Link key={x.id} href={`/admin/bookings/${x.bookingId}`} className="ad-row">
                <span className="ad-line-i"><Icon name="link" size={16} /></span>
                <div className="ad-row-t"><b>{x.summary}</b><small>{x.ref} · {new Date(x.createdAt).toLocaleDateString("en-GB", { timeZone: "Africa/Cairo", day: "numeric", month: "short" })}</small></div>
                <div className="ad-row-m"><span>{x.guest}</span><small>{x.bookingRef}</small></div>
                <div className="ad-row-s">{r ? <Pill tone={r.status === "CONFIRMED" ? "green" : r.status === "CANCELLED" ? "red" : r.status === "COMPLETED" ? "grey" : "amber"}>{r.statusLabel}</Pill> : <Pill>{live && !live.ok ? "Unavailable" : "—"}</Pill>}</div>
                <div className="ad-money">{r && r.priceTotal > 0 ? `${r.currency} ${r.priceTotal.toLocaleString("en-US")}` : "—"}<small>their price</small></div>
              </Link>); })}
            {!sent.length ? <Empty icon="send" title="Nothing sent yet">Open a booking and use “Book a tour or service with Egypt Knight”.</Empty> : null}
          </div>
          {live && !live.ok ? <p className="small" style={{ color: "var(--amber)", padding: "0 22px 16px" }}>{live.error}</p> : null}
        </Card>
      </div>
    </div>
  );
}
