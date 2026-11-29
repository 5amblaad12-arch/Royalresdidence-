// Booking page box: what this booking has asked Egypt Knight Tours for (with live status), and a form to ask for more.
import { ekCatalog, ekReady, ekRequests, type EkRequest } from "@/lib/egyptknight";
import { listSentRequests } from "@/lib/data";
import type { Booking } from "@/lib/data";
import { eachDay, fmtDay } from "@/lib/dates";
import { sendToEgyptKnight } from "@/app/admin/(panel)/actions";
import { Card, Icon, Pill, Empty } from "./AdminUI";

const PILL: Record<string, string> = { NEW: "amber", PENDING: "amber", CONFIRMED: "green", IN_PROGRESS: "blue", COMPLETED: "grey", DONE: "grey", CANCELLED: "red" };
const money = (n: number, cur: string) => `${cur} ${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

export default async function EgyptKnightBox({ b }: { b: Booking }) {
  if (!ekReady()) {
    return <Card title="Egypt Knight Tours" icon="link"><Empty icon="link" title="Not connected yet">Add <code>LINK_SECRET</code> and <code>EGYPT_KNIGHT_URL</code> in Vercel to book Egypt Knight tours from here.</Empty></Card>;
  }
  const sent = await listSentRequests(b.id);
  const [cat, live] = await Promise.all([ekCatalog(), ekRequests(sent.map((x) => x.ref))]);
  const byRef = new Map<string, EkRequest>((live.ok ? live.data.requests : []).map((r) => [r.ref, r]));
  return (
    <Card title="Egypt Knight Tours" icon="link" aside={<span>Tours handled in Egypt Knight's own admin</span>}>
      {sent.map((x) => {
        const r = byRef.get(x.ref);
        return (
          <div key={x.id} className="ad-line">
            <span className="ad-line-i"><Icon name="link" size={16} /></span>
            <div className="ad-line-t"><b>{x.summary}</b><small>{x.ref} · sent by {x.createdBy}{r && r.priceTotal > 0 ? ` · their price ${money(r.priceTotal, r.currency)}` : r ? " · price not set yet" : ""}</small>
              {r?.services.map((sv, i) => <small key={i}>• {sv.label}{sv.date ? ` · ${fmtDay(sv.date)}` : ""}{sv.time ? ` ${sv.time}` : ""} — {sv.statusLabel}</small>)}</div>
            {r ? <Pill tone={PILL[r.status] ?? "grey"}>{r.statusLabel}</Pill> : <Pill>{live.ok ? "Not found" : "Status unavailable"}</Pill>}
          </div>
        );
      })}
      {!live.ok && sent.length ? <p className="small mt8" style={{ color: "var(--amber)" }}>{live.error}</p> : null}
      {cat.ok ? (
        <details className="ad-edit" open={!sent.length}>
          <summary><Icon name="send" size={15} />Book a tour or service with Egypt Knight</summary>
          <form action={sendToEgyptKnight} className="ad-fields mt8">
            <input type="hidden" name="id" value={b.id} />
            <label className="field wide"><span>What</span>
              <select name="what" required defaultValue="">
                <option value="" disabled>Choose a tour or service…</option>
                <optgroup label="Their tours">{cat.data.tours.map((t) => <option key={t.id} value={`tour:${t.id}`}>{t.title}{t.destination ? ` (${t.destination})` : ""} — ${t.price}{t.perPerson ? "/person" : ""}</option>)}</optgroup>
                <optgroup label="Other services">{cat.data.serviceTypes.map(([k, l]) => <option key={k} value={`type:${k}`}>{l}</option>)}</optgroup>
              </select></label>
            <label className="field"><span>Day</span><select name="date">{eachDay(b.checkIn, b.checkOut).map((d) => <option key={d} value={d}>{fmtDay(d)}</option>)}</select></label>
            <label className="field"><span>Time</span><input name="time" placeholder="09:00" /></label>
            <label className="field"><span>People</span><input name="people" type="number" min={1} max={50} defaultValue={b.guests} /></label>
            <label className="field"><span>Details (other services)</span><input name="label" placeholder="e.g. Luxor day trip, private car" /></label>
            <label className="field wide"><span>Note for Egypt Knight</span><input name="notes" placeholder="Pickup from the residence" /></label>
            <div className="wide"><button className="btn btn-navy btn-sm" type="submit"><Icon name="send" size={14} />Send to Egypt Knight</button></div>
          </form>
        </details>
      ) : <p className="small mt16" style={{ color: "var(--amber)" }}>Couldn't load Egypt Knight's tours: {cat.error}</p>}
    </Card>
  );
}
