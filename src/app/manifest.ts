import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "The Royal Nile Residence, Aswan", short_name: "Royal Nile",
    description: "Nile-view apartment in Aswan — book direct.",
    start_url: "/", display: "standalone", background_color: "#F7F0E5", theme_color: "#3C161A",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
