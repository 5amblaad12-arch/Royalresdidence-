// Guest reviews the owner copies in from Google, Tripadvisor, Booking.com or Airbnb, shown on the website.
import { all, run } from "./db";

export type Review = { id: number; name: string; country: string; platform: string; rating: number; text: string; stayed: string; url: string; active: boolean; sort: number };
export const PLATFORM_LABEL: Record<string, string> = { GOOGLE: "Google", TRIPADVISOR: "Tripadvisor", BOOKING: "Booking.com", AIRBNB: "Airbnb", FACEBOOK: "Facebook", DIRECT: "Guest" };

const toReview = (r: Record<string, unknown>): Review => ({ id: Number(r.id), name: String(r.name ?? ""), country: String(r.country ?? ""), platform: String(r.platform ?? "GOOGLE"), rating: Number(r.rating ?? 5), text: String(r.text ?? ""), stayed: String(r.stayed ?? ""), url: String(r.url ?? ""), active: Number(r.active) === 1, sort: Number(r.sort ?? 0) });

export async function listReviews(activeOnly = true): Promise<Review[]> {
  return (await all(`SELECT * FROM reviews ${activeOnly ? "WHERE active = 1" : ""} ORDER BY sort, created_at DESC`)).map(toReview);
}
export async function saveReview(r: Omit<Review, "id"> & { id?: number }) {
  const args = [r.name, r.country, r.platform, Math.max(1, Math.min(5, Math.round(r.rating))), r.text, r.stayed, r.url, r.active ? 1 : 0, r.sort];
  if (r.id) await run("UPDATE reviews SET name = ?, country = ?, platform = ?, rating = ?, text = ?, stayed = ?, url = ?, active = ?, sort = ? WHERE id = ?", [...args, r.id]);
  else await run("INSERT INTO reviews (name, country, platform, rating, text, stayed, url, active, sort, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)", [...args, Date.now()]);
}
export async function deleteReview(id: number) { await run("DELETE FROM reviews WHERE id = ?", [id]); }
