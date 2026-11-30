"use client";
// Admin navigation: grouped sidebar links (desktop + slide-out menu on phones) and the phone tab bar.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./AdminIcon";

type Item = [href: string, label: string, icon: string, badge?: number];

const isOn = (path: string, h: string) => (h === "/admin" ? path === "/admin" : path === h || path.startsWith(h + "/"));
const close = () => { const t = document.getElementById("ad-menu") as HTMLInputElement | null; if (t) t.checked = false; };

export default function AdminNav({ attention, owner }: { attention: number; owner: boolean }) {
  const path = usePathname();
  const groups: [string, Item[]][] = [
    ["Run the house", [["/admin", "Today", "home"], ["/admin/bookings", "Bookings", "list", attention], ["/admin/calendar", "Calendar", "calendar"]]],
    ["Sell more", [["/admin/experiences", "Experiences", "spark"], ["/admin/partners", "Local partners", "users"], ["/admin/egypt-knight", "Egypt Knight", "link"]]],
  ];
  if (owner) groups.push(["Setup", [["/admin/settings", "Settings & prices", "settings"], ["/admin/emails", "Emails", "mail"], ["/admin/reviews", "Reviews", "star"]]]);
  return (
    <nav className="ad-nav" aria-label="Admin">
      {groups.map(([g, items]) => (
        <div key={g} className="ad-nav-g">
          <div className="ad-nav-l">{g}</div>
          {items.map(([h, t, ic, n]) => (
            <Link key={h} href={h} onClick={close} className={`ad-nav-i ${isOn(path, h) ? "on" : ""}`} aria-current={isOn(path, h) ? "page" : undefined}>
              <Icon name={ic} size={18} /><span>{t}</span>{n ? <em>{n}</em> : null}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}

export function AdminTabs({ attention }: { attention: number }) {
  const path = usePathname();
  const tabs: Item[] = [["/admin", "Today", "home"], ["/admin/bookings", "Bookings", "list", attention]];
  const tabs2: Item[] = [["/admin/calendar", "Calendar", "calendar"]];
  const T = ([h, t, ic, n]: Item) => (
    <Link key={h} href={h} className={`ad-tab ${isOn(path, h) && !(h === "/admin/bookings" && path === "/admin/bookings/new") ? "on" : ""}`}>
      <span><Icon name={ic} size={21} />{n ? <em>{n}</em> : null}</span>{t}
    </Link>
  );
  return (
    <nav className="ad-tabs" aria-label="Quick menu">
      {tabs.map(T)}
      <Link href="/admin/bookings/new" className="ad-tab ad-tab-new" aria-label="New booking"><span><Icon name="plus" size={24} stroke={2.4} /></span></Link>
      {tabs2.map(T)}
      <label htmlFor="ad-menu" className="ad-tab"><span><Icon name="menu" size={21} /></span>More</label>
    </nav>
  );
}
