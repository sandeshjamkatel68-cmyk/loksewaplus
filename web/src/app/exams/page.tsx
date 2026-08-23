import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Loksewa Exam Categories — Free Practice Questions",
  description:
    "Browse every Loksewa exam category, level, and subject with real practice questions — Kharidar, Nayab Subba, and more, in Nepali and English.",
  alternates: { canonical: "/exams" },
};

export const revalidate = 3600;

export default async function ExamsIndexPage() {
  const supabase = await createClient();

  // categories_with_content/levels_with_content/subjects_with_content,
  // not the raw tables — a branch with no published questions
  // underneath would otherwise show up with nothing to actually
  // practice. Views can't be embedded via a single PostgREST nested
  // select the way real FK-linked tables can, so this assembles the
  // tree with three flat queries instead.
  const { data: rawCategories } = await supabase
    .from("categories_with_content")
    .select("id, name_en, name_ne, slug, description_en")
    .order("sort_order");

  const categoryIds = (rawCategories ?? []).map((c) => c.id);
  const { data: rawLevels } = categoryIds.length
    ? await supabase
        .from("levels_with_content")
        .select("id, name_en, name_ne, slug, category_id")
        .in("category_id", categoryIds)
        .order("sort_order")
    : { data: [] as { id: string; name_en: string; name_ne: string; slug: string; category_id: string }[] };

  const levelIds = (rawLevels ?? []).map((l) => l.id);
  const { data: rawSubjects } = levelIds.length
    ? await supabase
        .from("subjects_with_content")
        .select("id, name_en, name_ne, slug, level_id")
        .in("level_id", levelIds)
        .order("sort_order")
    : { data: [] as { id: string; name_en: string; name_ne: string; slug: string; level_id: string }[] };

  const categories = (rawCategories ?? []).map((cat) => ({
    ...cat,
    levels: (rawLevels ?? [])
      .filter((l) => l.category_id === cat.id)
      .map((level) => ({
        ...level,
        subjects: (rawSubjects ?? []).filter((s) => s.level_id === level.id),
      })),
  }));

  return (
    <div className="min-h-screen bg-paper text-ink" data-theme="light">
      <header className="border-b border-border bg-paper/90 px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-lg bg-ink font-headline text-sm font-bold text-paper">L+</span>
            <span className="font-headline text-lg font-semibold">Loksewa Plus</span>
          </Link>
          <Button asChild size="sm">
            <Link href="/signup">Get started</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="font-headline text-3xl font-semibold sm:text-4xl">Loksewa Exam Categories</h1>
        <p className="mt-3 max-w-2xl text-lg text-slate">
          Real, reviewed practice questions organized the way the Public Service Commission actually structures
          exams — by category, level, and subject, in both Nepali and English.
        </p>

        <div className="mt-10 space-y-8">
          {categories?.map((cat) => (
            <Card key={cat.id} className="p-6">
              <h2 className="font-headline text-xl font-semibold">{cat.name_en}</h2>
              {cat.name_ne && cat.name_ne !== cat.name_en && <p className="text-sm text-slate">{cat.name_ne}</p>}
              {cat.description_en && <p className="mt-2 text-sm text-slate">{cat.description_en}</p>}

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {cat.levels?.map((level) => (
                  <div key={level.id} className="rounded-lg border border-border p-4">
                    <p className="font-semibold">{level.name_en}</p>
                    <ul className="mt-2 space-y-1.5">
                      {level.subjects?.map((subject) => (
                        <li key={subject.id}>
                          <Link
                            href={`/exams/${cat.slug}/${level.slug}/${subject.slug}`}
                            className="flex items-center justify-between text-sm text-secondary hover:underline"
                          >
                            {subject.name_en} practice questions
                            <ArrowRight className="size-3.5 shrink-0" />
                          </Link>
                        </li>
                      ))}
                      {level.subjects?.length === 0 && (
                        <li className="text-sm text-muted-foreground">More subjects coming soon.</li>
                      )}
                    </ul>
                  </div>
                ))}
              </div>
            </Card>
          ))}
          {(!categories || categories.length === 0) && (
            <p className="text-sm text-muted-foreground">Exam categories are being added — check back soon.</p>
          )}
        </div>

        <Card className="mt-12 bg-ink p-8 text-center text-paper">
          <h2 className="font-headline text-2xl font-semibold">Want the full mock test experience?</h2>
          <p className="mt-2 text-paper/70">
            Create a free account for timed sets, a personal mistake bank, live quiz rooms, and leaderboards.
          </p>
          <Button asChild variant="inverted" size="lg" className="mt-5">
            <Link href="/signup">Create your free account</Link>
          </Button>
        </Card>
      </main>
    </div>
  );
}
