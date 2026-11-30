// Every email the residence sends, to guests and to the owner: the branded design, the words for each moment,
// and `notify()`, which sends each email once (logged in email_log) and never breaks the action that triggered it.
import { all, one, run } from "./db";
import { getBooking, getItems, getPayments, logEvent, type Booking, type Item, type Payment } from "./data";
import { getSettings, googleReviewUrl, REVIEW_PLATFORMS, type Settings } from "./settings";
import { siteUrl } from "./site";
import { alertTo, emailReady, sendEmailResult } from "./notify";
import { fmtMoney, usd } from "./money";
import { fmtDay, fmtLong, fmtRange, addDays, todayInEgypt } from "./dates";
import { receiptable } from "./pdf.ts";

// ---------------------------------------------------------------- catalogue
export type EmailKind =
  | "g_received" | "g_request" | "g_receipt" | "g_rejected" | "g_confirmed" | "g_directions" | "g_payment" | "g_hold_reminder" | "g_hold_expired"
  | "g_updated" | "g_arranged" | "g_pre_arrival" | "g_checked_in" | "g_review" | "g_cancelled"
  | "a_new" | "a_receipt" | "a_egypt_knight" | "a_hold_expired" | "a_daily";

export const EMAILS: { kind: EmailKind; to: "guest" | "owner"; name: string; when: string }[] = [
  { kind: "g_received", to: "guest", name: "Booking received — pay the deposit", when: "Right after a guest books on the website (or you ask for the deposit)." },
  { kind: "g_request", to: "guest", name: "Request received — we'll WhatsApp you", when: "When a guest books and chooses to talk on WhatsApp first." },
  { kind: "g_receipt", to: "guest", name: "We've got your receipt", when: "When the guest uploads a payment receipt." },
  { kind: "g_rejected", to: "guest", name: "Payment couldn't be matched", when: "When you reject an uploaded receipt." },
  { kind: "g_confirmed", to: "guest", name: "Booking confirmed", when: "When you confirm the booking or confirm the deposit." },
  { kind: "g_directions", to: "guest", name: "How to get here — with map", when: "5 days before check-in (or right away if the stay is sooner), for confirmed bookings." },
  { kind: "g_payment", to: "guest", name: "Payment received + receipt", when: "When you record or confirm any other payment (for example the balance)." },
  { kind: "g_hold_reminder", to: "guest", name: "Reminder: dates held for a few more hours", when: "About 6 hours before an unpaid hold runs out." },
  { kind: "g_hold_expired", to: "guest", name: "Held dates released", when: "When an unpaid hold runs out." },
  { kind: "g_updated", to: "guest", name: "Booking updated", when: "When you change dates, guests or price, or add an experience." },
  { kind: "g_arranged", to: "guest", name: "Experience arranged", when: "When you mark an experience as Arranged." },
  { kind: "g_pre_arrival", to: "guest", name: "See you soon — arrival details", when: "2 days before check-in (confirmed bookings)." },
  { kind: "g_checked_in", to: "guest", name: "Welcome to the residence", when: "When you press “Guest checked in”." },
  { kind: "g_review", to: "guest", name: "Thank you + review request", when: "When you press “Guest checked out”, or the day after check-out." },
  { kind: "g_cancelled", to: "guest", name: "Booking cancelled", when: "When you cancel a booking." },
  { kind: "a_new", to: "owner", name: "New booking", when: "Every new website booking." },
  { kind: "a_receipt", to: "owner", name: "Receipt to check", when: "When a guest uploads a payment receipt." },
  { kind: "a_egypt_knight", to: "owner", name: "Egypt Knight booked the residence", when: "When Egypt Knight Tours books for their guests." },
  { kind: "a_hold_expired", to: "owner", name: "Hold expired — dates free again", when: "When a guest didn't pay in time." },
  { kind: "a_daily", to: "owner", name: "Morning summary", when: "Every morning: arrivals, departures, what needs you and what to arrange." },
];
export const isEmailKind = (k: string): k is EmailKind => EMAILS.some((e) => e.kind === k);

/** Guests who booked through Booking.com, Airbnb, an agency or Egypt Knight are looked after by that platform: we don't email them unless you press a button. */
const PLATFORM_SOURCES = ["BOOKING_COM", "AIRBNB", "AGENCY", "EGYPT_KNIGHT"];

// ---------------------------------------------------------------- design
const C = { maroon: "#3C161A", dark: "#2A0F13", bronze: "#8B6D38", gold: "#D4B57C", cream: "#F3EBDE", paper: "#FAF6EF", ink: "#24161A", muted: "#7A6A62", line: "#E9DFD0", green: "#17784A", greenBg: "#E7F3EC", amber: "#A0661D", amberBg: "#FBF0DF" };
const SERIF = `Georgia, 'Times New Roman', serif`, SANS = `-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`;
const esc = (s: string) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const nl = (s: string) => esc(s).replace(/\n/g, "<br>");

type Block =
  | { t: "p"; text: string }
  | { t: "facts"; rows: [string, string, string?][] }
  | { t: "list"; title?: string; rows: [string, string, string?][] }
  | { t: "money"; rows: [string, string, ("bold" | "green" | "amber")?][] }
  | { t: "box"; title: string; lines: [string, string][]; note?: string }
  | { t: "note"; text: string; tone?: "gold" | "green" | "amber" }
  | { t: "steps"; rows: [string, string][] }
  | { t: "button"; label: string; href: string; secondary?: [string, string][] }
  | { t: "links"; title: string; rows: [string, string][] }
  | { t: "reviews"; rows: [string, string][] }
  | { t: "image"; src: string; href: string; alt: string; caption?: string }
  | { t: "taxi"; ar: string; en: string }
  | { t: "routes"; rows: [string, string, string][] };

export type Built = { subject: string; preheader: string; kicker: string; title: string; name?: string; end?: string; intro: string; blocks: Block[] };

