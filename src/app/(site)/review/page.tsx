import type { Metadata } from "next";
import { getBookingByToken } from "@/lib/data";
import { getSettings, googleReviewUrl, REVIEW_PLATFORMS } from "@/lib/settings";
import { waLink } from "@/lib/wa";
import { WaIcon } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Review your stay", robots: { index: false, follow: false } };

const LOGO: Record<string, string> = { google: "G", tripadvisor: "T", booking: "B.", airbnb: "A", facebook: "f" };

export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ b?: string }> }) {
  const { b: token } = await searchParams;
  const [st, b] = await Promise.all([getSettings(), token && /^[\w-]{10,80}$/.test(token) ? getBookingByToken(token) : Promise.resolve(null)]);
  const first = b?.name.trim().split(/\s+/)[0] ?? "";
  const links = REVIEW_PLATFORMS.map(([k, l]) => [k, l, k === "google" ? googleReviewUrl(st) : st.reviewLinks?.[k] ?? ""] as const).filter(([, , h]) => !!h);
  const [g, ...others] = links;
  return (
    <div className="rvw">
      <section className="rvw-hero">
        <img src="/photos/feluccas.webp" alt="" />
        <div className="wrap rvw-in">
          <div className="cap" style={{ color: "var(--gold2)" }}>Thank you for staying with us</div>
          <h1>{first ? <>Shukran, <i>{first}</i>.</> : <>How was <i>Aswan</i>?</>}</h1>
          <p>One minute of your time helps other travellers find us — and means a lot to our small team on the Nile.</p>
        </div>
      </section>
      <div className="wrap rvw-body">
        <div className="rvw-card">
          {g ? (
            <a className="rvw-main" href={g[2]} target="_blank" rel="noopener">
              <span className="rvw-g">G</span>
              <span><b>Review us on Google</b><small>Tap the stars and write a line or two</small></span>
              <span className="rvw-stars">★★★★★</span>
            </a>
          ) : null}
          {others.length ? <div className="rvw-or">or on</div> : null}
          <div className="rvw-list">
            {others.map(([k, l, h]) => <a key={k} href={h} target="_blank" rel="noopener"><span className={`rvw-l rvw-${k}`}>{LOGO[k]}</span>{l}<span className="rvw-go">→</span></a>)}
          </div>
          <div className="rvw-tips">
            <b>Not sure what to write?</b>
            <p>The view, the apartment, the felucca, how easy it was to arrive, or anyone who helped you — a few honest words are perfect.</p>
          </div>
        </div>
        <p className="rvw-foot">Something we could do better? <a href={waLink(st.whatsapp, `Hi! Feedback about my stay${b ? ` (${b.ref})` : ""}: `)} target="_blank" rel="noopener"><WaIcon size={15} /> Tell us on WhatsApp</a> — we read every message.</p>
      </div>
    </div>
  );
}
