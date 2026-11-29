import type { Metadata } from "next";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { one } from "@/lib/db";
import { createSession, getSession } from "@/lib/auth";
import { allow, clientIp } from "@/lib/notify";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

async function login(fd: FormData) {
  "use server";
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const pass = String(fd.get("password") ?? "");
  const ip = clientIp(await headers());
  if (!(await allow(`login:${ip}`, 10, 15 * 60_000))) redirect("/admin/login?e=many");
  const u = await one<{ id: number; email: string; name: string; hash: string; role: string }>("SELECT id, email, name, hash, role FROM users WHERE email = ?", [email]);
  if (!u || !(await bcrypt.compare(pass, String(u.hash)))) redirect("/admin/login?e=1");
  await createSession({ uid: Number(u.id), email: String(u.email), name: String(u.name), role: String(u.role) });
  redirect("/admin");
}

export default async function Login({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  if (await getSession()) redirect("/admin");
  const { e } = await searchParams;
  return (
    <main className="ad-login">
      <div className="ad-login-art">
        <img className="bg" src="/photos/feluccas.webp" alt="" />
        <img src="/brand/logo-light.png" alt="The Royal Nile Residence, Aswan" width={170} height={128} style={{ width: 170, height: "auto" }} />
        <div><h2>Run the residence<br />from <i>anywhere</i>.</h2><p>Bookings, payments, experiences and partners — in one place, on your phone or laptop.</p></div>
      </div>
      <div className="ad-login-f">
        <form action={login}>
          <img src="/brand/mark.png" alt="" width={54} height={44} style={{ width: 54, height: "auto" }} />
          <h1>Welcome back</h1>
          <p className="muted mt8">Sign in to the Royal Nile admin.</p>
          {e ? <div className="ad-flash bad mt16">{e === "many" ? "Too many attempts. Please wait 15 minutes." : "Wrong email or password."}</div> : null}
          <label className="field mt24"><span>Email</span><input name="email" type="email" autoComplete="username" required /></label>
          <label className="field mt16"><span>Password</span><input name="password" type="password" autoComplete="current-password" required /></label>
          <button className="btn btn-navy btn-block mt24" type="submit" style={{ borderRadius: 14 }}>Sign in</button>
          <p className="small muted mt24" style={{ textAlign: "center" }}>theroyalnile.com · Private area</p>
        </form>
      </div>
    </main>
  );
}
