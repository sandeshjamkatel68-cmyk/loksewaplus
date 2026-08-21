import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";

const BASE_URL = "https://www.loksewaplus.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Only the truly public, unauthenticated pages — everything under
  // /app and /admin requires a session and isn't meant to be indexed.
  const staticRoutes = ["", "/exams", "/signin", "/signup", "/forgot", "/terms", "/privacy", "/contact"];

  const supabase = await createClient();
  const { data: categories } = await supabase
    .from("categories")
    .select("slug, levels(slug, subjects(slug))")
    .eq("is_active", true);

  const examRoutes: string[] = [];
  for (const cat of categories ?? []) {
    examRoutes.push(`/exams/${cat.slug}`);
    for (const level of cat.levels ?? []) {
      for (const subject of level.subjects ?? []) {
        examRoutes.push(`/exams/${cat.slug}/${level.slug}/${subject.slug}`);
      }
    }
  }

  return [...staticRoutes, ...examRoutes].map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : route.startsWith("/exams/") && route.split("/").length > 3 ? 0.8 : 0.5,
  }));
}
