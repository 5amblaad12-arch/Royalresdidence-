import { requireStaff } from "@/lib/auth";
import { all } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { alertTo, emailReady } from "@/lib/notify";
import { EMAILS } from "@/lib/emails";
import { Icon, PageHead, Card, Pill, Flash, Empty } from "@/components/AdminUI";
import { toggleEmail, testEmail } from "../actions";

export const dynamic = "force-dynamic";
const ICON: Record<string, string> = { g_received: "money", g_request: "send", g_receipt: "receipt", g_rejected: "alert", g_confirmed: "check", g_directions: "pin", g_payment: "wallet", g_hold_reminder: "clock", g_hold_expired: "history", g_updated: "edit", g_arranged: "spark", g_pre_arrival: "pin", g_checked_in: "bed", g_review: "star", g_cancelled: "x", a_new: "plus", a_receipt: "receipt", a_egypt_knight: "link", a_hold_expired: "clock", a_daily: "calendar" };

export default async function EmailsPage({ searchParams }: { searchParams: Promise<{ m?: string; bad?: string }> }) {
  const s = await requireStaff(true);
  const { m, bad } = await searchParams;
  const st = await getSettings();
  const ready = emailReady();
  const owner = alertTo(st.email) || s.email;
  const off = new Set(st.emailsOff ?? []);
  const log = await all<{ kind: string; to_addr: string; subject: string; status: string; error: string; created_at: number; booking_id: number | null }>("SELECT kind, to_addr, subject, status, error, created_at, booking_id FROM email_log ORDER BY created_at DESC LIMIT 30");
  const sentWeek = await all<{ c: number }>("SELECT COUNT(*) AS c FROM email_log WHERE status = 'SENT' AND created_at > ?", [Date.now() - 7 * 86400_000]);
  const row = (e: (typeof EMAILS)[number]) => {
    const on = !off.has(e.kind);
    return (
      <div key={e.kind} id={e.kind} className="ad-line ad-mail">
        <span className="ad-line-i" style={on ? undefined : { color: "var(--faint)" }}><Icon name={ICON[e.kind] ?? "mail"} size={17} /></span>
        <div className="ad-line-t"><b>{e.name}</b><small>{e.when}</small></div>
        <a className="btn btn-light btn-sm" href={`/admin/emails/preview/${e.kind}`} target="_blank" rel="noopener"><Icon name="eye" size={14} />Preview</a>
        <form action={testEmail}><input type="hidden" name="kind" value={e.kind} /><button className="btn btn-light btn-sm" type="submit" disabled={!ready} title={ready ? `Send a sample to ${owner}` : "Set up email first"}><Icon name="send" size={14} />Test</button></form>
        <form action={toggleEmail}><input type="hidden" name="kind" value={e.kind} /><input type="hidden" name="on" value={on ? "0" : "1"} /><button type="submit" className={`ad-tg ${on ? "on" : ""}`} aria-label={`${e.name}: ${on ? "on — switch off" : "off — switch on"}`}><i /></button></form>
      </div>
    );
  };
  return (
    <div>
      <Flash m={m} bad={!!bad} />
      <PageHead kicker={<><Icon name="mail" size={14} />Emails</>} title="Emails to guests and to you" sub="Branded emails go out by themselves at each step of a booking. Switch any of them off, preview them, or send yourself a test." />
      <div className={`ad-status ${ready ? "ok" : "bad"}`} style={{ marginBottom: 20 }}>
        <span className="ad-ico" style={ready ? { background: "var(--green-bg)", color: "var(--green)" } : { background: "var(--red-bg)", color: "var(--red)" }}><Icon name={ready ? "check" : "alert"} size={17} /></span>
        <div>{ready ? <><b>Email is working</b><small>Your alerts go to <b>{owner}</b>. Guests can reply straight to {st.email || "your alert email (set it in Settings → Contact)"}. {Number(sentWeek[0]?.c ?? 0)} emails sent in the last 7 days.</small></>
          : <><b>Email isn't set up yet — nothing is sent</b><small>In Vercel add <b>RESEND_API_KEY</b> and <b>EMAIL_FROM</b> (for example “The Royal Nile Residence &lt;bookings@theroyalnile.com&gt;”), verify theroyalnile.com in Resend, then redeploy. Everything else already works.</small></>}</div>
      </div>
      <div className="ad-grid">
        <div className="ad-col">
          <Card title="To guests" icon="user" aside={<span>Only guests with an email address · not sent to Booking.com, Airbnb, agency or Egypt Knight guests</span>}>
            {EMAILS.filter((e) => e.to === "guest").map(row)}
          </Card>
          <Card title="To you" icon="flag" aside={<span>Sent to {owner}</span>}>
            {EMAILS.filter((e) => e.to === "owner").map(row)}
          </Card>
        </div>
        <div className="ad-col ad-sticky">
          <Card title="How it works" icon="book">
            <div className="ad-tip"><Icon name="check" size={16} /><span>Each email goes out <b>once</b> per booking moment, so guests never get the same email twice.</span></div>
            <div className="ad-tip"><Icon name="clock" size={16} /><span>Reminders, arrival details, review requests and your morning summary are checked every morning and whenever someone uses the site.</span></div>
            <div className="ad-tip"><Icon name="send" size={16} /><span>On any booking you can (re)send an email by hand from the <b>Message</b> card — even to Airbnb or Booking.com guests.</span></div>
            <div className="ad-tip"><Icon name="history" size={16} /><span>Every email also appears in the booking's History.</span></div>
          </Card>
          <Card title="Recently sent" icon="history" pad={false}>
            <div style={{ padding: "4px 22px 12px" }}>
              {log.length ? log.map((l, i) => (
                <div key={i} className="ad-line">
                  <div className="ad-line-t"><b style={{ fontSize: 13 }}>{l.subject}</b><small>{l.to_addr} · {new Date(l.created_at).toLocaleString("en-GB", { timeZone: "Africa/Cairo", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}{l.error ? ` · ${l.error}` : ""}</small></div>
                  <Pill tone={l.status === "SENT" ? "green" : l.status === "FAILED" ? "red" : "grey"}>{l.status === "SENT" ? "Sent" : l.status === "FAILED" ? "Failed" : "Sending"}</Pill>
                </div>
              )) : <Empty icon="mail" title="No emails yet">They'll show up here as bookings come in.</Empty>}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
