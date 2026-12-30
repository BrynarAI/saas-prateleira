import type { MetadataRoute } from "next";

const site = process.env.AUTH_URL ?? "https://donodavenda.jezreel.dev";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/app/"] }],
    sitemap: `${site}/sitemap.xml`,
  };
}
