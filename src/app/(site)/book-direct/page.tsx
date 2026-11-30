// Why booking direct is the best way to stay at The Royal Nile Residence.
import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { getCurrency, pricer } from "@/lib/view";
import { waLink } from "@/lib/wa";
import { WaIcon } from "@/components/ui";
import { JsonLd, faqLd, crumbsLd, pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = pageMeta({ path: "/book-direct", title: "Why book direct — the best way to stay in Aswan",
  description: "Book The Royal Nile Residence direct: no booking-site fees, a small deposit and the rest on arrival, WhatsApp with the owner, and Aswan trips at local prices. Here's how it compares." });

const FAQ_DIRECT: [string, string][] = [
  ["Is it safe to book direct?", "Yes. You pay only a small deposit to confirm, by InstaPay or bank transfer, and you get a branded receipt and booking confirmation straight away. Your private trip page shows every detail of your stay, and you can read our reviews on Google before you book."],
  ["Is the price really better than on booking sites?", "Booking sites add their own fees and commission. When you book here, you pay our price — nothing added. If you ever find this apartment cheaper elsewhere for the same dates, message us and we'll look at it."],
  ["What if my plans change?", "Message us on WhatsApp as early as you can. You talk to the people who run the apartment, not a call centre, so changes are quick and simple."],
  ["Can I pay in Egyptian pounds, euros or dollars?", "Yes. Prices are shown in US dollars, euros or Egyptian pounds, and you can pay the deposit by InstaPay or bank transfer and the rest on arrival."],
];

export default async function BookDirect() {
  const [st, cur] = await Promise.all([getSettings(), getCurrency()]);
  const p = pricer(cur, st.rates);
  const rows: [string, string, string][] = [
    ["Price", "Our price, nothing added — no service fee, no commission", "Booking-site service fees often added at checkout"],
    ["Paying", `A ${st.depositPct}% deposit by InstaPay or bank transfer, the rest on arrival`, "Usually the platform's own payment rules"],
    ["Talking to us", "WhatsApp with the people who run the apartment, before and during your stay", "Messages through the platform's inbox"],
    ["Aswan trips", "Feluccas, Philae, Abu Simbel and transfers at local prices, added to your booking", "Booked separately, often at tourist prices"],
    ["Arrival", "A driver waiting with your name, if you add a pickup", "Usually up to you to arrange"],
    ["Your documents", "Your own trip page, confirmation, invoice and receipts as PDFs", "Platform confirmation email"],
  ];
  return (
    <div className="gd">
      <JsonLd data={[faqLd(FAQ_DIRECT), crumbsLd([["Home", "/"], ["Why book direct", "/book-direct"]])]} />
      <section className="gd-hero">
        <img src="/photos/balcony.webp" alt="Nile-view balcony at The Royal Nile Residence, Aswan" />
        <div className="wrap gd-hero-in">
          <div className="cap" style={{ color: "var(--gold2)" }}>Book direct</div>
          <h1>The best way to stay <i>in Aswan</i></h1>
          <p>Same apartment, same view — booked straight with us. No fees on top, a small deposit to confirm, and a real person on WhatsApp.</p>
          <div className="row mt24"><Link className="btn btn-gold" href="/book">Check dates & book direct</Link><span className="gd-from">From <b>{p(st.nightlyUsd)}</b> a night · whole apartment</span></div>
        </div>
      </section>

      <section className="section-sm"><div className="wrap">
        <div className="h-head"><div><div className="cap">Direct vs booking sites</div><h2 className="mt8">What you get <i>when you book here</i></h2></div></div>
        <div className="gd-table mt32" role="table" aria-label="Booking direct compared with booking sites">
          <div className="gd-tr gd-th" role="row"><span role="columnheader" /><span role="columnheader"><b>Book direct</b><small>theroyalnile.com</small></span><span role="columnheader">Booking sites</span></div>
          {rows.map(([k, d, o]) => <div key={k} className="gd-tr" role="row"><span role="rowheader">{k}</span><span role="cell" className="gd-yes">{d}</span><span role="cell" className="gd-no">{o}</span></div>)}
        </div>
      </div></section>

      <section className="section-sm"><div className="wrap">
        <div className="h-head"><div><div className="cap">How it works</div><h2 className="mt8">Booked in <i>three steps</i></h2></div></div>
        <div className="why mt32">
          {[["01", "Choose your dates", "Pick your nights and add any trips or a pickup. You see the full price before you book."], ["02", "Pay a small deposit", `Send ${st.depositPct}% by InstaPay or bank transfer and upload the receipt on your trip page.`], ["03", "We confirm", "You get your confirmation, invoice and receipt — and we start arranging your Aswan days."]].map(([n, t, d]) => (
            <div key={n} className="why-c"><span className="num">{n}</span><h3>{t}</h3><p>{d}</p></div>
          ))}
        </div>
      </div></section>

      <section className="section-sm"><div className="wrap grid2" style={{ gap: 48 }}>
        <div><div className="cap">Questions</div><h2 className="mt8">Booking direct, <i>answered</i></h2><p className="lead mt16">Anything else? Ask us on WhatsApp — a real person answers.</p>
          <a className="btn btn-wa mt24" href={waLink(st.whatsapp, "Hi! I'd like to book The Royal Nile Residence direct.")} target="_blank" rel="noopener"><WaIcon /> Ask on WhatsApp</a></div>
        <div className="faq">{FAQ_DIRECT.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
      </div></section>
    </div>
  );
}
