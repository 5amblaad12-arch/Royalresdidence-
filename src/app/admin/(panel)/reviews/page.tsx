import { requireStaff } from "@/lib/auth";
import { all } from "@/lib/db";
import { getSettings, REVIEW_PLATFORMS, googleReviewUrl } from "@/lib/settings";
import { siteUrl } from "@/lib/site";
import { listReviews, PLATFORM_LABEL } from "@/lib/reviews";
import CopyText from "@/components/CopyText";
import { Icon, Avatar, PageHead, Card, Flash, Pill, Empty, Stat } from "@/components/AdminUI";
import { saveReviewLinks, saveReviewForm, removeReview } from "../actions";

export const dynamic = "force-dynamic";
const stars = (n: number) => "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n);

export default async function ReviewsAdmin({ searchParams }: { searchParams: Promise<{ m?: string; e?: string }> }) {
  await requireStaff(true);
  const sp = await searchParams;
  const [st, reviews, asked] = await Promise.all([getSettings(), listReviews(false), all<{ c: number }>("SELECT COUNT(*) AS c FROM email_log WHERE kind = 'g_review' AND status = 'SENT'")]);
  const page = `${siteUrl()}/review`;
  const g = st.reviewStats?.google;
  const ReviewForm = ({ r }: { r?: (typeof reviews)[number] }) => (
    <form action={saveReviewForm} className="ad-fields mt8">
      <input type="hidden" name="id" value={r?.id ?? 0} />
      <label className="field"><span>Guest name (as shown on the platform)</span><input name="name" defaultValue={r?.name} required placeholder="e.g. Sarah T." /></label>
      <label className="field"><span>Country</span><input name="country" defaultValue={r?.country} placeholder="United Kingdom" /></label>
      <label className="field"><span>Platform</span><select name="platform" defaultValue={r?.platform ?? "GOOGLE"}>{Object.entries(PLATFORM_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      <label className="field"><span>Stars</span><select name="rating" defaultValue={r?.rating ?? 5}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{stars(n)}</option>)}</select></label>
      <label className="field wide"><span>Review text — copy it word for word</span><textarea name="text" defaultValue={r?.text} required rows={4} /></label>
      <label className="field"><span>Stayed (optional)</span><input name="stayed" defaultValue={r?.stayed} placeholder="e.g. March 2026" /></label>
      <label className="field"><span>Link to the review (optional)</span><input name="url" defaultValue={r?.url} placeholder="https://…" /></label>
      <label className="field"><span>Order (lower = first)</span><input name="sort" type="number" defaultValue={r?.sort ?? 0} /></label>
      <label className="ad-switch" style={{ alignSelf: "end", paddingBottom: 10 }}><input type="checkbox" name="active" defaultChecked={r ? r.active : true} />Show on the website</label>
      <div className="wide"><button className="btn btn-navy btn-sm" type="submit"><Icon name="check" size={14} />{r ? "Save review" : "Add review"}</button></div>
    </form>
  );
  return (
    <div>
      <Flash m={sp.m} /><Flash m={sp.e ? "Please add the guest's name and the review text." : undefined} bad />
      <PageHead kicker={<><Icon name="star" size={14} />Reviews</>} title="Reviews on Google and beyond" sub="Reviews bring the next guests. Every guest is asked for one after check-out, and the best ones show on your website." />
      <div className="ad-stats" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
        <Stat icon="star" label="Google rating" value={g ? `${g.rating} ★` : "—"} note={g ? `${g.count} reviews` : "type it in below"} />
        <Stat icon="send" tone="green" label="Guests asked" value={Number(asked[0]?.c ?? 0)} note="review emails sent" />
        <Stat icon="eye" label="On your website" value={reviews.filter((r) => r.active).length} note="reviews shown on the home page" />
      </div>

      <div className="ad-grid mt24">
        <div className="ad-col">
          <Card title="Where guests leave reviews" icon="globe">
            <p className="small muted" style={{ marginTop: -6, marginBottom: 12 }}>Paste the link for each platform you're on. Google comes first everywhere. Add the rating and number of reviews you see on each platform — it shows on your website (update it now and then).</p>
            <form action={saveReviewLinks}>
              {REVIEW_PLATFORMS.map(([k, label]) => {
                const s = st.reviewStats?.[k];
                return (
                  <div key={k} className="ad-rv-row">
                    <b>{label}</b>
                    <label className="field"><span>Review link</span><input name={`link_${k}`} defaultValue={k === "google" ? googleReviewUrl(st) : st.reviewLinks?.[k] ?? ""} placeholder="https://…" /></label>
                    <label className="field"><span>Rating</span><input name={`rating_${k}`} type="number" step="0.1" min={0} max={10} defaultValue={s?.rating ?? ""} placeholder="—" /></label>
                    <label className="field"><span>Reviews</span><input name={`count_${k}`} type="number" min={0} defaultValue={s?.count ?? ""} placeholder="—" /></label>
                  </div>
                );
              })}
              <button className="btn btn-navy btn-sm mt16" type="submit"><Icon name="check" size={14} />Save links & ratings</button>
            </form>
          </Card>

          <Card title="Reviews on your website" icon="eye" aside={<span>{reviews.length} saved</span>}>
            <div className="ad-note" style={{ marginBottom: 12 }}>Only add <b>real reviews</b> copied word for word from Google, Tripadvisor, Booking.com or Airbnb. Each one links back to where it came from.</div>
            {reviews.map((r) => (
              <div key={r.id} className={`ad-item ${r.active ? "" : "off"}`}>
                <div className="ad-item-h">
                  <Avatar name={r.name} size={38} />
                  <div><b>{r.name}{r.country ? <span className="muted" style={{ fontWeight: 500 }}> · {r.country}</span> : null}</b><small><span style={{ color: "var(--gold)" }}>{stars(r.rating)}</span> · {PLATFORM_LABEL[r.platform] ?? r.platform}{r.stayed ? ` · ${r.stayed}` : ""}</small></div>
                  {r.active ? <Pill tone="green">On website</Pill> : <Pill>Hidden</Pill>}
                </div>
                <p className="small mt8" style={{ color: "var(--ink2)" }}>“{r.text}”</p>
                <details className="ad-edit"><summary><Icon name="edit" size={15} />Edit</summary><ReviewForm r={r} />
                  <form action={removeReview} className="mt8"><input type="hidden" name="id" value={r.id} /><button className="btn btn-danger btn-sm" type="submit"><Icon name="trash" size={14} />Delete review</button></form></details>
              </div>
            ))}
            {!reviews.length ? <Empty icon="star" title="No reviews added yet">When guests review you on Google, copy the best ones here. The home page shows a reviews section as soon as you add one (or a rating above).</Empty> : null}
            <details className="ad-edit" open={!reviews.length}><summary><Icon name="plus" size={15} />Add a review</summary><ReviewForm /></details>
          </Card>
        </div>

        <div className="ad-col ad-sticky">
          <Card title="Ask every guest" icon="send">
            <div className="ad-tip"><Icon name="mail" size={16} /><span>After check-out, guests get a <b>thank-you email</b> with your Google link first, then the others.</span></div>
            <div className="ad-tip"><Icon name="send" size={16} /><span>On any booking, the WhatsApp button <b>“Ask for a review”</b> sends your review page.</span></div>
            <div className="ad-tip"><Icon name="globe" size={16} /><span>Your review page: <b>theroyalnile.com/review</b><br /><span className="mt8" style={{ display: "inline-flex", gap: 8 }}><CopyText text={page} label="Copy link" className="btn btn-light btn-sm" /><a className="btn btn-light btn-sm" href="/review" target="_blank" rel="noopener"><Icon name="eye" size={14} />Open</a></span></span></div>
          </Card>
          <Card title="Tips that work" icon="book">
            <div className="ad-tip"><Icon name="clock" size={16} /><span>Ask on the last evening or the day after check-out, when the stay is fresh.</span></div>
            <div className="ad-tip"><Icon name="check" size={16} /><span>Reply to every Google review — guests read the replies too.</span></div>
            <div className="ad-tip"><Icon name="alert" size={16} /><span>Ask every guest the same way. Google doesn't allow asking only happy guests or offering rewards for reviews.</span></div>
            <div className="ad-tip"><Icon name="star" size={16} /><span>For the most direct Google link, open your Google Business Profile → <b>Ask for reviews</b> → copy the link, and paste it above.</span></div>
          </Card>
        </div>
      </div>
    </div>
  );
}
