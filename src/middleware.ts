// Sends visitors on the old *.vercel.app production address to https://theroyalnile.com.
// www ↔ non-www is left to Vercel's Domains settings (doing it here too caused a redirect loop).
// Only page visits (GET/HEAD) are moved; API calls are left alone so nothing breaks while partners update their settings.
import { NextResponse, type NextRequest } from "next/server";

const DOMAIN = "theroyalnile.com";

export function middleware(req: NextRequest) {
  if (process.env.VERCEL_ENV !== "production") return NextResponse.next();
  if (req.method !== "GET" && req.method !== "HEAD") return NextResponse.next();
  const host = (req.headers.get("host") ?? "").toLowerCase().split(":")[0];
  if (host === DOMAIN || host === `www.${DOMAIN}` || req.nextUrl.pathname.startsWith("/api/")) return NextResponse.next();
  if (host.endsWith(".vercel.app")) {
    const url = new URL(req.nextUrl.pathname + req.nextUrl.search, `https://${DOMAIN}`);
    return NextResponse.redirect(url, 308);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/|favicon|icon|apple-icon|brand/|photos/).*)"] };
