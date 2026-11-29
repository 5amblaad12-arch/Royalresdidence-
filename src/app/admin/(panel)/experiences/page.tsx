import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { listExperiences, listPartners } from "@/lib/data";
import { usd } from "@/lib/money";
import { CATEGORY_LABEL } from "@/lib/content";
import { Icon, PageHead, Pill, Flash } from "@/components/AdminUI";

export const dynamic = "force-dynamic";

export default async function ExperiencesAdmin({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const s = await requireStaff();
  const { m } = await searchParams;
  const [exps, partners] = await Promise.all([listExperiences(false), listPartners()]);
  const owner = s.role === "OWNER";
  const shown = exps.filter((e) => e.active).length;
  return (
    <div>
      <Flash m={m} />
      <PageHead kicker={<><Icon name="spark" size={14} />Experiences</>} title="What guests can add" sub={`${shown} shown on the website, ${exps.length - shown} hidden. Prices are per person, or per car for transfers. Changes show on the website straight away.`}>
        <Link className="btn btn-navy" href="/admin/experiences/new"><Icon name="plus" size={17} stroke={2.2} />Add experience</Link>
      </PageHead>
      <div className="ad-tiles">
        {exps.map((e) => (
          <Link key={e.id} href={`/admin/experiences/${e.id}`} className="ad-exp" style={{ opacity: e.active ? 1 : 0.7 }}>
            <div className="ad-exp-img"><img src={e.image} alt="" />{e.active ? <Pill tone="green">On website</Pill> : <Pill>Hidden</Pill>}</div>
            <div className="ad-exp-b">
              <small>{CATEGORY_LABEL[e.category] ?? e.category}</small>
              <h3>{e.title}</h3>
              <p>{[e.duration, e.timeHint, partners.find((p) => p.id === e.partnerId)?.name].filter(Boolean).join(" · ") || "—"}</p>
              <div className="ad-exp-f"><b>{usd(e.priceUsd)}</b><span>{e.unit === "GROUP" ? "per car" : "per person"}</span>{owner ? <em>+{usd(e.priceUsd - e.costUsd)} margin</em> : null}</div>
            </div>
          </Link>
        ))}
        <Link href="/admin/experiences/new" className="ad-add"><span><Icon name="plus" size={22} /></span>Add an experience</Link>
      </div>
    </div>
  );
}
