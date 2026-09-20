"use client";

import { EmptyState } from "@/components/ui/empty-state";
import { useEffect } from "react";
import { Bell, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useT } from "@/lib/i18n/language-context";
import { useMarkNoticeRead, useNotices } from "@/lib/queries/notices";

export default function NoticesPage() {
  const { language } = useT();
  const { data: notices, isLoading } = useNotices();
  const markRead = useMarkNoticeRead();

  useEffect(() => {
    notices?.forEach((n) => markRead.mutate(n.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notices]);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="font-headline text-2xl font-semibold sm:text-3xl">Notices</h1>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading notices...
        </div>
      )}

      {!isLoading && notices && notices.length === 0 && (
        <EmptyState icon={Bell} title="No notices yet" hint="Announcements from the Loksewa Plus team will show up here." />
      )}

      <div className="space-y-3">
        {notices?.map((n) => (
          <Card key={n.id} className={`p-4 ${n.priority === "high" ? "border-secondary/40" : ""}`}>
            <div className="flex items-start justify-between gap-2">
              <p className={`font-semibold ${language === "ne" ? "lang-ne" : ""}`}>
                {language === "ne" ? n.title_ne : n.title_en}
              </p>
              {n.priority === "high" && (
                <span className="shrink-0 rounded-full bg-secondary/10 px-2 py-0.5 text-xs font-semibold text-secondary-fg">
                  Important
                </span>
              )}
            </div>
            {(n.body_en || n.body_ne) && (
              <p className={`mt-1.5 text-sm text-muted-foreground ${language === "ne" ? "lang-ne" : ""}`}>
                {language === "ne" ? n.body_ne : n.body_en}
              </p>
            )}
            <p className="mt-2 text-xs text-muted-foreground">
              {new Date(n.publish_at).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}
