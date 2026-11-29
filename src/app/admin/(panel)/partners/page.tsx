import { requireStaff } from "@/lib/auth";
import { listPartners, listExperiences } from "@/lib/data";
import { waLink } from "@/lib/wa";
import { WaIcon } from "@/components/ui";
import { Icon, Avatar, PageHead, Card, Flash, Pill } from "@/components/AdminUI";
import { savePartner } from "../actions";

export const dynamic = "force-dynamic";

export default async function Partners({ searchParams }: { searchParams: Promise<{ m?: string; e?: string }> }) {
  await requireStaff();
  const sp = await searchParams;
  const [partners, exps] = await Promise.all([listPartners(), listExperiences(false)]);
  return (
    <div>
      <Flash m={sp.m} /><Flash m={sp.e ? "Please enter a name." : undefined} bad />
      <PageHead kicker={<><Icon name="users" size={14} />Local partners</>} title="Your people in Aswan" sub="The captains, drivers and guides you work with. Link them to experiences, then message them from any booking in one tap." />
      <div className="ad-tiles">
        {partners.map((p) => {
          const runs = exps.filter((e) => e.partnerId === p.id);
          return (
            <div key={p.id} className={`ad-ptn ${p.active ? "" : "off"}`}>
              <div className="ad-ptn-h"><Avatar name={p.name} size={46} /><div><b>{p.name}</b><small>{p.role || "Partner"}{p.phone ? ` · +${p.phone.replace(/\D/g, "")}` : ""}</small></div>{p.active ? null : <Pill>Inactive</Pill>}</div>
              <p>{p.notes || "No notes yet."}</p>
              {runs.length ? <div className="ad-ptn-x">{runs.map((e) => <span key={e.id} className="ad-chip"><Icon name="spark" size={12} />{e.title}</span>)}</div> : null}
              <div className="ad-ptn-a">{p.phone ? <a className="btn btn-wa btn-sm" href={waLink(p.phone, `Hi ${p.name}! `)} target="_blank" rel="noopener"><WaIcon size={14} />WhatsApp</a> : null}{p.phone ? <a className="btn btn-light btn-sm" href={`tel:+${p.phone.replace(/\D/g, "")}`}><Icon name="phone" size={14} />Call</a> : null}</div>
              <details className="ad-edit">
                <summary><Icon name="edit" size={15} />Edit</summary>
                <form action={savePartner} className="ad-fields mt8">
                  <input type="hidden" name="id" value={p.id} />
                  <label className="field wide"><span>Name</span><input name="name" defaultValue={p.name} required /></label>
                  <label className="field"><span>Does</span><input name="role" defaultValue={p.role} /></label>
                  <label className="field"><span>WhatsApp</span><input name="phone" defaultValue={p.phone} placeholder="2010…" /></label>
                  <label className="field wide"><span>Notes</span><input name="notes" defaultValue={p.notes} /></label>
                  <label className="field"><span>Active</span><select name="active" defaultValue={p.active ? "on" : "off"}><option value="on">Yes</option><option value="off">No</option></select></label>
                  <div style={{ alignSelf: "end" }}><button className="btn btn-navy btn-sm" type="submit">Save</button></div>
                </form>
              </details>
            </div>
          );
        })}
        <Card title="Add a partner" icon="plus">
          <form action={savePartner} className="ad-fields">
            <input type="hidden" name="id" value={0} />
            <label className="field wide"><span>Name</span><input name="name" required placeholder="e.g. Captain Mostafa" /></label>
            <label className="field"><span>Does</span><input name="role" placeholder="Boat / Driver / Guide" /></label>
            <label className="field"><span>WhatsApp</span><input name="phone" placeholder="2010…" /></label>
            <label className="field wide"><span>Notes</span><input name="notes" placeholder="Prices, boat name, languages…" /></label>
            <div className="wide"><button className="btn btn-navy btn-sm" type="submit"><Icon name="plus" size={14} />Add partner</button></div>
          </form>
        </Card>
      </div>
    </div>
  );
}
