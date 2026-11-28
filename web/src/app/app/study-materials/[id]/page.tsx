"use client";

import { use, useState } from "react";
import Link from "next/link";
import { ChevronLeft, Download, Loader2, Lock, Printer } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LanguageToggle } from "@/components/app-shell/language-toggle";
import { useT, type Language } from "@/lib/i18n/language-context";
import { useStudyMaterial } from "@/lib/queries/study-materials";
import { exportStudyMaterialPdf } from "@/lib/pdf-export";
import { cn } from "@/lib/utils";
import { useCurrentProfile } from "@/lib/queries/profile";
import { PremiumLock } from "@/components/premium-lock";

export default function StudyMaterialReaderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  // Local to this reader only - same pattern as the quiz player's NE/EN
  // toggle: this switches the document's language, not the app's UI
  // language, and never writes back to the global preference.
  const { language: appLanguage } = useT();
  const { profile } = useCurrentProfile();
  const [language, setLanguage] = useState<Language>(appLanguage);
  const { data: material, isLoading, isError } = useStudyMaterial(id);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading...
      </div>
    );
  }

  if (isError || !material) {
    return (
      <Card className="mx-auto max-w-lg p-6 text-center text-sm text-muted-foreground">
        This study material couldn&apos;t be loaded.
        <div className="mt-4">
          <Button asChild variant="outlined">
            <Link href="/app/study-materials">Back to Study Materials</Link>
          </Button>
        </div>
      </Card>
    );
  }

  if (material.access === "premium" && !profile?.is_premium) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Link href="/app/study-materials" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ChevronLeft className="size-4" /> Back
        </Link>
        <PremiumLock
          title="This study material is premium"
          description={`Upgrade to Premium to read "${language === "ne" ? material.title_ne : material.title_en}" in full.`}
        />
      </div>
    );
  }

  const title = language === "ne" ? material.title_ne : material.title_en;
  const content = language === "ne" ? material.content_ne : material.content_en;

  // Lines written as "उत्तर: ..." / "Answer: ..." (the Q&A study-material
  // convention) get their answer highlighted, everything else renders as
  // plain text, same as before.
  const ANSWER_LINE = /^((?:उत्तर|Answer)\s*:\s*)(.+)$/;
  const contentLines = (content || "").split("\n");

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Link href="/app/study-materials" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ChevronLeft className="size-4" /> Back
        </Link>
        <LanguageToggle value={language} onChange={setLanguage} />
      </div>

      <div>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge variant="outline">{material.category}</Badge>
          {material.access === "premium" && (
            <span className="flex items-center gap-1 text-xs font-semibold text-flag-fg">
              <Lock className="size-3" /> Premium
            </span>
          )}
        </div>
        <h1 className={cn("font-headline text-2xl font-semibold sm:text-3xl", language === "ne" && "lang-ne")}>
          {title}
        </h1>
      </div>

      <Card
        className={cn("select-none p-5 text-sm leading-relaxed", language === "ne" && "lang-ne")}
        onContextMenu={(e) => e.preventDefault()}
      >
        {content ? (
          contentLines.map((line, i) => {
            const match = ANSWER_LINE.exec(line);
            return (
              <p key={i} className="whitespace-pre-line">
                {match ? (
                  <>
                    {match[1]}
                    <mark className="rounded bg-flag/60 px-1.5 py-0.5 font-semibold text-ink">{match[2]}</mark>
                  </>
                ) : (
                  line || " "
                )}
              </p>
            );
          })
        ) : (
          "No content yet."
        )}
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        {material.access === "free" ? (
          material.source_url ? (
            // Opens the real uploaded PDF (correct Devanagari rendering,
            // unlike the client-side jsPDF export below) in the browser's
            // own PDF viewer, which has a Print button built in, this
            // link intentionally isn't a forced <a download> so it opens
            // as a page to print rather than an immediate file save.
            <Button asChild className="ml-auto">
              <a href={material.source_url} target="_blank" rel="noopener noreferrer">
                <Printer className="size-4" /> Print full PDF
              </a>
            </Button>
          ) : (
            <Button variant="outlined" size="sm" className="ml-auto" onClick={() => exportStudyMaterialPdf(title, content)}>
              <Download className="size-4" /> Export PDF
            </Button>
          )
        ) : (
          <Button variant="outlined" size="sm" className="ml-auto" disabled title="Premium download is coming soon">
            <Lock className="size-4" /> Premium: download coming soon
          </Button>
        )}
      </div>
    </div>
  );
}
