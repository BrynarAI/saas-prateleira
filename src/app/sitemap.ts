import type { MetadataRoute } from "next";

const site = process.env.AUTH_URL ?? "https://donodavenda.jezreel.dev";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${site}/` }];
}
