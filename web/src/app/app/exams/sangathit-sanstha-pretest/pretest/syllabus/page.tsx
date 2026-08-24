import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Card } from "@/components/ui/card";
import { PRETEST_SYLLABUS } from "@/lib/pretest-syllabus";

export default function SyllabusPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <Link
          href="/app/exams/sangathit-sanstha-pretest/pretest"
          className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4" /> Back
        </Link>
        <h1 className="lang-ne font-headline text-2xl font-semibold sm:text-3xl">पूर्ण पाठ्यक्रम</h1>
        <p className="lang-ne mt-1 text-sm text-muted-foreground">
          सामान्य अध्ययन, सार्वजनिक व्यवस्थापन तथा आधारभूत सक्षमता परीक्षण — नायब सुब्बा वा सो सरह वा पाँचौं तह वा सो सरह पद
        </p>
        <p className="lang-ne text-sm text-muted-foreground">(५० बहुवैकल्पिक प्रश्न × २ अङ्क = १०० अङ्क)</p>
      </div>

      <div className="space-y-4">
        {PRETEST_SYLLABUS.map((chapter) => (
          <Card key={chapter.numberNe} className="p-5">
            <h2 className="font-headline text-lg font-semibold">
              <span className="lang-ne">{chapter.numberNe}. {chapter.titleNe}</span>
              {" "}({chapter.marksNe})
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {chapter.numberEn}. {chapter.titleEn} (10 Marks)
            </p>
            <ol className="mt-3 space-y-2">
              {chapter.topics.map((topic, i) => (
                <li key={i} className="flex gap-2 text-sm">
                  <span className="shrink-0 text-muted-foreground">
                    {chapter.numberNe}.{["१", "२", "३", "४", "५", "६", "७"][i]}
                  </span>
                  <span>
                    <span className="lang-ne block">{topic.ne}</span>
                    <span className="block text-muted-foreground">{topic.en}</span>
                  </span>
                </li>
              ))}
            </ol>
            {chapter.note && (
              <p className="lang-ne mt-3 rounded-lg bg-muted p-3 text-xs text-muted-foreground">{chapter.note}</p>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
