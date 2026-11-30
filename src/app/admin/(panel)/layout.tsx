import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { one } from "@/lib/db";
import { todayInEgypt, fmtDay } from "@/lib/dates";
import AdminNav, { AdminTabs } from "@/components/AdminNav";
import { Icon, Avatar } from "@/components/AdminUI";
import { logout } from "./actions";
import { after } from "next/server";
import { sweepIfDue } from "@/lib/emails";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const s = await requireStaff();
  after(() => sweepIfDue());
  const n = await one<{ c: number }>("SELECT COUNT(*) AS c FROM bookings WHERE seen = 0 OR status = 'RECEIPT_SENT'");
  const attention = Number(n?.c ?? 0);
  const who = s.name || s.email.split("@")[0];
  return (
    <div className="ad">
      <input type="checkbox" id="ad-menu" className="ad-menu-t" aria-hidden="true" />
      <aside className="ad-side">
        <div className="ad-brand">
          <Link href="/admin" className="ad-logo"><img src="/brand/mark-light.png" alt="" width={44} height={36} /><span><b>The Royal Nile</b><small>Residence · Admin</small></span></Link>
          <label htmlFor="ad-menu" className="ad-x" aria-label="Close menu"><Icon name="x" size={20} /></label>
        </div>
        <Link href="/admin/bookings/new" className="ad-new"><Icon name="plus" size={18} stroke={2.2} />New booking</Link>
        <AdminNav attention={attention} owner={s.role === "OWNER"} />
        <div className="ad-me">
          <Avatar name={who} size={38} />
          <div><b>{who}</b><small>{s.role === "OWNER" ? "Owner" : "Team"} · {s.email}</small></div>
          <form action={logout}><button type="submit" className="ad-icon-btn" title="Sign out" aria-label="Sign out"><Icon name="out" size={18} /></button></form>
        </div>
      </aside>
      <label htmlFor="ad-menu" className="ad-scrim" aria-hidden="true" />
      <div className="ad-body">
        <header className="ad-top">
          <Link href="/admin" className="ad-top-logo"><img src="/brand/mark.png" alt="The Royal Nile" width={38} height={31} /></Link>
          <form action="/admin/bookings" className="ad-search" role="search">
            <Icon name="search" size={17} />
            <input name="q" placeholder="Search guest, booking ref or phone…" aria-label="Search bookings" />
            <input type="hidden" name="f" value="all" />
          </form>
          <span className="ad-date"><Icon name="calendar" size={15} />{fmtDay(todayInEgypt())} · Aswan</span>
          <a className="ad-top-btn" href="/" target="_blank" rel="noopener"><Icon name="globe" size={17} /><span>Website</span></a>
          <Link className="ad-top-btn ad-bell" href="/admin/bookings?f=action" aria-label={`${attention} need attention`}><Icon name="alert" size={17} />{attention ? <em>{attention}</em> : null}</Link>
        </header>
        <main className="ad-main">{children}</main>
      </div>
      <AdminTabs attention={attention} />
    </div>
  );
}
