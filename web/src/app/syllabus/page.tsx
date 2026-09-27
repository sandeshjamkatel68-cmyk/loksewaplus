import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FileText } from "lucide-react";
import { Card } from "@/components/ui/card";
import { PublicShell } from "@/components/public/public-shell";
import { FEATURED_SYLLABI } from "@/lib/syllabus-library";

export const metadata: Metadata = {
  title: "Loksewa Syllabus - Kharidar, Nayab Subba, Section Officer",
  description:
    "Official Lok Sewa Aayog syllabus for Kharidar, Nayab Subba and Section Officer: exam scheme, marks, papers and topic-wise units, plus links to practice questions.",
  alternates: { canonical: "/syllabus" },
};

export default function PublicSyllabusPage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="font-headline text-3xl font-semibold sm:text-4xl">Loksewa syllabus</h1>
        <p className="mt-3 max-w-2xl text-lg text-slate">
          The official Lok Sewa Aayog (Public Service Commission) syllabus, laid out clearly: exam scheme, marks,
          papers and topics. Read it, then practice every unit with real questions.
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {FEATURED_SYLLABI.map((s) => (
            <Link key={s.slug} href={`/syllabus/${s.slug}`} className="block">
              <Card className="flex h-full flex-col gap-2 p-5 transition-all hover:-translate-y-0.5 hover:shadow-md">
                <FileText className="size-7 text-secondary-fg" strokeWidth={1.5} />
                <h2 className="font-headline text-xl font-semibold">{s.nameEn}</h2>
                <p className="lang-ne text-sm text-slate">{s.nameNe}</p>
                <p className="text-sm text-slate">{s.blurb}</p>
                <span className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-medium text-secondary-fg">
                  Read syllabus <ArrowRight className="size-3.5" />
                </span>
              </Card>
            </Link>
          ))}
        </div>

        <Card className="mt-12 bg-ink p-8 text-center text-paper">
          <h2 className="font-headline text-2xl font-semibold">Turn the syllabus into marks</h2>
          <p className="mt-2 text-paper/70">
            Free account: topic-wise sets, a personal mistake bank, a typing test with Kharidar marks and a leaderboard.
          </p>
          <Link href="/signup" className="mt-5 inline-flex rounded-lg bg-paper px-5 py-2.5 text-sm font-semibold text-ink">
            Create your free account
          </Link>
        </Card>
      </main>
    </PublicShell>
  );
}
