import type { MetadataRoute } from "next";

const BASE_URL = "https://loksewaplus-sepia.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  // Only the truly public, unauthenticated pages — everything under
  // /app and /admin requires a session and isn't meant to be indexed.
  const routes = ["", "/signin", "/signup", "/forgot", "/terms", "/privacy"];

  return routes.map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : 0.5,
  }));
}
