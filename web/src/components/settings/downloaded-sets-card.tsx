"use client";

import { CloudDownload, Loader2, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { useDeleteDownload, useDownloadedSets } from "@/lib/offline/downloads";

export function DownloadedSetsCard() {
  const { data: sets, isLoading } = useDownloadedSets();
  const deleteDownload = useDeleteDownload();

  return (
    <Card className="overflow-hidden p-0">
      <p className="bg-muted px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Downloaded for offline
      </p>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 px-4 py-8 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading...
        </div>
      )}

      {!isLoading && (!sets || sets.length === 0) && (
        <div className="px-4 py-2">
          <EmptyState
            className="border-none bg-transparent py-8"
            icon={CloudDownload}
            title="No sets downloaded yet"
            hint="Tap the download icon on any set to practice it without a connection."
          />
        </div>
      )}

      {sets && sets.length > 0 && (
        <div className="divide-y divide-border">
          {sets.map((s) => (
            <div key={s.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{s.titleEn}</p>
                <p className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant="outline" className="text-[10px]">{s.questions.length} questions</Badge>
                  Downloaded {new Date(s.downloadedAt).toLocaleDateString()}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Remove ${s.titleEn} from downloads`}
                onClick={() => deleteDownload.mutate(s.id)}
                className="shrink-0 rounded-md p-2 text-muted-foreground hover:bg-wrong/10 hover:text-wrong-fg"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
