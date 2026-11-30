// Sends visitors on the old *.vercel.app production address to https://theroyalnile.com.
// www ↔ non-www is left to Vercel's Domains settings (doing it here too caused a redirect loop).
// Only page visits (GET/HEAD) are moved; API calls are left alone so nothing breaks while partners update their settings.
import { NextResponse, type NextRequest } from "next/server";

const DOMAIN = "theroyalnile.com";

export function middleware(req: NextRequest) {
  const host = (req.headers.get("host") ?? "").toLowerCase().split(":")[0];
  const move = process.env.VERCEL_ENV === "production" && (req.method === "GET" || req.method === "HEAD") && host.endsWith(".vercel.app") && !req.nextUrl.pathname.startsWith("/api/");
  if (move) return NextResponse.redirect(new URL(req.nextUrl.pathname + req.nextUrl.search, `https://${DOMAIN}`), 308);
  // Let the page know its path, so the Arabic pages are served with lang="ar" dir="rtl".
  const h = new Headers(req.headers); h.set("x-path", req.nextUrl.pathname);
  return NextResponse.next({ request: { headers: h } });
}

export const config = { matcher: ["/((?!_next/|favicon|icon|apple-icon|brand/|photos/).*)"] };
