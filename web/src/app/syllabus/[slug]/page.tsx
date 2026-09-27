/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PublicShell } from "@/components/public/public-shell";
import { SyllabusSummaryView } from "@/components/syllabus/syllabus-summary-view";
import { FEATURED_SYLLABI, getFeaturedSyllabus } from "@/lib/syllabus-library";
import { getSyllabusExam } from "@/lib/syllabus-data";

export function generateStaticParams() {
  return FEATURED_SYLLABI.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = getFeaturedSyllabus(slug);
  if (!s) return {};
  return {
    title: `${s.nameEn} (${s.nameNe}) Loksewa Syllabus`,
    description: `Official Lok Sewa Aayog ${s.nameEn} syllabus: ${s.blurb} Read it online, download the PDF and practice questions.`,
    alternates: { canonical: `/syllabus/${s.slug}` },
  };
}

export default async function PublicSyllabusDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = getFeaturedSyllabus(slug);
  if (!s) notFound();
  const exam = getSyllabusExam(slug);

  return (
    <PublicShell>
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        {exam ? (
          <SyllabusSummaryView exam={exam} backHref="/syllabus" />
        ) : (
          <div className="space-y-6">
            <div>
              <Link href="/syllabus" className="mb-2 inline-flex items-center gap-1 text-sm text-slate hover:text-ink">
                <ChevronLeft className="size-4" /> All syllabi
              </Link>
              <h1 className="font-headline text-3xl font-semibold sm:text-4xl">
                {s.nameEn} <span className="lang-ne text-slate">({s.nameNe})</span>
              </h1>
              <p className="mt-2 text-slate">{s.blurb}</p>
              <Button asChild size="sm" variant="outlined" className="mt-4">
                <a href={`/syllabus/${s.slug}.pdf`} download>
                  <Download className="size-4" /> Download PDF
                </a>
              </Button>
            </div>
            <div className="space-y-3">
              {Array.from({ length: s.pages }, (_, i) => {
                const n = String(i + 1).padStart(2, "0");
                return (
                  <img
                    key={n}
                    src={`/syllabus/${s.slug}/${n}.webp`}
                    alt={`${s.nameEn} syllabus, page ${i + 1} of ${s.pages}`}
                    loading={i < 2 ? "eager" : "lazy"}
                    className="w-full rounded-lg border border-border"
                  />
                );
              })}
            </div>
          </div>
        )}
        <div className="mt-10 rounded-xl bg-ink p-6 text-center text-paper">
          <p className="font-headline text-xl font-semibold">Practice the {s.nameEn} syllabus</p>
          <p className="mt-1 text-sm text-paper/70">Free topic-wise sets in Nepali and English.</p>
          <Link href="/signup" className="mt-4 inline-flex rounded-lg bg-paper px-5 py-2.5 text-sm font-semibold text-ink">
            Start practicing free
          </Link>
        </div>
      </main>
    </PublicShell>
  );
}
