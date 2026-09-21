import Link from "next/link";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SYLLABUS_EXAMS, type SyllabusPaper } from "@/lib/syllabus-data";

export const metadata = {
  title: "Loksewa syllabus",
  description: "Official Lok Sewa Aayog exam scheme and topic-wise syllabus, with practice for every paper.",
};

function PaperBlock({ paper, defaultOpen }: { paper: SyllabusPaper; defaultOpen?: boolean }) {
  return (
    <details open={defaultOpen} className="group rounded-xl border border-border bg-card">
      <summary className="flex cursor-pointer list-none items-start gap-3 p-4 sm:p-5 [&::-webkit-details-marker]:hidden">
        <div className="min-w-0 flex-1">
          <p className="lang-ne font-headline text-base font-semibold sm:text-lg">{paper.titleNe}</p>
          <p className="text-sm text-muted-foreground">{paper.titleEn}</p>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-data text-xs text-muted-foreground">
            <span>{paper.fullMarks} marks</span>
            {paper.passMarks !== undefined && <span>pass {paper.passMarks}</span>}
            <span>{paper.questions}</span>
            <span>{paper.time}</span>
          </p>
        </div>
        <ChevronDown className="mt-1 size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>

      <div className="space-y-5 border-t border-dashed border-border p-4 sm:p-5">
        <p className="text-xs text-muted-foreground">{paper.format}</p>
        {paper.sections.map((section) => (
          <section key={section.label} className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <h3 className="text-sm font-semibold">{section.label}</h3>
              <span className="font-data text-xs text-muted-foreground">{section.marks}</span>
            </div>
            {section.note && <p className="lang-ne text-xs text-muted-foreground">{section.note}</p>}
            <div className="space-y-4">
              {section.units.map((unit) => (
                <div key={unit.no + (unit.titleEn ?? "")} className="rounded-lg bg-flag/5 p-3.5 sm:p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <p className="text-sm font-semibold">
                      <span className="font-data text-muted-foreground">{unit.no}.</span>{" "}
                      {unit.titleEn}
                      {unit.titleNe && (
                        <span className="lang-ne block text-xs font-normal text-muted-foreground">{unit.titleNe}</span>
                      )}
                    </p>
                    {unit.marks && <span className="font-data text-xs text-muted-foreground">{unit.marks}</span>}
                  </div>
                  <ul className="mt-2.5 space-y-2">
                    {unit.topics.map((t, i) => (
                      <li key={t.no + i} className="flex gap-2.5 text-sm leading-relaxed">
                        {t.no && <span className="w-9 shrink-0 font-data text-xs text-muted-foreground">{t.no}</span>}
                        <span className={t.ne ? "lang-ne" : undefined}>{t.ne ?? t.en}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ))}
        {paper.practiceHref && (
          <Button asChild size="sm">
            <Link href={paper.practiceHref}>
              Practice this paper <ArrowUpRight className="size-4" />
            </Link>
          </Button>
        )}
      </div>
    </details>
  );
}

export default async function SyllabusPage({
  searchParams,
}: {
  searchParams: Promise<{ exam?: string }>;
}) {
  const { exam: examParam } = await searchParams;
  const exam = SYLLABUS_EXAMS.find((e) => e.slug === examParam) ?? SYLLABUS_EXAMS[0];

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <div>
        <p className="font-data text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          Lok Sewa Aayog syllabus
        </p>
        <h1 className="mt-1 font-headline text-3xl font-semibold sm:text-4xl">
          {exam.nameEn} <span className="lang-ne text-muted-foreground">({exam.nameNe})</span>
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">{exam.levelEn}</p>
        <p className="mt-1 text-sm text-muted-foreground">{exam.summary}</p>
      </div>

      {SYLLABUS_EXAMS.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {SYLLABUS_EXAMS.map((e) => (
            <Link
              key={e.slug}
              href={`/app/syllabus?exam=${e.slug}`}
              className={
                e.slug === exam.slug
                  ? "rounded-full bg-ink px-4 py-1.5 text-sm font-medium text-paper"
                  : "rounded-full border border-border bg-card px-4 py-1.5 text-sm font-medium"
              }
            >
              {e.nameEn}
            </Link>
          ))}
        </div>
      )}

      <section className="space-y-3">
        <h2 className="font-data text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          Exam scheme
        </h2>
        <Card className="divide-y divide-dashed divide-border overflow-hidden p-0">
          {exam.stages.map((s) => (
            <div key={s.stage} className="flex items-start justify-between gap-4 p-4">
              <div className="min-w-0">
                <p className="text-sm font-semibold">{s.stage}</p>
                {s.note && <p className="mt-0.5 text-xs text-muted-foreground">{s.note}</p>}
              </div>
              <p className="shrink-0 font-stat text-2xl font-semibold tabular-nums">{s.marks}</p>
            </div>
          ))}
        </Card>
      </section>

      <section className="space-y-3">
        <h2 className="font-data text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          Papers and topics
        </h2>
        <div className="space-y-3">
          {exam.papers.map((paper, i) => (
            <PaperBlock key={paper.key} paper={paper} defaultOpen={i === 0} />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-data text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          Final stage
        </h2>
        <Card className="divide-y divide-dashed divide-border overflow-hidden p-0">
          {exam.finalStage.map((f) => (
            <div key={f.subject} className="flex items-center justify-between gap-4 p-4 text-sm">
              <div>
                <p className="font-semibold">{f.subject}</p>
                <p className="text-xs text-muted-foreground">
                  {f.format}
                  {f.time ? `, ${f.time}` : ""}
                </p>
              </div>
              <p className="font-stat text-2xl font-semibold tabular-nums">{f.marks}</p>
            </div>
          ))}
        </Card>
      </section>

      <section className="space-y-3">
        <h2 className="font-data text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          Rules that matter
        </h2>
        <Card className="border-flag/30 bg-flag/5 p-4 sm:p-5">
          <ul className="space-y-2 text-sm leading-relaxed">
            {exam.rules.map((r) => (
              <li key={r} className="flex gap-2.5">
                <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-ink" />
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <p className="text-xs text-muted-foreground">
        {exam.approved}. Source:{" "}
        <a href={exam.sourceUrl} target="_blank" rel="noreferrer" className="underline">
          {exam.sourceLabel}
        </a>
        . Always confirm against the notice for your advertisement at psc.gov.np.
      </p>
    </div>
  );
}
