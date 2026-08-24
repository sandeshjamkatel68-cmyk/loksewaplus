"use client";

import { use, useState } from "react";
import Link from "next/link";
import { ChevronLeft, Download, ExternalLink, Loader2, Lock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LanguageToggle } from "@/components/app-shell/language-toggle";
import { useT, type Language } from "@/lib/i18n/language-context";
import { useStudyMaterial } from "@/lib/queries/study-materials";
import { exportStudyMaterialPdf } from "@/lib/pdf-export";
import { cn } from "@/lib/utils";

export default function StudyMaterialReaderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  // Local to this reader only — same pattern as the quiz player's NE/EN
  // toggle: this switches the document's language, not the app's UI
  // language, and never writes back to the global preference.
  const { language: appLanguage } = useT();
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

  const title = language === "ne" ? material.title_ne : material.title_en;
  const content = language === "ne" ? material.content_ne : material.content_en;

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
            <span className="flex items-center gap-1 text-xs font-semibold text-flag">
              <Lock className="size-3" /> Premium
            </span>
          )}
        </div>
        <h1 className={cn("font-headline text-2xl font-semibold sm:text-3xl", language === "ne" && "lang-ne")}>
          {title}
        </h1>
      </div>

      <Card className="p-5">
        <p
          className={cn("select-none whitespace-pre-line text-sm leading-relaxed", language === "ne" && "lang-ne")}
          onContextMenu={(e) => e.preventDefault()}
        >
          {content || "No content yet."}
        </p>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        {material.source_url && (
          <a
            href={material.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-sm font-semibold text-secondary"
          >
            Source <ExternalLink className="size-3.5" />
          </a>
        )}

        {material.access === "free" ? (
          <Button variant="outlined" size="sm" className="ml-auto" onClick={() => exportStudyMaterialPdf(title, content)}>
            <Download className="size-4" /> Export PDF
          </Button>
        ) : (
          <Button variant="outlined" size="sm" className="ml-auto" disabled title="Premium download is coming soon">
            <Lock className="size-4" /> Premium — download coming soon
          </Button>
        )}
      </div>
    </div>
  );
}
