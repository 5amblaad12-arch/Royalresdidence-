import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { getExperience, listPartners, type Experience } from "@/lib/data";
import { CATEGORY_LABEL, GALLERY } from "@/lib/content";
import { usd } from "@/lib/money";
import { Icon, PageHead, Card, Flash, Pill } from "@/components/AdminUI";
import { saveExperience } from "../../actions";

export const dynamic = "force-dynamic";
const IMAGES = [...GALLERY.map((g) => g.src), "/art/temple.svg", "/art/colossi.svg", "/art/car.svg", "/art/dinner.svg"];

export default async function EditExperience({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ e?: string }> }) {
  const s = await requireStaff();
  const { id } = await params; const { e: err } = await searchParams;
  const isNew = id === "new";
  const found = isNew ? null : await getExperience(Number(id));
  if (!isNew && !found) notFound();
  const e: Experience = found ?? { id: 0, slug: "", title: "", category: "nile", summary: "", description: "", duration: "", timeHint: "", priceUsd: 0, costUsd: 0, unit: "PERSON", partnerId: null, image: "/photos/feluccas.webp", sort: 50, active: true };
  const partners = await listPartners();
  const owner = s.role === "OWNER";
  return (
    <div>
      <Flash m={err ? "Please give it a name." : undefined} bad />
      <PageHead back={["/admin/experiences", "Experiences"]} kicker={isNew ? "New experience" : CATEGORY_LABEL[e.category] ?? e.category} title={isNew ? "Add an experience" : e.title} sub="Guests see the name, short line, picture and price on the website and in the booking wizard." />
      <form action={saveExperience} className="ad-grid">
        <input type="hidden" name="id" value={e.id} />
        <div className="ad-col">
          <Card title="Details" icon="edit">
            <div className="ad-fields">
              <label className="field wide"><span>Name</span><input name="title" defaultValue={e.title} required placeholder="e.g. Sunset felucca on the Nile" /></label>
              <label className="field"><span>Category</span><select name="category" defaultValue={e.category}>{Object.entries(CATEGORY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
              <label className="field"><span>How long</span><input name="duration" defaultValue={e.duration} placeholder="e.g. Half day" /></label>
              <label className="field"><span>Usual start time</span><input name="timeHint" defaultValue={e.timeHint} placeholder="e.g. 16:30" /></label>
              <label className="field"><span>Order on website (lower = first)</span><input name="sort" type="number" defaultValue={e.sort} /></label>
              <label className="field wide"><span>Short line (shown on cards)</span><input name="summary" defaultValue={e.summary} maxLength={200} /></label>
              <label className="field wide"><span>Description</span><textarea name="description" defaultValue={e.description} rows={4} /></label>
            </div>
          </Card>
          <Card title="Picture" icon="eye">
            <div className="ad-imgs">{IMAGES.map((src) => <label key={src}><input type="radio" name="image" value={src} defaultChecked={e.image === src} /><img src={src} alt="" /></label>)}</div>
            <label className="field mt16"><span>…or paste a picture link (https)</span><input name="imageUrl" defaultValue={IMAGES.includes(e.image) ? "" : e.image} placeholder="https://…" /></label>
          </Card>
        </div>
        <div className="ad-col ad-sticky">
          <Card title="Price & partner" icon="money">
            <div className="ad-fields">
              <label className="field"><span>Guest price (USD)</span><input name="price" type="number" step="0.01" min={0} defaultValue={e.priceUsd} required /></label>
              <label className="field"><span>Charged</span><select name="unit" defaultValue={e.unit}><option value="PERSON">Per person</option><option value="GROUP">Per car / group</option></select></label>
              {owner ? <label className="field wide"><span>You pay the partner (USD, private)</span><input name="cost" type="number" step="0.01" min={0} defaultValue={e.costUsd} />{!isNew ? <span className="ad-hint">Your margin now: {usd(e.priceUsd - e.costUsd)} {e.unit === "GROUP" ? "per car" : "per person"}</span> : null}</label> : null}
              <label className="field wide"><span>Partner who runs it</span><select name="partner" defaultValue={e.partnerId ?? ""}><option value="">—</option>{partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            </div>
          </Card>
          <Card>
            <label className="ad-switch"><input type="checkbox" name="active" defaultChecked={e.active} />Show on the website</label>
            <p className="small muted mt8">Hidden experiences stay in old bookings but guests can't add them.</p>
            <button className="btn btn-navy btn-block mt16" type="submit"><Icon name="check" size={16} />{isNew ? "Add experience" : "Save changes"}</button>
            {!isNew ? <div className="mt8" style={{ textAlign: "center" }}>{e.active ? <Pill tone="green">Live on the website</Pill> : <Pill>Hidden</Pill>}</div> : null}
          </Card>
        </div>
      </form>
    </div>
  );
}
