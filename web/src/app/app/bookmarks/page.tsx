"use client";

import { Bookmark, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useBookmarks } from "@/lib/queries/bookmarks";
import { useT } from "@/lib/i18n/language-context";

export default function BookmarksPage() {
  const { language } = useT();
  const { data, isLoading } = useBookmarks();

  return (
    <div className="space-y-5">
      <h1 className="font-headline text-2xl font-semibold sm:text-3xl">Bookmarks</h1>
      <p className="text-sm text-muted-foreground">
        Questions you saved from the review screen after an exam.
      </p>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading...
        </div>
      )}

      {!isLoading && data && data.length === 0 && (
        <Card className="p-6 text-center text-sm text-muted-foreground">
          No bookmarks yet — save a question from the answer review screen after any exam.
        </Card>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {data?.map((b) => (
          <Card key={b.questionId} className="flex items-start gap-3 p-4">
            <Bookmark className="mt-1 size-4 shrink-0 fill-flag text-flag" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">
                {language === "ne" ? b.question.question_ne : b.question.question_en}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="capitalize">{b.question.difficulty}</Badge>
              </div>
              {b.note && <p className="mt-1.5 text-xs text-muted-foreground">Note: {b.note}</p>}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
