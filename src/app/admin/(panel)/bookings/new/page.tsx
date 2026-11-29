import { requireStaff } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { SOURCES, sourceLabel } from "@/lib/data";
import { Icon, PageHead, Card, Flash } from "@/components/AdminUI";
import { createManual } from "../../actions";

export const dynamic = "force-dynamic";

export default async function NewBooking({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  await requireStaff();
  const { e } = await searchParams;
  const st = await getSettings();
  return (
    <div>
      <Flash m={e} bad />
      <PageHead back={["/admin/bookings", "Bookings"]} kicker={<><Icon name="plus" size={14} />New booking</>} title="Add a booking" sub="For bookings that come by phone, WhatsApp, an agency, Booking.com or Airbnb. Adding them here keeps the website calendar correct." />
      <form action={createManual} className="ad-grid">
        <div className="ad-col">
          <Card title="Dates & price" icon="calendar">
            <div className="ad-fields">
              <label className="field"><span>Check-in</span><input type="date" name="checkIn" required /></label>
              <label className="field"><span>Check-out</span><input type="date" name="checkOut" required /></label>
              <label className="field"><span>Guests</span><input type="number" name="guests" min={1} max={20} defaultValue={2} required /></label>
              <label className="field"><span>Price per night (USD)</span><input type="number" step="0.01" name="nightly" defaultValue={st.nightlyUsd} /></label>
            </div>
          </Card>
          <Card title="Guest" icon="user">
            <div className="ad-fields">
              <label className="field wide"><span>Guest name</span><input name="name" required placeholder="Full name" /></label>
              <label className="field"><span>WhatsApp / phone</span><input name="phone" placeholder="+20 …" /></label>
              <label className="field"><span>Email</span><input name="email" type="email" /></label>
              <label className="field"><span>Country</span><input name="country" /></label>
              <label className="field"><span>Arrival (flight / train / time)</span><input name="arrival" /></label>
              <label className="field wide"><span>Team notes (guests don't see these)</span><textarea name="staffNotes" /></label>
            </div>
          </Card>
        </div>
        <div className="ad-col ad-sticky">
          <Card title="Status" icon="flag">
            <div className="ad-fields">
              <label className="field wide"><span>Came from</span><select name="source" defaultValue="WHATSAPP">{SOURCES.map((s) => <option key={s} value={s}>{sourceLabel(s)}</option>)}</select></label>
              <label className="field wide"><span>Status</span><select name="status" defaultValue="CONFIRMED"><option value="CONFIRMED">Confirmed</option><option value="AWAITING_DEPOSIT">Waiting for deposit (hold {st.holdHours}h)</option><option value="REQUEST">Talking on WhatsApp (hold {st.holdHours}h)</option></select></label>
            </div>
            <label className="ad-switch mt16"><input type="checkbox" name="force" />Book even if dates overlap</label>
            <p className="ad-hint">Only if you're sure — e.g. moving one guest out the same day another arrives.</p>
            <button className="btn btn-navy btn-block mt16" type="submit"><Icon name="check" size={16} />Create booking</button>
          </Card>
          <Card title="Good to know" icon="book">
            <div className="ad-tip"><Icon name="calendar" size={16} /><span>The nights are taken off the website as soon as you save.</span></div>
            <div className="ad-tip"><Icon name="spark" size={16} /><span>Add experiences, payments and send the guest their PDFs from the booking page next.</span></div>
          </Card>
        </div>
      </form>
    </div>
  );
}
