import { requireStaff } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { fmtMoney } from "@/lib/money";
import { Icon, PageHead, Card, Flash } from "@/components/AdminUI";
import { saveSettingsForm } from "../actions";

export const dynamic = "force-dynamic";
const SECTIONS: [string, string, string][] = [["prices", "Prices & rules", "money"], ["rates", "Currency rates", "globe"], ["pay", "Deposit payments", "wallet"], ["contact", "Contact & location", "pin"], ["stay", "Stay information", "bed"]];

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  await requireStaff(true);
  const { m } = await searchParams;
  const st = await getSettings();
  const F = ({ k, label, type = "text", v, step, wide, hint }: { k: string; label: string; type?: string; v: string | number; step?: string; wide?: boolean; hint?: string }) => (
    <label className={`field ${wide ? "wide" : ""}`}><span>{label}</span>{type === "area" ? <textarea name={k} defaultValue={String(v)} rows={4} /> : <input name={k} type={type} step={step} defaultValue={v} />}{hint ? <span className="ad-hint">{hint}</span> : null}</label>
  );
  return (
    <div>
      <Flash m={m} />
      <PageHead kicker={<><Icon name="settings" size={14} />Settings</>} title="Settings & prices" sub="Everything here updates the website, the booking wizard, the guest trip pages and the PDFs straight away." />
      <div className="ad-set">
        <nav className="ad-toc" aria-label="Sections">{SECTIONS.map(([id, t, ic]) => <a key={id} href={`#${id}`}><Icon name={ic} size={17} />{t}</a>)}</nav>
        <form action={saveSettingsForm} className="ad-col">
          <Card id="prices" title="Prices & rules" icon="money">
            <div className="ad-fields">
              <F k="nightlyUsd" label="Price per night (USD, whole apartment)" type="number" step="0.01" v={st.nightlyUsd} />
              <F k="cleaningUsd" label="Cleaning fee per stay (USD, 0 = none)" type="number" step="0.01" v={st.cleaningUsd} />
              <F k="depositPct" label="Deposit to confirm (%)" type="number" v={st.depositPct} />
              <F k="holdHours" label="Hold unpaid bookings for (hours)" type="number" v={st.holdHours} />
              <F k="minNights" label="Minimum nights" type="number" v={st.minNights} />
              <F k="maxNights" label="Maximum nights online" type="number" v={st.maxNights} />
              <F k="maxGuests" label="Maximum guests" type="number" v={st.maxGuests} />
              <F k="agencyNightlyUsd" label="Per night when Egypt Knight books (USD, 0 = same)" type="number" step="0.01" v={st.agencyNightlyUsd} />
            </div>
          </Card>
          <Card id="rates" title="Currency rates" icon="globe" aside={<span>{fmtMoney(100)} = {fmtMoney(100, "EGP", st.rates)} = {fmtMoney(100, "EUR", st.rates)}</span>}>
            <div className="ad-fields">
              <F k="rateEGP" label="1 USD = … EGP" type="number" step="0.01" v={st.rates.EGP} hint="Update when the bank rate moves." />
              <F k="rateEUR" label="1 USD = … EUR" type="number" step="0.0001" v={st.rates.EUR} />
            </div>
          </Card>
          <Card id="pay" title="How guests pay the deposit" icon="wallet" aside={<span>Shown on trip pages & PDFs</span>}>
            <div className="ad-fields">
              <F k="instapay" label="InstaPay address or number" v={st.instapay} />
              <F k="paymentNote" label="Note under payment details" v={st.paymentNote} />
              <F k="bankDetails" label="Bank transfer details (bank, account name, IBAN…)" type="area" v={st.bankDetails} wide />
            </div>
          </Card>
          <Card id="contact" title="Contact & location" icon="pin">
            <div className="ad-fields">
              <F k="whatsapp" label="WhatsApp number (with country code)" v={st.whatsapp} />
              <F k="email" label="Email for booking alerts" type="email" v={st.email} />
              <F k="address" label="Address line" v={st.address} wide />
              <F k="addressArabic" label="Address in Arabic (for taxi drivers)" v={st.addressArabic} wide hint="Shown in the “How to get here” email so guests can show it to a driver." />
              <F k="mapsUrl" label="Google Maps link" v={st.mapsUrl} wide />
              <F k="mapLat" label="Map pin — latitude" type="number" step="0.000001" v={st.mapLat} hint="In Google Maps, long-press the building and copy the two numbers." />
              <F k="mapLng" label="Map pin — longitude" type="number" step="0.000001" v={st.mapLng} />
              <F k="reviewUrl" label="Google review link (sent after check-out)" v={st.reviewUrl} wide />
            </div>
          </Card>
          <Card id="stay" title="Stay information" icon="bed">
            <div className="ad-fields">
              <F k="checkInTime" label="Check-in from" v={st.checkInTime} />
              <F k="checkOutTime" label="Check-out by" v={st.checkOutTime} />
              <F k="arrivalInfo" label="Arrival details (only for confirmed guests: building, floor, key, Wi-Fi…)" type="area" v={st.arrivalInfo} wide />
              <F k="houseRules" label="House rules" type="area" v={st.houseRules} wide />
              <F k="cancellationPolicy" label="Changes & cancellation policy" type="area" v={st.cancellationPolicy} wide />
            </div>
          </Card>
          <div className="ad-save"><span>Changes go live as soon as you save.</span><button className="btn" type="submit"><Icon name="check" size={16} />Save settings</button></div>
        </form>
      </div>
    </div>
  );
}
