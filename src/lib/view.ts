// Helpers for public pages: the guest's chosen currency and price formatting.
import { cookies, headers } from "next/headers";
import { isCurrency, fmtMoney, type Currency, type Rates } from "./money";

const EURO = new Set(["AT", "BE", "CY", "DE", "EE", "ES", "FI", "FR", "GR", "HR", "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PT", "SI", "SK"]);
/** The guest's currency: their own choice, otherwise a guess from where they are (Egypt → EGP, eurozone → EUR). */
export async function getCurrency(): Promise<Currency> {
  const c = (await cookies()).get("cur")?.value;
  if (isCurrency(c)) return c;
  const country = ((await headers()).get("x-vercel-ip-country") ?? "").toUpperCase();
  return country === "EG" ? "EGP" : EURO.has(country) ? "EUR" : "USD";
}

export function pricer(cur: Currency, rates: Rates) {
  return (usd: number) => fmtMoney(usd, cur, rates);
}
