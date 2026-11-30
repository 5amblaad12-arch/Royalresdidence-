// A practical guide for people searching "where to stay in Aswan" / "things to do in Aswan".
import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { getCurrency, pricer } from "@/lib/view";
import { siteUrl } from "@/lib/site";
import { JsonLd, faqLd, crumbsLd, pageMeta, BRAND } from "@/lib/seo";

export const dynamic = "force-dynamic";
const TITLE = "Where to stay in Aswan — a local guide for 2026";
const DESC = "Where to stay in Aswan, the best areas, when to go, how many days you need, how to get there and the top things to do — from the team at The Royal Nile Residence on the Corniche.";
export const metadata: Metadata = pageMeta({ path: "/aswan-guide", title: TITLE, description: DESC });

const FAQ_GUIDE: [string, string][] = [
  ["What is the best area to stay in Aswan?", "For most visitors, the Corniche on the east bank. You're on the Nile with the view, walking distance to the souq and cafés, minutes from the railway station and the cruise docks, and every trip starts from here."],
  ["How many days do you need in Aswan?", "Two to three full days covers the highlights: a felucca at sunset, Philae Temple, a Nubian village and the Tombs of the Nobles. Add a day for the Abu Simbel trip."],
  ["When is the best time to visit Aswan?", "October to April, when days are warm and sunny and evenings are pleasant. Summer (June to August) is very hot — plan early mornings and late afternoons."],
  ["Is an apartment better than a hotel in Aswan?", "For families and groups, often yes: you get separate bedrooms, a kitchen and a living room for the price of one or two hotel rooms, and the whole place is yours."],
  ["How do I get to Aswan?", "Fly from Cairo (around 1 hour 20 minutes), take the overnight sleeper or day train from Cairo or Luxor, or arrive on a Nile cruise from Luxor."],
];

