import type { MetadataRoute } from "next";

const base = process.env.NEXT_PUBLIC_APP_URL ?? "https://pharmacovigilance-signal-detection.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ["", "data", "signals", "drugs", "events", "temporal", "nlp", "methods"];
  return routes.map((route) => ({
    url: `${base}/${route}`,
    lastModified: new Date("2026-12-06"),
    changeFrequency: "monthly",
    priority: route === "" ? 1 : 0.8,
  }));
}
