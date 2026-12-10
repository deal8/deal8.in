import type { MetadataRoute } from "next";
import { readDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://deal8.in";
  const db = readDb();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: new Date(), changeFrequency: "hourly", priority: 1.0 },
    { url: `${baseUrl}/about`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${baseUrl}/disclosure`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${baseUrl}/privacy`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${baseUrl}/contact`, changeFrequency: "monthly", priority: 0.4 },
  ];

  const collectionRoutes: MetadataRoute.Sitemap = db.collections.map((c) => ({
    url: `${baseUrl}/collections/${c.slug}`,
    lastModified: new Date(),
    changeFrequency: "daily",
    priority: 0.8,
  }));

  const dealRoutes: MetadataRoute.Sitemap = db.deals
    .filter((d) => d.status !== "expired")
    .map((d) => ({
      url: `${baseUrl}/deal/${d.slug}`,
      lastModified: new Date(d.updatedAt),
      changeFrequency: "daily",
      priority: 0.9,
    }));

  return [...staticRoutes, ...collectionRoutes, ...dealRoutes];
}