export default async function AswanGuide() {
  const [st, cur] = await Promise.all([getSettings(), getCurrency()]);
  const p = pricer(cur, st.rates);
  const site = siteUrl();
  const article = { "@context": "https://schema.org", "@type": "Article", headline: TITLE, description: DESC, image: `${site}/brand/og.jpg`, inLanguage: "en", author: { "@type": "Organization", name: BRAND, url: site }, publisher: { "@type": "Organization", name: BRAND, logo: { "@type": "ImageObject", url: `${site}/brand/icon-512.png` } }, mainEntityOfPage: `${site}/aswan-guide`, dateModified: "2026-11-30" };
  const toc: [string, string][] = [["areas", "Best areas to stay"], ["apartment", "Hotel or apartment?"], ["when", "When to go"], ["days", "How many days"], ["todo", "Top things to do"], ["arrive", "Getting to Aswan"], ["around", "Getting around & local prices"]];
  return (
    <div className="gd">
      <JsonLd data={[article, faqLd(FAQ_GUIDE), crumbsLd([["Home", "/"], ["Aswan guide", "/aswan-guide"]])]} />
      <section className="gd-hero">
        <img src="/photos/feluccas.webp" alt="Feluccas sailing on the Nile in Aswan" />
        <div className="wrap gd-hero-in">
          <div className="cap" style={{ color: "var(--gold2)" }}>Aswan travel guide</div>
          <h1>Where to stay in Aswan — <i>a local guide</i></h1>
          <p>Everything we tell our own guests: the best area, when to come, how long to stay and what not to miss.</p>
        </div>
      </section>

      <div className="wrap gd-body">
        <aside className="gd-toc"><b>In this guide</b>{toc.map(([id, t]) => <a key={id} href={`#${id}`}>{t}</a>)}
          <div className="gd-toc-cta"><span>Stay on the Nile</span><b>From {p(st.nightlyUsd)}</b><small>a night · whole apartment</small><Link className="btn btn-navy btn-sm" href="/book">Check dates</Link></div></aside>
        <article className="gd-art">
          <section id="areas"><h2>The best areas to stay in Aswan</h2>
            <p><b>The Corniche (east bank)</b> is where most travellers should stay. The road runs along the Nile with the river on one side and the city on the other: cafés, pharmacies, supermarkets, the souq and the railway station are all close, and most Nile cruise boats moor along it. Every felucca, temple trip and Nubian village visit starts from here.</p>
            <p><b>The islands and the west bank</b> are peaceful and beautiful, with Nubian guesthouses and resorts — but you depend on boats to get anywhere, which adds time and cost for every outing and every meal.</p>
            <p><b>Near the station and souq</b> you'll find budget hotels; handy, but usually without the Nile view that makes Aswan special.</p>
            <div className="gd-tip">Our pick? The Corniche, with a balcony on the Nile. That's exactly where <Link href="/stay">The Royal Nile Residence</Link> is — next to Tolip Aswan Hotel.</div>
          </section>
          <section id="apartment"><h2>Hotel or apartment?</h2>
            <p>If you're two people for one night, a hotel room is fine. For <b>families, friends travelling together, or stays of two nights or more</b>, a private apartment is usually better value: three bedrooms, a living room and a kitchen for about the price of one or two hotel rooms — and nobody else in the space.</p>
            <ul className="gd-list"><li>Separate bedrooms for parents and children</li><li>A kitchen for breakfast and snacks, a washing machine for longer trips</li><li>Your own Nile-view balcony instead of a busy hotel terrace</li></ul>
          </section>
          <section id="when"><h2>When to go</h2>
            <p><b>October to April</b> is the best time: sunny days, comfortable temperatures and cool evenings — perfect for feluccas and temples. <b>Summer (June–August)</b> is very hot; it's quieter and cheaper, but plan sightseeing for early morning and late afternoon and rest in the A/C at midday.</p>
          </section>
          <section id="days"><h2>How many days do you need?</h2>
            <p><b>Two to three full days</b> covers the highlights at an easy pace, plus one more if you want the Abu Simbel day trip. Many guests also stay one or two nights before or after a Nile cruise.</p>
          </section>
          <section id="todo"><h2>Top things to do in Aswan</h2>
            <ol className="gd-num">
              <li><b>Sunset felucca on the Nile</b> — around Elephantine and Kitchener's Island (the Botanical Garden) as the sun drops behind the dunes.</li>
              <li><b>Philae Temple</b> — the island temple of Isis, reached by a short boat ride.</li>
              <li><b>Abu Simbel</b> — Ramses II's colossal temples, about 3.5 hours south by road; leave very early to beat the heat and the crowds.</li>
              <li><b>A Nubian village</b> on the west bank — colourful houses, henna and tea with a local family.</li>
              <li><b>Tombs of the Nobles</b> — rock tombs on the west bank hill with the best view over Aswan.</li>
              <li><b>The souq</b> — spices, baskets and Nubian crafts; go in the evening when it's cooler.</li>
              <li><b>The High Dam and the Unfinished Obelisk</b> — easy to combine with Philae in one morning.</li>
            </ol>
            <p><Link className="link" href="/experiences">See the trips we arrange at local prices →</Link></p>
          </section>
          <section id="arrive"><h2>Getting to Aswan</h2>
            <ul className="gd-list"><li><b>By air:</b> flights from Cairo take around 1 hour 20 minutes. The airport is about 30–40 minutes from the Corniche by car.</li><li><b>By train:</b> day trains and the overnight sleeper from Cairo, and trains from Luxor. The station is about 5–10 minutes from us.</li><li><b>By Nile cruise:</b> most cruises between Luxor and Aswan moor along the Corniche, a few minutes away.</li></ul>
            <p><Link className="link" href="/getting-here">How to get to the residence →</Link></p>
          </section>
          <section id="around"><h2>Getting around — and paying local prices</h2>
            <p>Taxis and boats are cheap, but visitors are often quoted a tourist price. Agree the price before you start, or let people you trust arrange it. When you stay with us, we book felucca captains, drivers and guides we know personally — at the price locals pay — and add them to your booking, so there's nothing to haggle about.</p>
          </section>
          <section className="gd-faq"><h2>Quick answers</h2>{FAQ_GUIDE.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>
          <div className="gd-cta">
            <h2>Stay on the Nile, <i>book direct</i></h2>
            <p>A private 3-bedroom apartment on the Corniche for up to {st.maxGuests} guests, from {p(st.nightlyUsd)} a night — no booking fees.</p>
            <div className="row mt16"><Link className="btn btn-gold" href="/book">Check dates</Link><Link className="btn btn-glass" href="/book-direct">Why book direct</Link></div>
          </div>
        </article>
      </div>
    </div>
  );
}
