import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Nothing behind auth is worth crawling, and admin surfaces
        // shouldn't be indexable even though middleware already blocks
        // unauthenticated access to them.
        disallow: ["/app/", "/admin/", "/api/", "/auth/", "/mfa", "/reset"],
      },
    ],
    sitemap: "https://loksewaplus-sepia.vercel.app/sitemap.xml",
  };
}
