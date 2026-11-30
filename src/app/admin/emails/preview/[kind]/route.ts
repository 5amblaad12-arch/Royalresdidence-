// Shows an email exactly as guests (or the owner) receive it, filled with sample details.
import { getSession } from "@/lib/auth";
import { isEmailKind, sampleCtx, buildEmail, renderEmail } from "@/lib/emails";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const s = await getSession();
  if (!s) return new Response("Please sign in", { status: 401 });
  const { kind } = await params;
  if (!isEmailKind(kind)) return new Response("Not found", { status: 404 });
  const c = await sampleCtx(kind);
  const e = buildEmail(kind, c);
  const { html } = renderEmail(e, c.st);
  const bar = `<div style="position:sticky;top:0;z-index:9;background:#2A0F13;color:#fff;font:600 13px/1.4 -apple-system,Segoe UI,Arial,sans-serif;padding:10px 16px">Preview with sample details · <b>Subject:</b> ${e.subject.replace(/</g, "&lt;")}</div>`;
  return new Response(html.replace("<body style=\"margin:0;padding:0;background:#F3EBDE\">", `<body style="margin:0;padding:0;background:#F3EBDE">${bar}`), { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" } });
}
