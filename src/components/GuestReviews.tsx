// Home page: ratings from each platform and real guest reviews the owner copied in. Hidden until there is something to show.
import { getSettings, REVIEW_PLATFORMS, googleReviewUrl } from "@/lib/settings";
import { listReviews, PLATFORM_LABEL } from "@/lib/reviews";

export default async function GuestReviews() {
  const [st, reviews] = await Promise.all([getSettings(), listReviews(true)]);
  const stats = REVIEW_PLATFORMS.filter(([k]) => st.reviewStats?.[k]?.count).map(([k, l]) => ({ k, l, ...st.reviewStats[k], href: k === "google" ? googleReviewUrl(st) : st.reviewLinks?.[k] }));
  if (!reviews.length && !stats.length) return null;
  const linkFor = (p: string) => { const k = p.toLowerCase() as keyof typeof st.reviewLinks; return k === "google" ? googleReviewUrl(st) : st.reviewLinks?.[k] ?? ""; };
  return (
    <section className="section h-rev" id="reviews"><div className="wrap">
      <div className="h-head rv">
        <div><div className="cap">Guest reviews</div><h2 className="mt8">What our guests <i>say</i></h2></div>
        {stats.length ? <div className="h-rev-stats">{stats.map((s) => (
          <a key={s.k} href={s.href || undefined} target="_blank" rel="noopener" className="h-rev-stat"><b>{s.rating}{s.k === "booking" ? "" : " ★"}</b><span>{s.l}<small>{s.count} reviews</small></span></a>
        ))}</div> : null}
      </div>
      {reviews.length ? (
        <div className="h-rev-grid mt32">
          {reviews.slice(0, 6).map((r, i) => (
            <figure key={r.id} className="h-rev-card rv" style={{ ["--i" as string]: i }}>
              <div className="h-rev-stars" aria-label={`${r.rating} out of 5 stars`}>{"★★★★★".slice(0, r.rating)}<span>{"★★★★★".slice(0, 5 - r.rating)}</span></div>
              <blockquote>“{r.text}”</blockquote>
              <figcaption><b>{r.name}</b>{r.country ? ` · ${r.country}` : ""}<small>{r.url || linkFor(r.platform) ? <a href={r.url || linkFor(r.platform)} target="_blank" rel="noopener">on {PLATFORM_LABEL[r.platform] ?? r.platform}</a> : `on ${PLATFORM_LABEL[r.platform] ?? r.platform}`}{r.stayed ? ` · ${r.stayed}` : ""}</small></figcaption>
            </figure>
          ))}
        </div>
      ) : null}
      <div className="mt24 rv"><a className="btn btn-light" href={googleReviewUrl(st)} target="_blank" rel="noopener">Read all reviews on Google →</a></div>
    </div></section>
  );
}