function blockHtml(b: Block): string {
  switch (b.t) {
    case "p": return `<p style="margin:0 0 16px;font:15px/1.6 ${SANS};color:${C.ink}">${nl(b.text)}</p>`;
    case "facts": {
      const cells = b.rows.map(([k, v, sub]) => `<td width="50%" style="padding:6px" valign="top"><div style="border:1px solid ${C.line};border-radius:12px;padding:12px 14px;background:#fff"><div style="font:700 10px/1.2 ${SANS};letter-spacing:.12em;text-transform:uppercase;color:#A59A8C">${esc(k)}</div><div style="font:700 15px/1.4 ${SANS};color:${C.ink};margin-top:4px">${esc(v)}</div>${sub ? `<div style="font:12px/1.4 ${SANS};color:${C.muted}">${esc(sub)}</div>` : ""}</div></td>`);
      const rows: string[] = []; for (let i = 0; i < cells.length; i += 2) rows.push(`<tr>${cells[i]}${cells[i + 1] ?? `<td width="50%"></td>`}</tr>`);
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 -6px 14px;width:calc(100% + 12px)">${rows.join("")}</table>`;
    }
    case "list": return `${b.title ? `<div style="font:700 11px/1.2 ${SANS};letter-spacing:.14em;text-transform:uppercase;color:${C.bronze};margin:8px 0 8px">${esc(b.title)}</div>` : ""}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:16px">${b.rows.map(([d, t, s]) => `<tr><td style="padding:10px 0;border-top:1px solid ${C.line};font:700 12px/1.4 ${SANS};color:${C.bronze};white-space:nowrap;width:96px" valign="top">${esc(d)}</td><td style="padding:10px 0;border-top:1px solid ${C.line};font:600 14px/1.45 ${SANS};color:${C.ink}">${esc(t)}${s ? `<div style="font:400 12.5px/1.4 ${SANS};color:${C.muted}">${esc(s)}</div>` : ""}</td></tr>`).join("")}</table>`;
    case "money": return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 18px;background:${C.paper};border-radius:14px">${b.rows.map(([k, v, tone], i) => `<tr><td style="padding:${i ? 4 : 14}px 16px ${i === b.rows.length - 1 ? 14 : 4}px;font:${tone ? 700 : 400} 14px/1.5 ${SANS};color:${tone === "green" ? C.green : tone === "amber" ? C.amber : C.ink}">${esc(k)}</td><td align="right" style="padding:${i ? 4 : 14}px 16px ${i === b.rows.length - 1 ? 14 : 4}px;font:${tone ? 700 : 400} 14px/1.5 ${SANS};color:${tone === "green" ? C.green : tone === "amber" ? C.amber : C.ink}">${esc(v)}</td></tr>`).join("")}</table>`;
    case "box": return `<div style="border:2px solid ${C.bronze};border-radius:16px;padding:16px 18px;margin:4px 0 18px"><div style="font:700 11px/1.2 ${SANS};letter-spacing:.14em;text-transform:uppercase;color:${C.bronze};margin-bottom:10px">${esc(b.title)}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${b.lines.map(([k, v]) => `<tr><td style="padding:5px 0;font:13px/1.5 ${SANS};color:${C.muted};width:120px" valign="top">${esc(k)}</td><td style="padding:5px 0;font:700 14px/1.5 ${SANS};color:${C.ink}">${nl(v)}</td></tr>`).join("")}</table>${b.note ? `<div style="font:12.5px/1.5 ${SANS};color:${C.muted};margin-top:8px">${esc(b.note)}</div>` : ""}</div>`;
    case "note": { const bg = b.tone === "green" ? C.greenBg : b.tone === "amber" ? C.amberBg : "#FFF8EA", fg = b.tone === "green" ? C.green : b.tone === "amber" ? C.amber : "#6B4F22"; return `<div style="background:${bg};border-radius:14px;padding:14px 16px;margin:0 0 18px;font:14px/1.55 ${SANS};color:${fg}">${nl(b.text)}</div>`; }
    case "steps": return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px">${b.rows.map(([t, s], i) => `<tr><td width="40" valign="top" style="padding:6px 0"><div style="width:28px;height:28px;border-radius:50%;background:${C.maroon};color:#fff;font:700 13px/28px ${SANS};text-align:center">${i + 1}</div></td><td style="padding:6px 0;font:700 14px/1.4 ${SANS};color:${C.ink}">${esc(t)}<div style="font:400 13px/1.45 ${SANS};color:${C.muted}">${esc(s)}</div></td></tr>`).join("")}</table>`;
    case "button": return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 ${b.secondary?.length ? 10 : 20}px"><tr><td style="background:${C.maroon};border-radius:12px"><a href="${esc(b.href)}" style="display:inline-block;padding:14px 26px;font:700 15px/1 ${SANS};color:#fff;text-decoration:none">${esc(b.label)}</a></td></tr></table>${b.secondary?.length ? `<p style="margin:0 0 20px;font:13.5px/1.8 ${SANS}">${b.secondary.map(([l, h]) => `<a href="${esc(h)}" style="color:${C.bronze};font-weight:700;text-decoration:none">${esc(l)} &rarr;</a>`).join("&nbsp;&nbsp;&nbsp;")}</p>` : ""}`;
    case "links": return `<div style="font:700 11px/1.2 ${SANS};letter-spacing:.14em;text-transform:uppercase;color:${C.bronze};margin:4px 0 8px">${esc(b.title)}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:18px">${b.rows.map(([l, h]) => `<tr><td style="padding:9px 0;border-top:1px solid ${C.line}"><a href="${esc(h)}" style="font:600 14px/1.4 ${SANS};color:${C.ink};text-decoration:none">📄 ${esc(l)}</a></td><td align="right" style="padding:9px 0;border-top:1px solid ${C.line}"><a href="${esc(h)}" style="font:700 13px/1.4 ${SANS};color:${C.bronze};text-decoration:none">Open</a></td></tr>`).join("")}</table>`;
    case "image": return `<a href="${esc(b.href)}" style="display:block;text-decoration:none;margin:0 0 ${b.caption ? 6 : 18}px"><img src="${esc(b.src)}" width="536" alt="${esc(b.alt)}" style="display:block;width:100%;max-width:536px;height:auto;border:0;border-radius:16px"></a>${b.caption ? `<p style="margin:0 0 18px;font:12.5px/1.5 ${SANS};color:${C.muted};text-align:center">${esc(b.caption)}</p>` : ""}`;
    case "taxi": return `<div style="background:${C.paper};border:1px dashed ${C.bronze};border-radius:16px;padding:16px 18px;margin:0 0 18px"><div style="font:700 11px/1.2 ${SANS};letter-spacing:.14em;text-transform:uppercase;color:${C.bronze};margin-bottom:10px">🚕 Show this to your taxi driver</div><div dir="rtl" lang="ar" style="font:700 21px/1.6 Tahoma, Arial, sans-serif;color:${C.ink};text-align:right">${esc(b.ar)}</div><div style="font:13px/1.5 ${SANS};color:${C.muted};margin-top:6px">${esc(b.en)}</div></div>`;
    case "routes": return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px">${b.rows.map(([ic, t, d]) => `<tr><td width="48" valign="top" style="padding:10px 0;border-top:1px solid ${C.line}"><div style="width:36px;height:36px;border-radius:12px;background:#F6EEDF;font:18px/36px ${SANS};text-align:center">${ic}</div></td><td style="padding:10px 0;border-top:1px solid ${C.line};font:700 14.5px/1.4 ${SANS};color:${C.ink}">${esc(t)}<div style="font:400 13px/1.5 ${SANS};color:${C.muted}">${esc(d)}</div></td></tr>`).join("")}</table>`;
    case "reviews": return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 18px">${b.rows.map(([l, h], i) => `<tr><td style="padding:5px 0"><a href="${esc(h)}" style="display:block;border-radius:12px;padding:14px 18px;font:700 15px/1.2 ${SANS};text-decoration:none;${i === 0 ? `background:${C.maroon};color:#fff` : `border:1.5px solid ${C.line};color:${C.ink};background:#fff`}">${i === 0 ? "★★★★★&nbsp;&nbsp;" : ""}${esc(l)}<span style="float:right">&rarr;</span></a></td></tr>`).join("")}</table>`;
  }
}

