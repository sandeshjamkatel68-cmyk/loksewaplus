import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type Params = { category: string };

async function getCategory(slug: string) {
  const supabase = await createClient();
  const { data: category } = await supabase
    .from("categories")
    .select("id, name_en, name_ne, slug, description_en")
    .eq("slug", slug)
    .eq("is_active", true)
    .single();
  if (!category) return null;

  // levels_with_content/subjects_with_content — an empty branch would
  // otherwise list a level with nothing published under it. Views
  // can't be embedded in one nested select, so this is two flat
  // queries assembled together.
  const { data: rawLevels } = await supabase
    .from("levels_with_content")
    .select("id, name_en, name_ne, slug")
    .eq("category_id", category.id)
    .order("sort_order");

  const levelIds = (rawLevels ?? []).map((l) => l.id);
  const { data: rawSubjects } = levelIds.length
    ? await supabase
        .from("subjects_with_content")
        .select("id, name_en, name_ne, slug, level_id")
        .in("level_id", levelIds)
        .order("sort_order")
    : { data: [] as { id: string; name_en: string; name_ne: string; slug: string; level_id: string }[] };

  const levels = (rawLevels ?? []).map((level) => ({
    ...level,
    subjects: (rawSubjects ?? []).filter((s) => s.level_id === level.id),
  }));

  return { category, levels };
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { category: slug } = await params;
  const data = await getCategory(slug);
  if (!data) return {};
  const title = `${data.category.name_en} Loksewa Practice Questions & Mock Test`;
  const description = `Free ${data.category.name_en} Loksewa exam practice questions, organized by level and subject, in Nepali and English.`;
  return {
    title,
    description,
    alternates: { canonical: `/exams/${data.category.slug}` },
    openGraph: { title: `${title} | Loksewa Plus`, description },
  };
}

export const revalidate = 3600;

export default async function CategoryPage({ params }: { params: Promise<Params> }) {
  const { category: slug } = await params;
  const data = await getCategory(slug);
  if (!data) notFound();
  const { category, levels } = data;

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Exams", item: "https://www.loksewaplus.com/exams" },
      { "@type": "ListItem", position: 2, name: category.name_en },
    ],
  };

  return (
    <div className="min-h-screen bg-paper text-ink" data-theme="light">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <header className="border-b border-border bg-paper/90 px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-lg bg-ink font-headline text-sm font-bold text-paper">L+</span>
            <span className="font-headline text-lg font-semibold">Loksewa Plus</span>
          </Link>
          <Button asChild size="sm">
            <Link href="/signup">Get started</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <nav className="text-sm text-muted-foreground">
          <Link href="/exams" className="hover:text-ink">Exams</Link> / <span className="text-ink">{category.name_en}</span>
        </nav>
        <h1 className="mt-3 font-headline text-3xl font-semibold sm:text-4xl">{category.name_en} Practice Questions</h1>
        {category.name_ne && category.name_ne !== category.name_en && (
          <p className="mt-1 text-lg text-slate">{category.name_ne}</p>
        )}
        {category.description_en && <p className="mt-3 max-w-2xl text-slate">{category.description_en}</p>}

        <div className="mt-8 space-y-4">
          {levels.map((level) => (
            <Card key={level.id} className="p-5">
              <h2 className="font-headline text-lg font-semibold">{level.name_en}</h2>
              <ul className="mt-2 space-y-1.5">
                {level.subjects?.map((subject) => (
                  <li key={subject.id}>
                    <Link
                      href={`/exams/${category.slug}/${level.slug}/${subject.slug}`}
                      className="flex items-center justify-between text-sm text-secondary hover:underline"
                    >
                      {subject.name_en} — {level.name_en} practice questions
                      <ArrowRight className="size-3.5 shrink-0" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
          {levels.length === 0 && <p className="text-sm text-muted-foreground">Levels are being added — check back soon.</p>}
        </div>

        <Card className="mt-10 bg-ink p-7 text-center text-paper">
          <h2 className="font-headline text-xl font-semibold">Ready for the full mock test?</h2>
          <Button asChild variant="inverted" size="lg" className="mt-5">
            <Link href="/signup">Create your free account</Link>
          </Button>
        </Card>
      </main>
    </div>
  );
}
