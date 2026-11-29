// The site's public address. The live site is always https://theroyalnile.com, even if NEXT_PUBLIC_SITE_URL
// is forgotten in Vercel. Preview deployments and local runs use their own address.
export const DOMAIN = "theroyalnile.com";
export function siteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim()
    || (process.env.VERCEL_ENV === "production" ? `https://${DOMAIN}` : process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "")
    || (process.env.NODE_ENV === "production" ? `https://${DOMAIN}` : "http://localhost:3000");
  return raw.replace(/\/+$/, "");
}
