"use client";

import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { useSimilarQuestions } from "@/lib/queries/admin/questions";

/** Non-blocking heads-up when the question text being typed closely
 *  matches one already in the bank (pg_trgm fuzzy similarity, not an
 *  exact-text check) -- easy to accidentally re-enter the same
 *  question from the same source material, phrased slightly
 *  differently, with nothing ever flagging it before this. Never
 *  prevents saving, just surfaces what it found. */
export function SimilarQuestionsWarning({ text, excludeId }: { text: string; excludeId?: string }) {
  const [debounced, setDebounced] = useState(text);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(text), 500);
    return () => clearTimeout(t);
  }, [text]);

  const { data: matches } = useSimilarQuestions(debounced, excludeId);

  if (!matches || matches.length === 0) return null;

  return (
    <div className="mt-3 rounded-lg border border-flag/30 bg-flag/5 p-3">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-flag-fg">
        <AlertTriangle className="size-3.5" /> Possibly already in the bank
      </p>
      <div className="mt-2 space-y-1.5">
        {matches.map((m) => (
          <a
            key={m.id}
            href={`/admin/questions/${m.id}/edit`}
            target="_blank"
            rel="noreferrer"
            className="block rounded-md border border-border bg-background px-2.5 py-2 text-xs hover:border-flag/40"
          >
            <span className="font-medium text-flag-fg">{Math.round(m.similarity * 100)}% similar</span>
            <span className="ml-1.5 capitalize text-muted-foreground">· {m.status}</span>
            <p className="mt-0.5 truncate text-foreground">{m.question_en}</p>
          </a>
        ))}
      </div>
    </div>
  );
}
