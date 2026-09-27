import type { MetadataRoute } from "next";
import { createPublicClient } from "@/lib/supabase/public";

const BASE_URL = "https://www.loksewaplus.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Only the truly public, unauthenticated pages — everything under
  // /app and /admin requires a session and isn't meant to be indexed.
  const staticRoutes = ["", "/categories", "/syllabus", "/syllabus/kharidar", "/syllabus/nayab-subba", "/syllabus/section-officer", "/about", "/signup", "/terms", "/privacy", "/contact"];

  // Only categories/levels/subjects with at least one published,
  // non-empty set — the same categories_with_content/levels_with_content/
  // subjects_with_content views the browsing UI already uses (migration
  // 0037) to hide empty branches. Submitting empty/thin-content pages to
  // search engines is exactly the kind of thing that hurts SEO, and with
  // taxonomy now routinely pre-created ahead of content (this session's
  // 10-chapter syllabus skeleton, mostly still empty), the raw tables
  // would otherwise list plenty of pages with nothing on them.
  //
  // Views aren't embeddable via PostgREST nested select the way real
  // FK-linked tables are, so the category/level/subject chain is
  // assembled from three flat queries instead of one nested one.
  const supabase = createPublicClient();
  const [{ data: categories }, { data: levels }, { data: subjects }] = await Promise.all([
    supabase.from("categories_with_content").select("id, slug, updated_at"),
    supabase.from("levels_with_content").select("id, slug, category_id"),
    supabase.from("subjects_with_content").select("slug, level_id, updated_at"),
  ]);

  const categoryById = new Map((categories ?? []).map((c) => [c.id, c]));
  const levelById = new Map((levels ?? []).map((l) => [l.id, l]));

  // { route, lastModified } instead of a bare route string, so each
  // exam page can report its own real content update time — a bare
  // `new Date()` on every request told search engines every page
  // changed on every crawl, which makes lastmod meaningless noise
  // instead of a real freshness signal.
  const now = new Date();
  const examRoutes: { route: string; lastModified: Date; isSubjectPage: boolean }[] = [];
  for (const cat of categories ?? []) {
    examRoutes.push({ route: `/${cat.slug}`, lastModified: new Date(cat.updated_at), isSubjectPage: false });
  }
  for (const subject of subjects ?? []) {
    const level = levelById.get(subject.level_id);
    const category = level ? categoryById.get(level.category_id) : undefined;
    if (level && category) {
      examRoutes.push({
        route: `/${category.slug}/${level.slug}/${subject.slug}`,
        lastModified: new Date(subject.updated_at),
        isSubjectPage: true,
      });
    }
  }

  return [
    ...staticRoutes.map((route) => ({ route, lastModified: now, isSubjectPage: false })),
    ...examRoutes,
  ].map(({ route, lastModified, isSubjectPage }) => ({
    url: `${BASE_URL}${route}`,
    lastModified,
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : isSubjectPage ? 0.8 : 0.5,
  }));
}
