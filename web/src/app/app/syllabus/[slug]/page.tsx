/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Download, Keyboard, ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getFeaturedSyllabus } from "@/lib/syllabus-library";

export default async function SyllabusReaderPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = getFeaturedSyllabus(slug);
  if (!s) notFound();

  return (
    <div className="mx-auto max-w-3xl pb-10">
      <div className="sticky top-0 z-10 -mx-4 mb-4 border-b border-border bg-background/95 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8">
        <Link href="/app/syllabus" className="mb-1 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <ChevronLeft className="size-3.5" /> All syllabi
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-headline text-lg font-semibold sm:text-xl">
            {s.nameEn} <span className="lang-ne text-muted-foreground">({s.nameNe})</span>
          </h1>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm">
              <Link href={s.practiceHref}>
                <ListChecks className="size-4" /> Practice
              </Link>
            </Button>
            <Button asChild size="sm" variant="outlined">
              <a href={`/syllabus/${s.slug}.pdf`} download>
                <Download className="size-4" /> PDF
              </a>
            </Button>
            {s.hasSummary && (
              <Button asChild size="sm" variant="outlined">
                <Link href={`/app/syllabus/${s.slug}/summary`}>Summary</Link>
              </Button>
            )}
            {s.hasTyping && (
              <Button asChild size="sm" variant="outlined">
                <Link href="/app/typing">
                  <Keyboard className="size-4" /> Typing test
                </Link>
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {Array.from({ length: s.pages }, (_, i) => {
          const n = String(i + 1).padStart(2, "0");
          return (
            <div key={n} className="overflow-hidden rounded-lg border border-border bg-white shadow-sm">
              <img
                src={`/syllabus/${s.slug}/${n}.webp`}
                alt={`${s.nameEn} syllabus, page ${i + 1} of ${s.pages}`}
                loading={i < 2 ? "eager" : "lazy"}
                className="block h-auto w-full"
              />
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        Published by Lok Sewa Aayog (psc.gov.np). Check the notice for your advertisement for any later change.
      </p>
    </div>
  );
}
