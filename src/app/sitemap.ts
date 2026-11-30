import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const site = siteUrl();
  const now = new Date();
  const page = (p: string, priority: number, freq: "daily" | "weekly" | "monthly" = "weekly") => ({ url: `${site}${p}`, lastModified: now, changeFrequency: freq, priority });
  return [
    { ...page("", 1, "daily"), alternates: { languages: { en: `${site}/`, ar: `${site}/ar` } } },
    { ...page("/ar", 0.9, "daily"), alternates: { languages: { en: `${site}/`, ar: `${site}/ar` } } },
    page("/book", 0.9, "daily"), page("/stay", 0.8), page("/experiences", 0.8), page("/book-direct", 0.8), page("/aswan-guide", 0.8, "monthly"),
    page("/getting-here", 0.7), page("/terms", 0.3, "monthly"), page("/privacy", 0.2, "monthly"),
  ];
}
