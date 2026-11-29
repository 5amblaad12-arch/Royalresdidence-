import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const site = siteUrl();
  return ["", "/stay", "/experiences", "/getting-here", "/book", "/terms"].map((p) => ({ url: `${site}${p}`, changeFrequency: "weekly", priority: p ? 0.7 : 1 }));
}
