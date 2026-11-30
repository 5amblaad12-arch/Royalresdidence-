import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { run } from "@/lib/db";
import { getBooking, getItems, getPayments, getEvents, listExperiences, listPartners, SOURCES, sourceLabel } from "@/lib/data";
import { getSettings } from "@/lib/settings";
import { fmtDay, fmtLong, eachDay, weekday } from "@/lib/dates";
import { usd, fmtMoney } from "@/lib/money";
import { waLink } from "@/lib/wa";
import { siteUrl } from "@/lib/site";
import { WaIcon } from "@/components/ui";
import CopyText from "@/components/CopyText";
import EgyptKnightBox from "@/components/EgyptKnightBox";
import { documentLinks } from "@/lib/documents";
import { Icon, Avatar, Card, Status, Pill, Empty, Flash } from "@/components/AdminUI";
import { setStatus, extendHold, savePaymentDecision, addPayment, updateItem, addItem, removeItem, updateStay, updateGuest, sendGuestEmail } from "../../actions";

export const dynamic = "force-dynamic";

const NEXT: Record<string, [string, string, string][]> = {
  REQUEST: [["AWAITING_DEPOSIT", "Ask for deposit", "money"], ["CONFIRMED", "Confirm booking", "check"]],
  AWAITING_DEPOSIT: [["CONFIRMED", "Confirm booking", "check"]],
  RECEIPT_SENT: [["CONFIRMED", "Confirm booking", "check"]],
  CONFIRMED: [["CHECKED_IN", "Guest checked in", "bed"]],
  CHECKED_IN: [["COMPLETED", "Guest checked out", "flag"]],
  COMPLETED: [],
  CANCELLED: [["AWAITING_DEPOSIT", "Re-open booking", "history"]],
};
const ITEM_TONE: Record<string, string> = { TO_ARRANGE: "amber", ARRANGED: "green", DONE: "grey", CANCELLED: "red" };
const ITEM_LABEL: Record<string, string> = { TO_ARRANGE: "To arrange", ARRANGED: "Arranged", DONE: "Done", CANCELLED: "Cancelled" };
const METHOD: Record<string, string> = { CASH: "Cash", INSTAPAY: "InstaPay", TRANSFER: "Bank transfer", CARD: "Card", AGENCY: "Agency / platform", REFUND: "Refund" };
const when = (ms: number) => new Date(ms).toLocaleString("en-GB", { timeZone: "Africa/Cairo", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default async function BookingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ m?: string }> }) {
  const s = await requireStaff();
  const owner = s.role === "OWNER";
  const { id: idStr } = await params; const { m } = await searchParams;
  const id = Number(idStr);
  const b = await getBooking(id);
  if (!b) notFound();
  if (!b.seen) await run("UPDATE bookings SET seen = 1 WHERE id = ?", [id]);
  const [st, items, payments, events, exps, partners] = await Promise.all([getSettings(), getItems(id), getPayments(id), getEvents(id), listExperiences(false), listPartners()]);
  const paid = payments.filter((p) => p.status === "CONFIRMED").reduce((a, p) => a + p.amountUsd, 0);
  const balance = Math.round((b.totalUsd - paid) * 100) / 100;
  const pct = b.totalUsd > 0 ? Math.max(0, Math.min(100, (paid / b.totalUsd) * 100)) : 0;
  const live = items.filter((i) => i.status !== "CANCELLED");
  const margin = live.reduce((a, i) => a + i.lineUsd - i.costUsd, 0);
  const first = b.name.split(" ")[0];
  const trip = `${siteUrl()}/trip/${b.token}`;
  const expired = ["REQUEST", "AWAITING_DEPOSIT"].includes(b.status) && b.holdUntil != null && b.holdUntil < Date.now();
  const pName = (pid: number | null) => partners.find((p) => p.id === pid);
  const docs = await documentLinks(b, payments);
  const docMsg = (label: string, href: string) => `Hi ${first}! Here is your ${label.replace(/ · .*/, "").toLowerCase()} for booking ${b.ref} at The Royal Nile Residence (PDF):\n${siteUrl()}${href}`;
  const msgs: [string, string, string][] = [
    ["Booking confirmed", "check", `Hi ${first}! Your stay at The Royal Nile Residence is confirmed ✅\n${fmtLong(b.checkIn)} → ${fmtLong(b.checkOut)} · ${b.guests} guests\nYour trip page (times, payment, directions): ${trip}\nWe can't wait to welcome you to Aswan!`],
    ["Payment details", "money", `Hi ${first}! To confirm booking ${b.ref}, please pay the deposit of ${usd(b.depositUsd)} (≈ ${fmtMoney(b.depositUsd, "EGP", st.rates)}).${st.instapay ? `\nInstaPay: ${st.instapay}` : ""}${st.bankDetails ? `\nBank: ${st.bankDetails}` : ""}\nThen upload the receipt here: ${trip}`],
    ["Arrival info", "pin", `Hi ${first}! Everything is ready for you on ${fmtDay(b.checkIn)}.\n${st.arrivalInfo || st.address}\nCheck-in from ${st.checkInTime}. Your trip page: ${trip}`],
    ["Ask for a review", "star", `Thank you for staying with us, ${first}! We hope you loved Aswan. If you have a minute, a review helps us a lot: ${siteUrl()}/review?b=${b.token}`],
  ];
  const stage = b.status === "CANCELLED" ? -1 : ({ REQUEST: 1, AWAITING_DEPOSIT: 1, RECEIPT_SENT: 1, CONFIRMED: 2, CHECKED_IN: 3, COMPLETED: 5 } as Record<string, number>)[b.status] ?? 1;
  const steps: [string, string][] = [["Booked", new Date(b.createdAt).toLocaleDateString("en-GB", { timeZone: "Africa/Cairo", day: "numeric", month: "short" })], ["Deposit", stage >= 2 ? "Received" : b.status === "RECEIPT_SENT" ? "Check receipt" : "Waiting"], ["Confirmed", stage >= 2 ? "All set" : "—"], ["Checked in", fmtDay(b.checkIn)], ["Checked out", fmtDay(b.checkOut)]];
  const bad = m ? /can't|check|overlap|not found|enter|choose/i.test(m) : false;

  return (
    <div>
      <Flash m={m} bad={bad} />
      <Link className="ad-back" href="/admin/bookings"><Icon name="left" size={15} />All bookings</Link>

      <section className="ad-bk">
        <div className="ad-bk-top">
          <Avatar name={b.name} size={60} />
          <div className="ad-bk-who">
            <div className="ad-kicker" style={{ marginBottom: 4 }}>{b.ref} · via {b.source === "EGYPT_KNIGHT" ? `Egypt Knight${b.partnerRef ? ` (${b.partnerRef})` : ""}` : sourceLabel(b.source)}</div>
            <h1>{b.name}</h1>
            <div className="ad-bk-meta">
              <Status s={b.status} />
              {expired ? <Pill tone="red">Hold expired — dates are free again</Pill> : null}
              {b.holdUntil && !expired ? <span className="ad-chip"><Icon name="clock" size={13} />Held until {when(b.holdUntil)}</span> : null}
              <span className="ad-chip"><Icon name="calendar" size={13} />{fmtDay(b.checkIn)} → {fmtDay(b.checkOut)}</span>
              <span className="ad-chip"><Icon name="users" size={13} />{b.guests} guests</span>
            </div>
          </div>
          <div className="ad-bk-act">
            {(NEXT[b.status] ?? []).map(([st2, t, ic], i) => <form key={st2} action={setStatus}><input type="hidden" name="id" value={id} /><input type="hidden" name="status" value={st2} /><button className={`btn ${i === (NEXT[b.status].length - 1) ? "btn-navy" : "btn-light"}`} type="submit"><Icon name={ic} size={16} />{t}</button></form>)}
            {["REQUEST", "AWAITING_DEPOSIT"].includes(b.status) ? <form action={extendHold}><input type="hidden" name="id" value={id} /><button className="btn btn-light" type="submit"><Icon name="clock" size={16} />Hold 24h more</button></form> : null}
          </div>
        </div>
        {stage > 0 ? (
          <div className="ad-track">
            <span className="ad-track-bar" style={{ width: `calc(${Math.min(stage, 4) * 20}% - ${stage >= 4 ? 24 : 0}px)` }} />
            {steps.map(([t, sub], i) => <div key={t} className={`ad-step ${i < stage ? "done" : i === stage ? "now" : ""}`}><i>{i < stage ? <Icon name="check" size={15} stroke={2.6} /> : i + 1}</i><b>{t}</b><small>{sub}</small></div>)}
          </div>
        ) : null}
        <div className="ad-quick">
          {b.phone ? <a className="btn btn-wa btn-sm" href={waLink(b.phone, `Hi ${first}! `)} target="_blank" rel="noopener"><WaIcon size={15} />WhatsApp</a> : null}
          {b.phone ? <a className="btn btn-light btn-sm" href={`tel:${b.phone.replace(/[^\d+]/g, "")}`}><Icon name="phone" size={15} />Call</a> : null}
          {b.email ? <a className="btn btn-light btn-sm" href={`mailto:${b.email}`}><Icon name="mail" size={15} />Email</a> : null}
          <a className="btn btn-light btn-sm" href={`/trip/${b.token}`} target="_blank" rel="noopener"><Icon name="eye" size={15} />Guest's page</a>
          <CopyText text={trip} label="Copy guest link" className="btn btn-light btn-sm" />
          <span style={{ flex: 1 }} />
          {b.status !== "CANCELLED" && b.status !== "COMPLETED" ? <form action={setStatus}><input type="hidden" name="id" value={id} /><input type="hidden" name="status" value="CANCELLED" /><button className="btn btn-danger btn-sm" type="submit"><Icon name="x" size={15} />Cancel booking</button></form> : null}
        </div>
      </section>

      <div className="ad-grid">
        <div className="ad-col">
          <Card title="Money" icon="wallet" aside={balance > 0 ? <Pill tone="amber">{usd(balance)} to collect</Pill> : balance < 0 ? <Pill tone="blue">Overpaid {usd(-balance)}</Pill> : <Pill tone="green">Fully paid</Pill>}>
            <div className="ad-sum">
              <div><small>Total</small><b>{usd(b.totalUsd)}</b></div>
              <div><small>Paid</small><b style={{ color: "var(--green)" }}>{usd(paid)}</b></div>
              <div><small>{balance >= 0 ? "Balance" : "Credit"}</small><b style={{ color: balance > 0 ? "var(--amber)" : undefined }}>{usd(Math.abs(balance))}</b></div>
            </div>
            <div className={`ad-bigbar ${pct >= 99.5 ? "full" : ""}`}><i style={{ width: `${pct}%` }} /></div>
            <div className="small muted">Deposit to confirm: <b>{usd(b.depositUsd)}</b> (≈ {fmtMoney(b.depositUsd, "EGP", st.rates)}) · guest sees prices in {b.currency}</div>
            <div className="mt16">
              {payments.map((p) => (
                <div key={p.id} className="ad-line">
                  <span className="ad-line-i" style={p.status === "PENDING" ? { color: "var(--amber)", background: "var(--amber-bg)" } : undefined}><Icon name={p.amountUsd < 0 ? "history" : "receipt"} size={17} /></span>
                  <div className="ad-line-t"><b>{usd(p.amountUsd)} · {METHOD[p.method] ?? p.method}</b><small>{when(p.createdAt)}{p.note ? ` · ${p.note}` : ""}</small></div>
                  <Pill tone={p.status === "CONFIRMED" ? "green" : p.status === "PENDING" ? "amber" : "red"}>{p.status === "CONFIRMED" ? "Confirmed" : p.status === "PENDING" ? "To check" : "Rejected"}</Pill>
                  {p.receiptId ? <a className="btn btn-light btn-sm" href={`/api/admin/receipt/${p.receiptId}`} target="_blank" rel="noopener"><Icon name="eye" size={14} />Receipt</a> : null}
                  {p.status === "PENDING" ? (
                    <form action={savePaymentDecision} className="row" style={{ gap: 6, width: "100%", justifyContent: "flex-end" }}>
                      <input type="hidden" name="id" value={id} /><input type="hidden" name="pid" value={p.id} />
                      <label className="small muted" style={{ display: "flex", alignItems: "center", gap: 6 }}>Received (USD)<input className="input" name="amount" type="number" step="0.01" defaultValue={p.amountUsd} style={{ width: 104, padding: "8px 10px" }} /></label>
                      <button className="btn btn-navy btn-sm" name="decision" value="confirm" type="submit"><Icon name="check" size={14} />Confirm</button>
                      <button className="btn btn-light btn-sm" name="decision" value="reject" type="submit">Reject</button>
                    </form>
                  ) : null}
                </div>
              ))}
              {!payments.length ? <p className="small muted">No payments yet.</p> : null}
            </div>
            <details className="ad-edit" open={!payments.length && b.status !== "CANCELLED"}>
              <summary><Icon name="plus" size={15} />Record a payment</summary>
              <form action={addPayment} className="ad-fields-3 mt8">
                <input type="hidden" name="id" value={id} />
                <label className="field"><span>Amount (USD)</span><input name="amount" type="number" step="0.01" required /></label>
                <label className="field"><span>How</span><select name="method"><option value="CASH">Cash</option><option value="INSTAPAY">InstaPay</option><option value="TRANSFER">Bank transfer</option><option value="CARD">Card</option><option value="AGENCY">Agency / platform</option><option value="REFUND">Refund (money out)</option></select></label>
                <label className="field"><span>Note</span><input name="note" placeholder="e.g. EGP 12,000 on arrival" /></label>
                <div style={{ gridColumn: "1 / -1" }}><button className="btn btn-navy btn-sm" type="submit"><Icon name="check" size={14} />Save payment</button> <span className="small muted">A receipt PDF is made automatically.</span></div>
              </form>
            </details>
          </Card>

          <Card title="Experiences & transfers" icon="spark" aside={<span>{usd(b.extrasUsd)}{owner ? ` · your margin ${usd(margin)}` : ""}</span>}>
            {items.map((i) => {
              const p = pName(i.partnerId);
              return (
                <form key={i.id} action={updateItem} className={`ad-item ${i.status === "CANCELLED" ? "off" : ""}`}>
                  <input type="hidden" name="id" value={id} /><input type="hidden" name="item" value={i.id} />
                  <div className="ad-item-h">
                    <div className="ad-task-d" style={{ flex: "none", minWidth: 0 }}><small>{weekday(i.date).slice(0, 3)}</small><b>{Number(i.date.slice(8))}</b></div>
                    <div><b>{i.title}{i.unit === "PERSON" ? ` × ${i.qty}` : ""}</b><small>{fmtDay(i.date)}{i.time ? ` · ${i.time}` : ""} · {usd(i.lineUsd)}{owner ? ` · cost ${usd(i.costUsd)}` : ""}{p ? ` · ${p.name}` : ""}</small></div>
                    <Pill tone={ITEM_TONE[i.status] ?? "grey"}>{ITEM_LABEL[i.status] ?? i.status}</Pill>
                  </div>
                  <div className="ad-item-f">
                    <label className="field"><span>Time</span><input name="time" defaultValue={i.time} placeholder="09:00" /></label>
                    <label className="field"><span>Partner</span><select name="partner" defaultValue={i.partnerId ?? ""}><option value="">—</option>{partners.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
                    <label className="field"><span>Status</span><select name="status" defaultValue={i.status}><option value="TO_ARRANGE">To arrange</option><option value="ARRANGED">Arranged ✓</option><option value="DONE">Done</option><option value="CANCELLED">Cancelled</option></select></label>
                    <label className="field wide"><span>Note for guest</span><input name="note" defaultValue={i.note} placeholder="e.g. Captain Mostafa, dock below the building" /></label>
                    <div className="btns"><button className="btn btn-light btn-sm" type="submit">Save</button><button className="btn btn-light btn-sm" formAction={removeItem} type="submit" title="Delete" aria-label="Delete"><Icon name="trash" size={15} /></button></div>
                  </div>
                  {p?.phone ? <a className="btn btn-wa btn-sm mt8" href={waLink(p.phone, `Hi ${p.name}, booking for ${fmtDay(i.date)}${i.time ? ` at ${i.time}` : ""}: ${i.title}${i.unit === "PERSON" ? ` for ${i.qty} people` : ""}. Guest: ${b.name}${b.phone ? ` (${b.phone})` : ""}. Pickup at The Royal Nile Residence.${i.title.toLowerCase().includes("pickup") && b.arrival ? ` Arrival: ${b.arrival}.` : ""} Can you confirm?`)} target="_blank" rel="noopener"><WaIcon size={14} />Send details to {p.name.split(" ")[0]}</a> : null}
                </form>
              );
            })}
            {!items.length ? <Empty icon="spark" title="No experiences yet">Add a felucca, a temple visit or an airport pickup below. The guest sees it on their trip page straight away.</Empty> : null}
            <details className="ad-edit" open={!items.length}>
              <summary><Icon name="plus" size={15} />Add an experience</summary>
              <form action={addItem} className="ad-fields mt8">
                <input type="hidden" name="id" value={id} />
                <label className="field wide"><span>Experience</span><select name="experience" required>{exps.map((e) => <option key={e.id} value={e.id}>{e.title} — {usd(e.priceUsd)}{e.unit === "GROUP" ? " / car" : " / person"}</option>)}</select></label>
                <label className="field"><span>Day</span><select name="date">{eachDay(b.checkIn, b.checkOut).map((d) => <option key={d} value={d}>{fmtDay(d)}</option>)}</select></label>
                <label className="field"><span>People</span><input name="qty" type="number" min={1} max={b.guests} defaultValue={b.guests} /></label>
                <label className="field"><span>Price each (blank = usual)</span><input name="price" type="number" step="0.01" /></label>
                <div style={{ alignSelf: "end" }}><button className="btn btn-navy btn-sm" type="submit"><Icon name="plus" size={14} />Add to stay</button></div>
              </form>
            </details>
          </Card>

          <Card title="Documents" icon="file" aside={<span>Branded PDFs · the guest sees them too</span>}>
              {docs.map((d) => (
                <div key={d.key} className="ad-doc">
                  <span className="ad-doc-i">PDF</span><b>{d.label}</b>
                  <div className="ad-doc-a">
                    <a className="btn btn-light btn-sm" href={d.href} target="_blank" rel="noopener" title="View" aria-label={`View ${d.label}`}><Icon name="eye" size={15} /></a>
                    <a className="btn btn-light btn-sm" href={`${d.href}?download=1`} title="Download" aria-label={`Download ${d.label}`}><Icon name="download" size={15} /></a>
                    {b.phone ? <a className="btn btn-wa btn-sm" href={waLink(b.phone, docMsg(d.label, d.href))} target="_blank" rel="noopener" title="Send on WhatsApp" aria-label={`Send ${d.label} on WhatsApp`}><Icon name="send" size={14} /></a> : null}
                  </div>
                </div>
              ))}
            </Card>
            <Card title={`Message ${first}`} icon="send">
              {b.phone ? <div className="ad-wa-grid four">{msgs.map(([t, ic, txt]) => <a key={t} href={waLink(b.phone, txt)} target="_blank" rel="noopener"><Icon name={ic} size={16} />{t}</a>)}</div>
                : <Empty icon="phone" title="No WhatsApp number">Add the guest's number in the Guest card to send ready-made messages.</Empty>}
              <p className="small muted mt8">Each button opens WhatsApp with the message written for you. Check it, then press send.</p>
              <div className="ad-form">
                <div className="ad-kicker" style={{ marginBottom: 8 }}><Icon name="mail" size={13} />Email {b.email ? <span style={{ textTransform: "none", letterSpacing: 0, color: "var(--muted)", fontWeight: 600 }}>to {b.email}</span> : null}</div>
                {b.email ? (
                  <div className="ad-mail-btns">
                    {([["g_received", "Payment details"], ["g_confirmed", "Confirmation"], ["g_updated", "Booking update"], ["g_directions", "How to get here + map"], ["g_pre_arrival", "Arrival details"], ["g_review", "Review request"], ...(paid > 0 ? [["g_payment", "Latest receipt"]] : [])] as [string, string][]).map(([k, t]) => (
                      <form key={k} action={sendGuestEmail}><input type="hidden" name="id" value={id} /><input type="hidden" name="kind" value={k} /><button className="btn btn-light btn-sm" type="submit"><Icon name="send" size={13} />{t}</button></form>
                    ))}
                  </div>
                ) : <p className="small muted">Add the guest's email (Guest card → Edit) to send branded emails. Emails also go out by themselves at each step — see Emails in the menu.</p>}
              </div>
            </Card>

          {b.status !== "CANCELLED" ? <EgyptKnightBox b={b} /> : null}
        </div>

        <div className="ad-col">
          <Card title="Stay" icon="bed" aside={<span>{b.nights} nights</span>}>
            <div className="ad-facts">
              <div className="ad-fact"><small>Check-in</small><b>{fmtDay(b.checkIn)}</b><span>from {st.checkInTime}</span></div>
              <div className="ad-fact"><small>Check-out</small><b>{fmtDay(b.checkOut)}</b><span>by {st.checkOutTime}</span></div>
              <div className="ad-fact"><small>Per night</small><b>{usd(b.nightlyUsd)}</b><span>{usd(b.stayUsd)} stay</span></div>
              <div className="ad-fact"><small>Extras</small><b>{usd(b.extrasUsd)}</b><span>{b.cleaningUsd ? `+ ${usd(b.cleaningUsd)} cleaning` : "no cleaning fee"}</span></div>
            </div>
            <details className="ad-edit">
              <summary><Icon name="edit" size={15} />Change dates, guests or price</summary>
              <form action={updateStay} className="ad-fields mt8">
                <input type="hidden" name="id" value={id} />
                <label className="field"><span>Check-in</span><input type="date" name="checkIn" defaultValue={b.checkIn} /></label>
                <label className="field"><span>Check-out</span><input type="date" name="checkOut" defaultValue={b.checkOut} /></label>
                <label className="field"><span>Guests</span><input type="number" name="guests" min={1} max={20} defaultValue={b.guests} /></label>
                <label className="field"><span>Per night (USD)</span><input type="number" step="0.01" name="nightly" defaultValue={b.nightlyUsd} /></label>
                <label className="field"><span>Cleaning (USD)</span><input type="number" step="0.01" name="cleaning" defaultValue={b.cleaningUsd} /></label>
                <label className="field"><span>Deposit (USD)</span><input type="number" step="0.01" name="deposit" defaultValue={b.depositUsd} /></label>
                <div className="wide"><button className="btn btn-navy btn-sm" type="submit">Save stay</button></div>
              </form>
            </details>
          </Card>

          <Card title="Guest" icon="user">
            <div className="ad-kv">
              <div><Icon name="phone" size={16} /><span>{b.phone || <span className="muted">No phone</span>}</span></div>
              <div><Icon name="mail" size={16} /><span>{b.email || <span className="muted">No email</span>}</span></div>
              <div><Icon name="globe" size={16} /><span>{b.country || <span className="muted">Country not given</span>}</span></div>
              <div><Icon name="flag" size={16} /><span>{b.arrival || <span className="muted">Arrival time not given</span>}</span></div>
            </div>
            {b.notes ? <div className="ad-note mt16"><b>Guest says:</b> {b.notes}</div> : null}
            {b.staffNotes ? <div className="ad-note mt8" style={{ background: "#F6F1EA", borderColor: "var(--ad-line)", color: "var(--ink2)" }}><b>Team note:</b> {b.staffNotes}</div> : null}
            <details className="ad-edit">
              <summary><Icon name="edit" size={15} />Edit guest details & notes</summary>
              <form action={updateGuest} className="ad-fields mt8">
                <input type="hidden" name="id" value={id} />
                <label className="field wide"><span>Name</span><input name="name" defaultValue={b.name} /></label>
                <label className="field"><span>WhatsApp</span><input name="phone" defaultValue={b.phone} /></label>
                <label className="field"><span>Email</span><input name="email" defaultValue={b.email} /></label>
                <label className="field"><span>Country</span><input name="country" defaultValue={b.country} /></label>
                <label className="field"><span>Came from</span><select name="source" defaultValue={b.source}>{SOURCES.map((x) => <option key={x} value={x}>{sourceLabel(x)}</option>)}</select></label>
                <label className="field wide"><span>Arrival</span><input name="arrival" defaultValue={b.arrival} /></label>
                <label className="field wide"><span>Guest's message</span><textarea name="notes" defaultValue={b.notes} /></label>
                <label className="field wide"><span>Team notes (private)</span><textarea name="staffNotes" defaultValue={b.staffNotes} /></label>
                <div className="wide"><button className="btn btn-navy btn-sm" type="submit">Save guest</button></div>
              </form>
            </details>
          </Card>

          <Card title="History" icon="history">
            <div className="ad-hist">
              {events.map((e, k) => <div key={k}>{e.text}<small>{when(e.at)}</small></div>)}
              <div>Booking created<small>{when(b.createdAt)}</small></div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
