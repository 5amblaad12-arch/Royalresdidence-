// Search engine helpers: page metadata (canonical + English/Arabic alternates) and structured data (JSON-LD)
// so Google understands the residence as a bookable lodging in Aswan with prices, location, photos and FAQs.
import type { Metadata } from "next";
import { siteUrl } from "./site";
import { googleReviewUrl, type Settings } from "./settings";

export const BRAND = "The Royal Nile Residence";
export const BRAND_AR = "رويال نايل ريزيدنس";

/** Metadata for a public page: title, description, canonical link, language alternates and share card. */
export function pageMeta(o: { path: string; title: string; description: string; absolute?: boolean; lang?: "en" | "ar"; image?: string }): Metadata {
  const ar = o.lang === "ar";
  const img = o.image ?? (ar ? "/brand/og-ar.jpg" : "/brand/og.jpg");
  return {
    title: o.absolute ? { absolute: o.title } : o.title,
    description: o.description,
    alternates: { canonical: o.path, languages: o.path === "/" || o.path === "/ar" ? { en: "/", ar: "/ar", "x-default": "/" } : undefined },
    openGraph: { type: "website", siteName: BRAND, title: o.title, description: o.description, url: o.path, locale: ar ? "ar_EG" : "en_GB", alternateLocale: ar ? ["en_GB"] : ["ar_EG"], images: [{ url: img, width: 1200, height: 630, alt: ar ? "شقة مطلة على النيل في أسوان" : "Nile-view apartment in Aswan" }] },
    twitter: { card: "summary_large_image", title: o.title, description: o.description, images: [img] },
  };
}

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

/** The residence as a LodgingBusiness: what Google shows in search and maps. */
export function businessLd(st: Settings, lang: "en" | "ar" = "en") {
  const site = siteUrl();
  const sameAs = [googleReviewUrl(st), ...Object.entries(st.reviewLinks ?? {}).filter(([k, v]) => k !== "google" && v).map(([, v]) => v)].filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    "@id": `${site}/#residence`,
    name: BRAND, alternateName: BRAND_AR, url: site, inLanguage: lang,
    description: lang === "ar"
      ? "شقة خاصة ٣ غرف نوم بمساحة ١٢٠ م² بإطلالة مباشرة على النيل في أسوان، تتسع حتى ٦ ضيوف. احجز مباشرة بدون عمولة."
      : "A private 3-bedroom, 120 m² apartment with direct Nile views in Aswan for up to 6 guests. Book direct with no fees and add feluccas, Philae and Abu Simbel at local prices.",
    image: ["/photos/panorama.webp", "/photos/balcony.webp", "/photos/twin_wide.webp", "/photos/king.webp", "/photos/feluccas.webp"].map((p) => site + p),
    logo: `${site}/brand/icon-512.png`,
    telephone: `+${st.whatsapp}`,
    email: st.email || undefined,
    priceRange: `From $${st.nightlyUsd} per night (whole apartment)`,
    currenciesAccepted: "USD, EUR, EGP",
    paymentAccepted: "InstaPay, bank transfer, cash",
    address: { "@type": "PostalAddress", streetAddress: "Corniche El Nil", addressLocality: "Aswan", addressRegion: "Aswan Governorate", addressCountry: "EG" },
    geo: { "@type": "GeoCoordinates", latitude: st.mapLat, longitude: st.mapLng },
    hasMap: st.mapsUrl || `https://www.google.com/maps/search/?api=1&query=${st.mapLat},${st.mapLng}`,
    checkinTime: st.checkInTime, checkoutTime: st.checkOutTime,
    numberOfRooms: 3,
    availableLanguage: ["English", "Arabic"],
    amenityFeature: ["Nile view", "Balcony", "Free Wi-Fi", "Air conditioning", "Kitchen", "Washing machine", "Elevator", "TV"].map((name) => ({ "@type": "LocationFeatureSpecification", name, value: true })),
    containsPlace: { "@type": "Accommodation", name: lang === "ar" ? "شقة ٣ غرف نوم مطلة على النيل" : "3-bedroom Nile-view apartment", numberOfBedrooms: 3, numberOfBathroomsTotal: 1, floorSize: { "@type": "QuantitativeValue", value: 120, unitCode: "MTK" }, occupancy: { "@type": "QuantitativeValue", maxValue: st.maxGuests } },
    makesOffer: { "@type": "Offer", url: `${site}/book`, priceCurrency: "USD", price: st.nightlyUsd, priceSpecification: { "@type": "UnitPriceSpecification", price: st.nightlyUsd, priceCurrency: "USD", unitText: "night" }, availability: "https://schema.org/InStock" },
    potentialAction: { "@type": "ReserveAction", target: `${site}/book`, name: "Book direct" },
    sameAs: sameAs.length ? sameAs : undefined,
  };
}

export const websiteLd = () => ({ "@context": "https://schema.org", "@type": "WebSite", "@id": `${siteUrl()}/#website`, url: siteUrl(), name: BRAND, alternateName: BRAND_AR, inLanguage: ["en", "ar"] });

export const faqLd = (qa: [string, string][]) => ({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qa.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });

export const crumbsLd = (items: [string, string][]) => ({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: siteUrl() + path })) });