function blockText(b: Block): string {
  switch (b.t) {
    case "p": return b.text;
    case "facts": return b.rows.map(([k, v, s]) => `${k}: ${v}${s ? ` (${s})` : ""}`).join("\n");
    case "list": return (b.title ? b.title.toUpperCase() + "\n" : "") + b.rows.map(([d, t, s]) => `- ${d}: ${t}${s ? ` — ${s}` : ""}`).join("\n");
    case "money": return b.rows.map(([k, v]) => `${k}: ${v}`).join("\n");
    case "box": return `${b.title.toUpperCase()}\n` + b.lines.map(([k, v]) => `${k}: ${v}`).join("\n") + (b.note ? `\n${b.note}` : "");
    case "note": return b.text;
    case "steps": return b.rows.map(([t, s], i) => `${i + 1}. ${t} — ${s}`).join("\n");
    case "button": return `${b.label}: ${b.href}` + (b.secondary ?? []).map(([l, h]) => `\n${l}: ${h}`).join("");
    case "links": return `${b.title.toUpperCase()}\n` + b.rows.map(([l, h]) => `${l}: ${h}`).join("\n");
    case "reviews": return b.rows.map(([l, h]) => `${l}: ${h}`).join("\n");
    case "image": return `${b.alt}: ${b.href}`;
    case "taxi": return `FOR YOUR TAXI DRIVER\n${b.ar}\n(${b.en})`;
    case "routes": return b.rows.map(([, t, d]) => `- ${t}: ${d}`).join("\n");
  }
}

