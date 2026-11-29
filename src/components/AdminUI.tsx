// Shared building blocks for the admin: icons, page header, avatars, stat tiles, money bar, status pill.
import type { ReactNode } from "react";
import { STATUS_LABEL } from "@/lib/data";

export { Icon } from "./AdminIcon";
import { Icon } from "./AdminIcon";

const AV = ["#3C161A", "#8B6D38", "#5E2A2F", "#2F6B57", "#7A4E2D", "#4B3B6B", "#A0661D", "#2C5F7C"];
export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const parts = (name || "?").trim().split(/\s+/);
  const ini = ((parts[0]?.[0] ?? "?") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
  let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return <span className="ad-av" style={{ width: size, height: size, fontSize: size * 0.36, background: AV[h % AV.length] }} aria-hidden="true">{ini}</span>;
}

export function PageHead({ kicker, title, sub, children, back }: { kicker?: ReactNode; title: ReactNode; sub?: ReactNode; children?: ReactNode; back?: [string, string] }) {
  return (
    <div className="ad-head">
      <div className="ad-head-t">
        {back ? <a className="ad-back" href={back[0]}><Icon name="left" size={15} />{back[1]}</a> : null}
        {kicker ? <div className="ad-kicker">{kicker}</div> : null}
        <h1>{title}</h1>
        {sub ? <p>{sub}</p> : null}
      </div>
      {children ? <div className="ad-head-a">{children}</div> : null}
    </div>
  );
}

export function Card({ title, icon, aside, children, className = "", id, pad = true }: { title?: ReactNode; icon?: string; aside?: ReactNode; children: ReactNode; className?: string; id?: string; pad?: boolean }) {
  return (
    <section className={`ad-card ${pad ? "" : "flush"} ${className}`} id={id}>
      {title ? <div className="ad-card-h">{icon ? <span className="ad-ico"><Icon name={icon} size={17} /></span> : null}<h2>{title}</h2>{aside ? <div className="ad-card-aside">{aside}</div> : null}</div> : null}
      {children}
    </section>
  );
}

export function Stat({ icon, label, value, note, tone, children }: { icon: string; label: string; value: ReactNode; note?: ReactNode; tone?: "gold" | "green" | "amber" | "maroon"; children?: ReactNode }) {
  return (
    <div className={`ad-stat ${tone ?? ""}`}>
      <span className="ad-stat-i"><Icon name={icon} size={18} /></span>
      <div className="ad-stat-b"><small>{label}</small><b>{value}</b>{note ? <span>{note}</span> : null}</div>
      {children}
    </div>
  );
}

/** Round progress ring (0–100). */
export function Ring({ pct, size = 64 }: { pct: number; size?: number }) {
  const r = 26, c = 2 * Math.PI * r, p = Math.max(0, Math.min(100, pct));
  return (
    <svg className="ad-ring" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r={r} fill="none" stroke="currentColor" strokeOpacity=".12" strokeWidth="7" />
      <circle cx="32" cy="32" r={r} fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${(c * p) / 100} ${c}`} transform="rotate(-90 32 32)" />
      <text x="32" y="36.5" textAnchor="middle" fontSize="14" fontWeight="700" fill="currentColor">{Math.round(p)}%</text>
    </svg>
  );
}

export function PayBar({ paid, total }: { paid: number; total: number }) {
  const pct = total > 0 ? Math.max(0, Math.min(100, (paid / total) * 100)) : 0;
  return <span className={`ad-paybar ${pct >= 99.5 ? "full" : ""}`} title={`${Math.round(pct)}% paid`}><i style={{ width: `${pct}%` }} /></span>;
}

const TONE: Record<string, string> = { REQUEST: "amber", AWAITING_DEPOSIT: "amber", RECEIPT_SENT: "blue", CONFIRMED: "green", CHECKED_IN: "teal", COMPLETED: "grey", CANCELLED: "red" };
export function Status({ s, label }: { s: string; label?: string }) {
  return <span className={`ad-pill ${TONE[s] ?? "grey"}`}><i />{label ?? STATUS_LABEL[s] ?? s}</span>;
}
export function Pill({ tone = "grey", children }: { tone?: string; children: ReactNode }) {
  return <span className={`ad-pill ${tone}`}><i />{children}</span>;
}

export function Empty({ icon = "spark", title, children }: { icon?: string; title: string; children?: ReactNode }) {
  return <div className="ad-empty"><span><Icon name={icon} size={22} /></span><b>{title}</b>{children ? <p>{children}</p> : null}</div>;
}

export function Flash({ m, bad }: { m?: string; bad?: boolean }) {
  if (!m) return null;
  return <div className={`ad-flash ${bad ? "bad" : ""}`}><Icon name={bad ? "alert" : "check"} size={17} />{m}</div>;
}
