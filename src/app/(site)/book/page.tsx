import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { listExperiences, loadTaken } from "@/lib/data";
import { getCurrency } from "@/lib/view";
import { todayInEgypt, isISODate } from "@/lib/dates";
import BookingPlanner from "@/components/BookingPlanner";
import { freeWindows } from "@/lib/availability";

export const dynamic = "force-dynamic";
export const metadata: Metadata = pageMeta({ path: "/book", title: "Book direct — best price, no booking fees", description: "Check free dates and book The Royal Nile Residence in Aswan direct: no platform fees, a small deposit to confirm and the rest on arrival. Add trips at local prices." });

export default async function Book({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const [st, exps, cur, taken] = await Promise.all([getSettings(), listExperiences(), getCurrency(), loadTaken()]);
  const today = todayInEgypt();
  const inD = isISODate(one("in")) && one("in") >= today ? one("in") : "";
  const outD = inD && isISODate(one("out")) && one("out") > inD ? one("out") : "";
  const g = Math.min(st.maxGuests, Math.max(1, Math.floor(Number(one("guests")) || 2)));
  return (
    <BookingPlanner
      today={today}
      taken={[...taken].sort()}
      windows={freeWindows(taken, today, Math.max(3, st.minNights), 4)}
      initial={{ checkIn: inD, checkOut: outD, guests: g }}
      currency={cur}
      rates={st.rates}
      rules={{ nightlyUsd: st.nightlyUsd, cleaningUsd: st.cleaningUsd, depositPct: st.depositPct, minNights: st.minNights, maxGuests: st.maxGuests, maxNights: st.maxNights }}
      holdHours={st.holdHours}
      whatsapp={st.whatsapp}
      experiences={exps.map((e) => ({ id: e.id, slug: e.slug, title: e.title, summary: e.summary, duration: e.duration, timeHint: e.timeHint, image: e.image, category: e.category, priceUsd: e.priceUsd, costUsd: 0, unit: e.unit, partnerId: null }))}
    />
  );
}