// ---------------------------------------------------------------- dark mode
// Each colour in the email gets a class, and a dark palette replaces it when the reader's phone or mail app is in dark mode
// (Apple Mail, iOS Mail, Outlook). Apps that ignore this (Gmail) invert the light design themselves.
const DARK: [RegExp, string, string][] = [
  [/background:#F3EBDE/i, "em-page", "background:#140709"],
  [/background:#fff(fff)?(;|$)/i, "em-card", "background:#221013"],
  [/background:#FAF6EF/i, "em-paper", "background:#2C171B"],
  [/background:#F6EEDF/i, "em-chip", "background:#3A2418"],
  [/background:#FFF8EA/i, "em-note", "background:#33240F"],
  [/background:#E7F3EC/i, "em-ngreen", "background:#10291B"],
  [/background:#FBF0DF/i, "em-namber", "background:#33230E"],
  [/background:#3C161A/i, "em-btn", "background:#D4B57C;color:#2A0F13"],
  [/color:#24161A/i, "em-ink", "color:#F5ECE6"],
  [/color:#7A6A62/i, "em-muted", "color:#CDBBB4"],
  [/color:#A59A8C/i, "em-faint", "color:#A8948E"],
  [/(^|;)\s*color:#8B6D38/i, "em-gold", "color:#E2C690"],
  [/color:#6B4F22/i, "em-noteink", "color:#F1D9A6"],
  [/(^|;)\s*color:#17784A/i, "em-green", "color:#7DDBA8"],
  [/(^|;)\s*color:#A0661D/i, "em-amber", "color:#F2C27A"],
  [/(^|;)\s*color:#3C161A/i, "em-maroon", "color:#EBDCC0"],
  [/border[^;]*#E9DFD0/i, "em-line", "border-color:#3D262A"],
  [/border[^;]*#8B6D38/i, "em-bline", "border-color:#D4B57C"],
];
const DARK_CSS = (() => {
  const rules = DARK.map(([, c, css]) => `.${c}{${css.split(";").map((d) => `${d}!important`).join(";")}}`).join("");
  const og = DARK.map(([, c, css]) => `[data-ogsc] .${c}{${css.split(";").filter((d) => d.startsWith("color") || d.startsWith("border")).map((d) => `${d}!important`).join(";")}}[data-ogsb] .${c}{${css.split(";").filter((d) => d.startsWith("background")).map((d) => `${d}!important`).join(";")}}`).join("");
  return `:root{color-scheme:light dark;supported-color-schemes:light dark}@media (prefers-color-scheme: dark){${rules}.em-btn a{color:#2A0F13!important}}${og.replace(/\[data-og(sc|sb)\] \.[\w-]+\{\}/g, "")}`;
})();
function darkClasses(html: string): string {
  return html.replace(/<([a-z0-9]+)([^>]*?)\sstyle="([^"]*)"/gi, (all, tag: string, attrs: string, style: string) => {
    const cls = DARK.filter(([re]) => re.test(style)).map(([, c]) => c);
    if (!cls.length || /\sclass="/.test(attrs)) return all;
    return `<${tag}${attrs} class="${cls.join(" ")}" style="${style}"`;
  });
}

export function renderEmail(e: Built, st: Settings): { html: string; text: string } {
  const site = siteUrl();
  const wa = st.whatsapp ? `+${st.whatsapp.replace(/\D/g, "")}` : "";
  const title = e.name ? `${esc(e.title)}<span style="color:${C.gold};font-style:italic">${esc(e.name)}</span>${esc(e.end ?? ".")}` : esc(e.title);
  let html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>${esc(e.subject)}</title><style>${DARK_CSS}</style></head>
<body style="margin:0;padding:0;background:${C.cream}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(e.preheader)}&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.cream}"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
<tr><td style="background:${C.dark};background-image:linear-gradient(160deg,#4A1C21,${C.dark});border-radius:22px 22px 0 0;padding:28px 32px 30px">
  <img src="${site}/brand/logo-light.png" width="118" alt="The Royal Nile Residence · Aswan" style="display:block;width:118px;height:auto;border:0;margin-bottom:22px">
  <div style="font:700 11px/1.2 ${SANS};letter-spacing:.16em;text-transform:uppercase;color:${C.gold}">${esc(e.kicker)}</div>
  <h1 style="margin:10px 0 0;font:400 30px/1.15 ${SERIF};color:#fff">${title}</h1>
  ${e.intro ? `<p style="margin:12px 0 0;font:15px/1.6 ${SANS};color:#E6D6D2">${nl(e.intro)}</p>` : ""}
</td></tr>
<tr><td style="background:#ffffff;border-radius:0 0 22px 22px;padding:28px 32px 18px">
  ${e.blocks.map(blockHtml).join("\n")}
  <p style="margin:6px 0 10px;font:14px/1.6 ${SANS};color:${C.muted}">Questions? Just reply to this email${wa ? ` or message us on <a href="https://wa.me/${wa.replace("+", "")}" style="color:${C.bronze};font-weight:700;text-decoration:none">WhatsApp ${esc(wa)}</a>` : ""}.</p>
</td></tr>
<tr><td align="center" style="padding:22px 20px 8px;font:12px/1.7 ${SANS};color:${C.muted}">
  <div style="font:400 13px/1.4 ${SERIF};letter-spacing:.2em;color:${C.maroon}">THE ROYAL NILE RESIDENCE</div>
  ${esc(st.address)}<br><a href="${site}" style="color:${C.bronze};text-decoration:none">${site.replace(/^https?:\/\//, "")}</a>${wa ? ` · WhatsApp ${esc(wa)}` : ""}
</td></tr>
</table></td></tr></table></body></html>`;
  html = darkClasses(html);
  const text = [`${e.title}${e.name ? `${e.name}${e.end ?? "."}` : ""}`, e.intro, "", ...e.blocks.map(blockText).flatMap((x) => [x, ""]), `Questions? Reply to this email${wa ? ` or WhatsApp ${wa}` : ""}.`, "", "The Royal Nile Residence", st.address, site].filter((x, i, a) => !(x === "" && a[i - 1] === "")).join("\n");
  return { html, text };
}

// ---------------------------------------------------------------- content
export type Ctx = { b: Booking; items: Item[]; payments: Payment[]; st: Settings; payment?: Payment; item?: Item; summary?: DailySummary };
export type DailySummary = { today: string; arrivals: Booking[]; departures: Booking[]; action: Booking[]; arrange: { title: string; date: string; time: string; guest: string; ref: string }[]; inHouse: Booking[] };

const first = (b: Booking) => (b.name || "").trim().split(/\s+/)[0] || "";
const hold = (ms: number | null) => (ms ? new Date(ms).toLocaleString("en-GB", { timeZone: "Africa/Cairo", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "");
const paidOf = (ps: Payment[]) => ps.filter((p) => p.status === "CONFIRMED").reduce((a, p) => a + p.amountUsd, 0);
const METHOD: Record<string, string> = { CASH: "Cash", INSTAPAY: "InstaPay", TRANSFER: "Bank transfer", CARD: "Card", AGENCY: "Agency / platform", REFUND: "Refund" };

function stayFacts(c: Ctx): Block {
  const { b, st } = c;
  return { t: "facts", rows: [["Check-in", fmtLong(b.checkIn), `from ${st.checkInTime}`], ["Check-out", fmtLong(b.checkOut), `by ${st.checkOutTime}`], ["Stay", `${b.nights} night${b.nights === 1 ? "" : "s"}`, "Nile-view apartment · 3 bedrooms"], ["Guests", String(b.guests), `Booking ${b.ref}`]] };
}
function plans(c: Ctx, title = "Your plans in Aswan"): Block | null {
  const live = c.items.filter((i) => i.status !== "CANCELLED");
  if (!live.length) return null;
  return { t: "list", title, rows: live.map((i) => [fmtDay(i.date), `${i.title}${i.qty > 1 ? ` × ${i.qty}` : ""}`, `${i.time ? i.time : "Time to be confirmed"}${i.status === "ARRANGED" || i.status === "DONE" ? " · arranged ✓" : ""}${i.note ? ` · ${i.note}` : ""}`]) };
}
function money(c: Ctx): Block {
  const { b, payments, st } = c; const paid = paidOf(payments); const bal = Math.round((b.totalUsd - paid) * 100) / 100;
  const rows: [string, string, ("bold" | "green" | "amber")?][] = [[`Stay (${b.nights} × ${usd(b.nightlyUsd)})`, usd(b.stayUsd)]];
  if (b.extrasUsd) rows.push(["Experiences", usd(b.extrasUsd)]);
  if (b.cleaningUsd) rows.push(["Cleaning", usd(b.cleaningUsd)]);
  rows.push(["Total", `${usd(b.totalUsd)} (≈ ${fmtMoney(b.totalUsd, "EGP", st.rates)})`, "bold"]);
  if (paid) rows.push(["Paid", usd(paid), "green"]);
  if (bal > 0 && paid) rows.push(["Balance, on arrival", usd(bal), "amber"]);
  return { t: "money", rows };
}
function payBox(c: Ctx, amount: number): Block {
  const { st, b } = c; const lines: [string, string][] = [["Amount", `${usd(amount)} (≈ ${fmtMoney(amount, "EGP", st.rates)})`]];
  if (st.instapay) lines.push(["InstaPay", st.instapay]);
  if (st.bankDetails) lines.push(["Bank transfer", st.bankDetails]);
  lines.push(["Reference", b.ref]);
  return { t: "box", title: "Pay the deposit", lines, note: st.paymentNote };
}
const tripUrl = (b: Booking) => `${siteUrl()}/trip/${b.token}`;
const pdf = (b: Booking, doc: string) => `${siteUrl()}/trip/${b.token}/pdf/${doc}`;
const reviewPage = (b: Booking) => `${siteUrl()}/review?b=${b.token}`;
const bookAgain = (b: Booking) => `${siteUrl()}/book?in=${b.checkIn}&out=${b.checkOut}&guests=${b.guests}`;
const admin = (b: Booking) => `${siteUrl()}/admin/bookings/${b.id}`;
const directions = (st: Settings) => `https://www.google.com/maps/dir/?api=1&destination=${st.mapLat},${st.mapLng}`;
const mapImage = (): Block => ({ t: "image", src: `${siteUrl()}/brand/aswan-arrival-map.jpg`, href: "", alt: "Map: how to get to The Royal Nile Residence in Aswan" });
/** The guest's own pickup, if they booked one for the arrival day. */
const pickupOf = (c: Ctx) => c.items.find((i) => i.status !== "CANCELLED" && /pickup|transfer/i.test(i.title) && i.date === c.b.checkIn);

export function buildEmail(kind: EmailKind, c: Ctx): Built {
  const { b, st } = c;
  const paid = paidOf(c.payments); const bal = Math.round((b.totalUsd - paid) * 100) / 100;
  const depLeft = Math.max(0, Math.round((b.depositUsd - paid) * 100) / 100);
  const pl = plans(c);
  const B = (x: (Block | null | false | undefined)[]) => x.filter(Boolean) as Block[];
  switch (kind) {
    case "g_received": return {
      subject: `Your dates are held — booking ${b.ref}`, preheader: `Pay the ${usd(depLeft || b.depositUsd)} deposit to confirm ${fmtRange(b.checkIn, b.checkOut)}.`,
      kicker: "Booking received", title: "Almost there, ", name: first(b),
      intro: `Your dates at The Royal Nile Residence are held${b.holdUntil ? ` until ${hold(b.holdUntil)} (Aswan time)` : ""}. Pay the deposit to confirm your stay.`,
      blocks: B([stayFacts(c), payBox(c, depLeft || b.depositUsd), { t: "steps", rows: [["Send the deposit", "By InstaPay or bank transfer, with your booking reference."], ["Upload your receipt", "On your trip page — a photo or screenshot is fine."], ["We confirm", "Usually within a few hours. You'll get an email straight away."]] },
        { t: "button", label: "Open your trip page", href: tripUrl(b), secondary: [["Booking summary (PDF)", pdf(b, "booking")], ["Invoice (PDF)", pdf(b, "invoice")]] }, pl, money(c)]) };
    case "g_request": return {
      subject: `We've got your request — ${b.ref}`, preheader: "We'll message you on WhatsApp shortly to arrange everything.",
      kicker: "Request received", title: "Thank you, ", name: first(b),
      intro: `We'll message you on WhatsApp${b.phone ? ` (${b.phone})` : ""} shortly. Your dates are held${b.holdUntil ? ` until ${hold(b.holdUntil)} (Aswan time)` : ""} while we talk.`,
      blocks: B([stayFacts(c), pl, money(c), { t: "button", label: "Open your trip page", href: tripUrl(b) }]) };
    case "g_receipt": return {
      subject: `Receipt received — ${b.ref}`, preheader: "We're checking your payment now.",
      kicker: "Receipt received", title: "Thank you, ", name: first(b),
      intro: "We've received your payment receipt and we're checking it now. This usually takes a few hours. We'll email you as soon as your stay is confirmed.",
      blocks: B([stayFacts(c), { t: "button", label: "Open your trip page", href: tripUrl(b) }]) };
    case "g_rejected": return {
      subject: `We couldn't match your payment — ${b.ref}`, preheader: "Please check the transfer or send a new receipt.",
      kicker: "Payment not found", title: "Sorry, ", name: first(b),
      intro: `We couldn't find the payment from your receipt in our account yet. Your dates are still held${b.holdUntil ? ` until ${hold(b.holdUntil)} (Aswan time)` : ""}.`,
      blocks: B([{ t: "note", tone: "amber", text: "Please check the amount and the account it was sent to, then upload a new receipt — or message us on WhatsApp and we'll sort it out together." }, payBox(c, depLeft || b.depositUsd), { t: "button", label: "Upload a new receipt", href: tripUrl(b) }]) };
    case "g_confirmed": {
      const rc = receiptable(c.payments);
      return {
        subject: `Confirmed ✓ Your stay in Aswan · ${fmtRange(b.checkIn, b.checkOut)}`, preheader: `Booking ${b.ref} is confirmed. Here's everything you need.`,
        kicker: "Booking confirmed", title: "Aswan is waiting for you, ", name: first(b),
        intro: "Your stay at The Royal Nile Residence is confirmed. Your trip page has your days, times, directions and — closer to the date — the door details.",
        blocks: B([stayFacts(c), money(c), pl, { t: "button", label: "Open your trip page", href: tripUrl(b), secondary: [["Add to calendar", `${siteUrl()}/trip/${b.token}/calendar`]] },
          { t: "links", title: "Your documents", rows: [["Booking confirmation", pdf(b, "booking")], ["Invoice", pdf(b, "invoice")], ...rc.map((p, i): [string, string] => [`Receipt ${i + 1} · ${usd(p.amountUsd)}`, pdf(b, `receipt-${p.id}`)])] },
          st.cancellationPolicy ? { t: "note", text: st.cancellationPolicy } : null]) };
    }
    case "g_directions": {
      const pk = pickupOf(c);
      const arr = b.arrival ? ` We have you arriving: ${b.arrival}.` : "";
      return {
        subject: `How to get to The Royal Nile Residence 🗺️ · ${fmtDay(b.checkIn)}`, preheader: "Map, taxi note in Arabic and the easiest route from the airport, station or your cruise.",
        kicker: "Getting here", title: "Finding us is easy, ", name: first(b),
        intro: `We're on the Corniche in Aswan, about 2 minutes from Tolip Aswan Hotel. Check-in is from ${st.checkInTime} on ${fmtLong(b.checkIn)}.${arr}`,
        blocks: B([{ ...mapImage(), href: directions(st), caption: "Tap the map for turn-by-turn directions in Google Maps." } as Block,
          pk ? { t: "note", tone: "green", text: `✓ Your pickup is booked for ${fmtDay(pk.date)}${pk.time ? ` at ${pk.time}` : ""}. ${pk.note ? `${pk.note.replace(/\.?$/, ".")} ` : "A driver will wait with your name sign "}${pk.note ? "" : "and "}${pk.note ? "They'll" : ""}${pk.note ? " bring you straight to the door." : "bring you straight to the door."}` }
            : { t: "note", text: "Would you like us to pick you up? Reply with your flight or train and we'll arrange a driver to wait with your name — no haggling, local price." },
          { t: "routes", rows: [["✈", "From Aswan Airport", "About 20 km, 30–40 minutes by car. Taxis wait outside arrivals — agree the price before you get in, or let us arrange your driver."], ["🚆", "From the railway station", "About 1 km, 5–10 minutes by car along the Corniche. A short taxi or tuk-tuk ride."], ["⛴", "From a Nile cruise", "Most boats moor along the Corniche, a few minutes away. We can also drop you at your boat on the last day."], ["📍", "When you arrive", "Message us on WhatsApp when you're on your way — we'll meet you at the building."]] },
          { t: "taxi", ar: st.addressArabic, en: st.address },
          { t: "button", label: "Open directions in Google Maps", href: directions(st), secondary: [["Your trip page", tripUrl(b)], ["Add to calendar", `${siteUrl()}/trip/${b.token}/calendar`]] },
          { t: "p", text: "The door details (building, floor and key) come in a separate email 2 days before you arrive." }]) };
    }
    case "g_payment": {
      const p = c.payment!;
      return {
        subject: `Payment received — ${usd(p.amountUsd)} · ${b.ref}`, preheader: bal > 0 ? `Balance left: ${usd(bal)}.` : "Your stay is fully paid.",
        kicker: "Payment received", title: "Thank you, ", name: first(b),
        intro: `We've received your payment of ${usd(p.amountUsd)} by ${(METHOD[p.method] ?? p.method).toLowerCase()}.`,
        blocks: B([money(c), bal <= 0 ? { t: "note", tone: "green", text: "Your stay is fully paid. Nothing more to pay on arrival." } : null,
          { t: "button", label: "Download your receipt", href: pdf(b, `receipt-${p.id}`), secondary: [["Invoice", pdf(b, "invoice")], ["Trip page", tripUrl(b)]] }]) };
    }
    case "g_hold_reminder": return {
      subject: `Your dates are held for a few more hours — ${b.ref}`, preheader: `Pay the deposit before ${hold(b.holdUntil)} to keep ${fmtRange(b.checkIn, b.checkOut)}.`,
      kicker: "Friendly reminder", title: first(b) ? "Still coming, " : "Still coming?", name: first(b), end: "?",
      intro: `We're holding ${fmtRange(b.checkIn, b.checkOut)} for you until ${hold(b.holdUntil)} (Aswan time). After that the dates go back on sale.`,
      blocks: B([payBox(c, depLeft || b.depositUsd), { t: "button", label: "Upload your receipt", href: tripUrl(b) }, { t: "p", text: "Need more time? Just reply or message us on WhatsApp and we'll hold them a little longer." }]) };
    case "g_hold_expired": return {
      subject: `Your held dates were released — ${b.ref}`, preheader: "You can still book if the dates are free.",
      kicker: "Dates released", title: "We missed you, ", name: first(b),
      intro: `We didn't receive the deposit in time, so ${fmtRange(b.checkIn, b.checkOut)} went back on sale. If you'd still like to come, you can book again in a minute — or message us.`,
      blocks: B([{ t: "button", label: "Check the dates again", href: bookAgain(b) }, { t: "note", text: "Already paid? Reply to this email with your receipt and we'll sort it out straight away." }]) };
    case "g_updated": return {
      subject: `Your booking was updated — ${b.ref}`, preheader: `${fmtRange(b.checkIn, b.checkOut)} · ${b.guests} guests · total ${usd(b.totalUsd)}`,
      kicker: "Booking updated", title: "Here's your updated stay, ", name: first(b),
      intro: "We've made a change to your booking. Here are the latest details.",
      blocks: B([stayFacts(c), pl, money(c), { t: "button", label: "Open your trip page", href: tripUrl(b), secondary: [["Updated invoice", pdf(b, "invoice")]] }]) };
    case "g_arranged": {
      const i = c.item!;
      return {
        subject: `${i.title} is arranged — ${fmtDay(i.date)}${i.time ? ` at ${i.time}` : ""}`, preheader: "All set with our local partner.",
        kicker: "Experience arranged", title: `${i.title}`, intro: `It's all arranged for ${fmtLong(i.date)}${i.time ? ` at ${i.time}` : ""}${i.qty > 1 ? ` for ${i.qty} people` : ""}.`,
        blocks: B([i.note ? { t: "note", tone: "green", text: i.note } : null, { t: "p", text: "Pickup is from The Royal Nile Residence unless we tell you otherwise. If your plans change, message us and we'll move it." }, pl, { t: "button", label: "See all your plans", href: tripUrl(b) }]) };
    }
    case "g_pre_arrival": return {
      subject: `See you on ${fmtDay(b.checkIn)}! Arrival details for your stay`, preheader: `Check-in from ${st.checkInTime}. Everything you need to find us.`,
      kicker: "See you soon", title: "Your Aswan stay is nearly here, ", name: first(b),
      intro: `Check-in is from ${st.checkInTime} on ${fmtLong(b.checkIn)}. Here's how to find us and what's planned.`,
      blocks: B([{ ...mapImage(), href: directions(st) } as Block, st.arrivalInfo ? { t: "box", title: "Arrival details", lines: [["Address", st.address], ["Check-in", `from ${st.checkInTime}`], ["How to get in", st.arrivalInfo]] } : { t: "box", title: "Arrival details", lines: [["Address", st.address], ["Check-in", `from ${st.checkInTime}`]] },
        { t: "button", label: "Get directions", href: st.mapsUrl || `https://www.google.com/maps/dir/?api=1&destination=${st.mapLat},${st.mapLng}`, secondary: [["Trip page", tripUrl(b)]] },
        b.arrival ? { t: "note", text: `We have your arrival as: ${b.arrival}. If that changes, just let us know.` } : { t: "note", text: "Tell us your flight, train or arrival time so we can be ready (and arrange a pickup if you like)." },
        pl, bal > 0 ? { t: "money", rows: [["To pay on arrival", `${usd(bal)} (≈ ${fmtMoney(bal, "EGP", st.rates)})`, "amber"]] } : null]) };
    case "g_checked_in": return {
      subject: `Welcome to The Royal Nile Residence, ${first(b) || "and welcome to Aswan"}`, preheader: "Everything you need during your stay.",
      kicker: "Welcome home", title: "Welcome to Aswan, ", name: first(b),
      intro: "We hope you love the view. Anything you need during your stay — a felucca, a taxi, a recommendation — just message us.",
      blocks: B([st.arrivalInfo ? { t: "note", text: st.arrivalInfo } : null, pl, st.houseRules ? { t: "box", title: "House rules", lines: [["", st.houseRules]] } : null, { t: "button", label: "Your trip page", href: tripUrl(b) }]) };
    case "g_review": {
      const links = REVIEW_PLATFORMS.map(([k, l]): [string, string] => [k === "google" ? "Review us on Google" : `Review us on ${l}`, k === "google" ? googleReviewUrl(st) : st.reviewLinks?.[k] ?? ""]).filter(([, h]) => !!h);
      return {
        subject: `Thank you for staying with us, ${first(b) || "friend"} 🌅`, preheader: "One minute of your time helps a small Aswan business a lot.",
        kicker: "Thank you", title: "Shukran, ", name: first(b),
        intro: "Thank you for staying at The Royal Nile Residence. We hope Aswan treated you well. If you have one minute, a short review helps other travellers find us — and means a lot to our small team.",
        blocks: B([{ t: "reviews", rows: links }, { t: "p", text: "Something we could do better? Reply to this email — we read every message." }, { t: "button", label: "Book your next stay", href: `${siteUrl()}/book` }]) };
    }
    case "g_cancelled": return {
      subject: `Your booking ${b.ref} has been cancelled`, preheader: `${fmtRange(b.checkIn, b.checkOut)} is no longer booked.`,
      kicker: "Booking cancelled", title: "Your booking was cancelled", intro: `Booking ${b.ref} for ${fmtRange(b.checkIn, b.checkOut)} has been cancelled.`,
      blocks: B([paid > 0 ? { t: "note", text: `You paid ${usd(paid)}. ${st.cancellationPolicy}` } : null, { t: "p", text: "If this is a mistake or you'd like new dates, reply to this email or message us on WhatsApp — we'd love to welcome you another time." }, { t: "button", label: "See available dates", href: `${siteUrl()}/book` }]) };

    // ---------------- owner
    case "a_new": return {
      subject: `New booking ${b.ref} · ${b.name} · ${fmtRange(b.checkIn, b.checkOut)}`, preheader: `${b.guests} guests · ${usd(b.totalUsd)} · ${b.status === "REQUEST" ? "wants to talk on WhatsApp" : "will pay the deposit"}`,
      kicker: "New booking", title: `${b.name}`, intro: `${fmtRange(b.checkIn, b.checkOut)} · ${b.nights} nights · ${b.guests} guests · ${b.status === "REQUEST" ? "wants to talk on WhatsApp first" : "will pay the deposit by transfer"}.`,
      blocks: B([{ t: "facts", rows: [["Phone", b.phone || "—"], ["Email", b.email || "—"], ["Country", b.country || "—"], ["Arrival", b.arrival || "—"]] }, pl, money(c), b.notes ? { t: "note", text: `Guest says: ${b.notes}` } : null,
        { t: "button", label: "Open the booking", href: admin(b) }]) };
    case "a_receipt": return {
      subject: `Receipt to check · ${b.ref} · ${b.name}`, preheader: `Deposit ${usd(b.depositUsd)} — check your bank or InstaPay, then confirm.`,
      kicker: "Receipt uploaded", title: `${b.name} sent a receipt`, intro: `For ${b.ref} · ${fmtRange(b.checkIn, b.checkOut)}. Deposit due: ${usd(b.depositUsd)} (≈ ${fmtMoney(b.depositUsd, "EGP", st.rates)}).`,
      blocks: B([{ t: "steps", rows: [["Open the receipt", "On the booking page, under Money."], ["Check your bank or InstaPay", "Make sure the money really arrived."], ["Confirm or reject", "Confirming sends the guest their confirmation automatically."]] }, { t: "button", label: "Check the receipt", href: admin(b) }]) };
    case "a_egypt_knight": return {
      subject: `Egypt Knight booked ${b.ref} · ${b.name} · ${fmtRange(b.checkIn, b.checkOut)}`, preheader: `${b.guests} guests · ${usd(b.totalUsd)} (partner price)`,
      kicker: "Egypt Knight Tours", title: "New booking from Egypt Knight", intro: `${b.name} · ${b.guests} guests · ${fmtRange(b.checkIn, b.checkOut)} (${b.nights} nights). Total ${usd(b.totalUsd)} at the partner price.`,
      blocks: B([b.staffNotes ? { t: "note", text: b.staffNotes } : null, b.notes ? { t: "note", text: `Notes: ${b.notes}` } : null, { t: "button", label: "Open the booking", href: admin(b) }]) };
    case "a_hold_expired": return {
      subject: `Hold expired · ${b.ref} · ${b.name} — dates free again`, preheader: `${fmtRange(b.checkIn, b.checkOut)} is back on sale.`,
      kicker: "Hold expired", title: `${b.name} didn't pay in time`, intro: `${fmtRange(b.checkIn, b.checkOut)} is free again on the website. If they still want it, open the booking and press “Hold 24h more” or confirm it.`,
      blocks: B([{ t: "button", label: "Open the booking", href: admin(b), secondary: b.phone ? [["WhatsApp the guest", `https://wa.me/${b.phone.replace(/\D/g, "")}`]] : [] }]) };
    case "a_daily": {
      const s = c.summary!;
      const row = (x: Booking): [string, string, string] => [fmtDay(x.checkIn), x.name, `${x.ref} · ${x.guests} guests${x.arrival ? ` · ${x.arrival}` : ""}`];
      return {
        subject: `Today at the residence · ${fmtDay(s.today)}`, preheader: `${s.arrivals.length} arriving · ${s.departures.length} leaving · ${s.action.length} need you · ${s.arrange.length} to arrange`,
        kicker: `Morning summary · ${fmtLong(s.today)}`, title: "Good morning", intro: `${s.arrivals.length} arriving soon · ${s.departures.length} leaving · ${s.action.length} need you · ${s.arrange.length} to arrange.`,
        blocks: B([s.action.length ? { t: "list", title: "Needs your action", rows: s.action.map((x): [string, string, string] => [x.status === "RECEIPT_SENT" ? "Receipt" : "Deposit", x.name, `${x.ref} · ${fmtRange(x.checkIn, x.checkOut)}`]) } : null,
          s.arrivals.length ? { t: "list", title: "Arriving today & tomorrow", rows: s.arrivals.map(row) } : null,
          s.inHouse.length ? { t: "list", title: "Staying now", rows: s.inHouse.map((x): [string, string, string] => [`until ${fmtDay(x.checkOut)}`, x.name, x.ref]) } : null,
          s.departures.length ? { t: "list", title: "Leaving today", rows: s.departures.map((x): [string, string, string] => [fmtDay(x.checkOut), x.name, x.ref]) } : null,
          s.arrange.length ? { t: "list", title: "To arrange (next 3 days)", rows: s.arrange.map((x): [string, string, string] => [fmtDay(x.date), x.title, `${x.time || "no time yet"} · ${x.guest} (${x.ref})`]) } : null,
          { t: "button", label: "Open the admin", href: `${siteUrl()}/admin` }]) };
    }
  }
}

// ---------------------------------------------------------------- sending
export type SendResult = { status: "sent" | "skipped" | "failed" | "duplicate"; error?: string };

/**
 * Sends one email for one booking, once per `key`. Never throws — email must never break a booking.
 * `force` (a button press in the admin) sends even for platform guests and even if it was sent before.
 */
export async function notify(kind: EmailKind, bookingId: number, o: { key?: string; paymentId?: number; itemId?: number; force?: boolean; to?: string; summary?: DailySummary } = {}): Promise<SendResult> {
  try {
    const st = await getSettings();
    const meta = EMAILS.find((e) => e.kind === kind)!;
    if (!o.force && st.emailsOff?.includes(kind)) return { status: "skipped", error: "switched off" };
    const b = bookingId ? await getBooking(bookingId) : null;
    if (meta.to === "guest" && !b) return { status: "skipped", error: "booking not found" };
    if (meta.to === "guest" && !o.force && b && PLATFORM_SOURCES.includes(b.source)) return { status: "skipped", error: "booked through a platform" };
    if (!emailReady()) return { status: "skipped", error: "email is not set up yet" };
    const to = o.to ?? (meta.to === "guest" ? b!.email : alertTo(st.email));
    if (!to) return { status: "skipped", error: meta.to === "guest" ? "guest has no email" : "no owner email" };
    const key = o.force ? `${kind}:${bookingId}:manual:${Date.now()}` : (o.key ?? `${kind}:${bookingId}`);
    const seen = await one("SELECT id FROM email_log WHERE key = ?", [key]);
    if (seen) return { status: "duplicate" };
    const [items, payments] = b ? await Promise.all([getItems(b.id), getPayments(b.id)]) : [[], []];
    const ctx: Ctx = { b: b ?? ({} as Booking), items, payments, st, payment: payments.find((p) => p.id === o.paymentId), item: items.find((i) => i.id === o.itemId), summary: o.summary };
    if (kind === "g_payment" && !ctx.payment) return { status: "skipped", error: "payment not found" };
    if (kind === "g_arranged" && !ctx.item) return { status: "skipped", error: "experience not found" };
    const e = buildEmail(kind, ctx);
    const { html, text } = renderEmail(e, st);
    // Claim the key first so two requests at the same moment can't both send.
    try { await run("INSERT INTO email_log (key, kind, booking_id, to_addr, subject, status, created_at) VALUES (?, ?, ?, ?, ?, 'SENDING', ?)", [key, kind, bookingId || null, to, e.subject, Date.now()]); }
    catch { return { status: "duplicate" }; }
    const r = await sendEmailResult({ to, subject: e.subject, text, html, replyTo: meta.to === "guest" ? (st.email || undefined) : (b?.email || undefined) });
    await run("UPDATE email_log SET status = ?, error = ? WHERE key = ?", [r.ok ? "SENT" : "FAILED", r.error ?? "", key]);
    if (b) await logEvent(b.id, r.ok ? `Email sent to ${meta.to === "guest" ? "guest" : "owner"}: ${meta.name}` : `Email not sent (${meta.name}): ${r.error}`);
    if (!r.ok) return { status: "failed", error: r.error };
    return { status: "sent" };
  } catch (err) {
    return { status: "failed", error: err instanceof Error ? err.message : "error" };
  }
}

/** Sample data so the owner can preview and test each email from the admin. */
export async function sampleCtx(kind: EmailKind): Promise<Ctx> {
  const st = await getSettings();
  const today = todayInEgypt();
  const b: Booking = { id: 0, ref: "RN-1234", token: "sample", status: kind === "g_confirmed" ? "CONFIRMED" : "AWAITING_DEPOSIT", source: "WEBSITE", checkIn: addDays(today, 12), checkOut: addDays(today, 16), guests: 4, name: "Sarah Thompson", email: "sarah@example.com", phone: "+44 7700 900123", country: "United Kingdom", arrival: "Flight MS 95, lands 13:40", notes: "Celebrating our anniversary!",
    nightlyUsd: st.nightlyUsd, nights: 4, stayUsd: st.nightlyUsd * 4, cleaningUsd: st.cleaningUsd, extrasUsd: 70, totalUsd: st.nightlyUsd * 4 + st.cleaningUsd + 70, depositUsd: Math.round((st.nightlyUsd * 4 + st.cleaningUsd + 70) * st.depositPct) / 100, payMethod: "TRANSFER", currency: "USD", holdUntil: Date.now() + 5 * 3600_000, staffNotes: "", seen: true, partnerRef: "", createdAt: Date.now(), updatedAt: Date.now() };
  const items: Item[] = [{ id: 1, bookingId: 0, experienceId: 1, title: "Airport or train pickup", date: b.checkIn, time: "13:40", qty: 1, unit: "GROUP", priceUsd: 10, lineUsd: 10, costUsd: 0, partnerId: null, status: "ARRANGED", note: "Driver Ahmed will wait at arrivals with your name" }, { id: 2, bookingId: 0, experienceId: 2, title: "Sunset felucca on the Nile", date: addDays(b.checkIn, 1), time: "16:30", qty: 4, unit: "PERSON", priceUsd: 15, lineUsd: 60, costUsd: 0, partnerId: null, status: "TO_ARRANGE", note: "" }];
  const payments: Payment[] = kind === "g_confirmed" || kind === "g_payment" ? [{ id: 7, bookingId: 0, amountUsd: b.depositUsd, method: "INSTAPAY", status: "CONFIRMED", receiptId: null, note: "", createdAt: Date.now() }] : [];
  const summary: DailySummary = { today, arrivals: [{ ...b, checkIn: today }], departures: [], action: [{ ...b, ref: "RN-5678", name: "Jonas Müller", status: "RECEIPT_SENT" }], arrange: [{ title: "Sunset felucca on the Nile", date: addDays(today, 1), time: "16:30", guest: "Sarah Thompson", ref: "RN-1234" }], inHouse: [] };
  return { b, items, payments, st, payment: payments[0], item: items[0], summary };
}

/** Sends a sample of one email to the owner (for the "Send me a test" button). */
export async function sendTest(kind: EmailKind, to: string): Promise<SendResult> {
  const ctx = await sampleCtx(kind);
  const e = buildEmail(kind, ctx); const { html, text } = renderEmail(e, ctx.st);
  const r = await sendEmailResult({ to, subject: `[Test] ${e.subject}`, html, text });
  await run("INSERT INTO email_log (key, kind, booking_id, to_addr, subject, status, error, created_at) VALUES (?, ?, NULL, ?, ?, ?, ?, ?)", [`test:${kind}:${Date.now()}`, kind, to, `[Test] ${e.subject}`, r.ok ? "SENT" : "FAILED", r.error ?? "", Date.now()]);
  return r.ok ? { status: "sent" } : { status: "failed", error: r.error };
}

// ---------------------------------------------------------------- daily / timed emails
/**
 * Timed emails: hold reminders and expiries, arrival details 2 days before, review requests after check-out,
 * and the owner's morning summary. Safe to run as often as you like — each email goes out once.
 */
export async function sweep(now = Date.now()): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  const count = (k: string, r: SendResult) => { if (r.status === "sent") out[k] = (out[k] ?? 0) + 1; };
  const today = todayInEgypt();
  const ids = async (sql: string, args: (string | number)[]) => await all<{ id: number; hold_until?: number; check_in?: string }>(sql, args);

  for (const r of await ids("SELECT id, hold_until FROM bookings WHERE status IN ('REQUEST','AWAITING_DEPOSIT') AND hold_until > ? AND hold_until <= ?", [now, now + 6 * 3600_000]))
    count("hold_reminder", await notify("g_hold_reminder", Number(r.id), { key: `g_hold_reminder:${r.id}:${r.hold_until}` }));
  for (const r of await ids("SELECT id, hold_until FROM bookings WHERE status IN ('REQUEST','AWAITING_DEPOSIT') AND hold_until <= ? AND hold_until > ?", [now, now - 3 * 86400_000])) {
    count("hold_expired", await notify("g_hold_expired", Number(r.id), { key: `g_hold_expired:${r.id}:${r.hold_until}` }));
    count("hold_expired_owner", await notify("a_hold_expired", Number(r.id), { key: `a_hold_expired:${r.id}:${r.hold_until}` }));
  }
  for (const r of await ids("SELECT id, check_in FROM bookings WHERE status = 'CONFIRMED' AND check_in >= ? AND check_in <= ?", [today, addDays(today, 5)]))
    count("directions", await notify("g_directions", Number(r.id), { key: `g_directions:${r.id}:${r.check_in}` }));
  for (const r of await ids("SELECT id, check_in FROM bookings WHERE status = 'CONFIRMED' AND check_in > ? AND check_in <= ?", [today, addDays(today, 2)]))
    count("pre_arrival", await notify("g_pre_arrival", Number(r.id), { key: `g_pre_arrival:${r.id}:${r.check_in}` }));
  for (const r of await ids("SELECT id FROM bookings WHERE status IN ('CONFIRMED','CHECKED_IN','COMPLETED') AND check_out < ? AND check_out >= ?", [today, addDays(today, -4)]))
    count("review", await notify("g_review", Number(r.id), { key: `g_review:${r.id}` }));

  // Owner's morning summary (from 06:00 Aswan time, once a day, only when there's something to tell).
  const hour = Number(new Date(now).toLocaleString("en-GB", { timeZone: "Africa/Cairo", hour: "numeric", hour12: false }));
  if (hour >= 6) {
    const { toBooking, toArrange } = await import("./data");
    const live = "status IN ('CONFIRMED','CHECKED_IN','RECEIPT_SENT')";
    const [arr, dep, act, inh, arrange] = await Promise.all([
      all(`SELECT * FROM bookings WHERE ${live} AND check_in >= ? AND check_in <= ? ORDER BY check_in`, [today, addDays(today, 1)]),
      all(`SELECT * FROM bookings WHERE status IN ('CONFIRMED','CHECKED_IN') AND check_out = ?`, [today]),
      all(`SELECT * FROM bookings WHERE status = 'RECEIPT_SENT' OR (status IN ('REQUEST','AWAITING_DEPOSIT') AND hold_until > ?) ORDER BY created_at`, [now]),
      all(`SELECT * FROM bookings WHERE status = 'CHECKED_IN' AND check_out > ?`, [today]),
      toArrange(3),
    ]);
    const summary: DailySummary = { today, arrivals: arr.map(toBooking), departures: dep.map(toBooking), action: act.map(toBooking), inHouse: inh.map(toBooking), arrange: arrange.map((i) => ({ title: i.title, date: i.date, time: i.time, guest: i.guest, ref: i.ref })) };
    if (summary.arrivals.length + summary.departures.length + summary.action.length + summary.arrange.length + summary.inHouse.length > 0)
      count("daily", await notify("a_daily", 0, { key: `a_daily:${today}`, summary }));
  }
  return out;
}

/** Runs the timed emails at most every 20 minutes, piggy-backing on normal page visits (on top of the daily cron). */
export async function sweepIfDue(now = Date.now()) {
  try {
    const last = await one<{ value: string }>("SELECT value FROM settings WHERE key = '_sweepAt'");
    if (last && now - Number(last.value) < 20 * 60_000) return;
    await run("INSERT INTO settings (key, value) VALUES ('_sweepAt', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", [String(now)]);
    await sweep(now);
  } catch { /* never break a page */ }
}
