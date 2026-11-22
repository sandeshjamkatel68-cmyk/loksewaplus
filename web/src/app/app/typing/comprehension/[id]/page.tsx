"use client";

import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Keyboard, Loader2, MousePointerClick } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { graphemes } from "@/lib/typing-utils";
import { usePassageSet, useSubmitComprehensionTyping } from "@/lib/queries/comprehension-typing";

export default function ComprehensionTypingPlayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: set, isLoading } = usePassageSet(id);
  const submit = useSubmitComprehensionTyping();

  const [typed, setTyped] = useState("");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [finishedAt, setFinishedAt] = useState<number | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);
  const submittedRef = useRef(false);

  const target = (set?.lang === "ne" ? set.passageNe : set?.passageEn) ?? "";
  const targetG = useMemo(() => graphemes(target), [target]);
  const typedG = useMemo(() => graphemes(typed), [typed]);
  const duration = set?.durationSeconds ?? 300;

  useEffect(() => {
    if (!startedAt || finishedAt) return;
    const t = setInterval(() => {
      const now2 = Date.now();
      setNow(now2);
      if (now2 - startedAt >= duration * 1000) setFinishedAt(now2);
    }, 200);
    return () => clearInterval(t);
  }, [startedAt, finishedAt, duration]);

  useEffect(() => {
    caretRef.current?.scrollIntoView({ block: "center", behavior: typed ? "smooth" : "auto" });
  }, [typedG.length, typed]);

  const done = !!finishedAt;
  const elapsedMs = startedAt ? (finishedAt ?? now ?? startedAt) - startedAt : 0;
  const secondsLeft = startedAt ? Math.max(0, Math.ceil(duration - elapsedMs / 1000)) : duration;

  const goToMcq = useCallback(
    (comprehensionAttemptId: string, mcqSetId: string) => {
      router.push(`/app/play/${mcqSetId}?comprehensionAttemptId=${comprehensionAttemptId}`);
    },
    [router],
  );

  useEffect(() => {
    if (done && !submittedRef.current && startedAt && set) {
      submittedRef.current = true;
      submit.mutate(
        { passageSetId: set.id, typed },
        { onSuccess: (data) => goToMcq(data.comprehensionAttemptId, data.mcqSetId) },
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, startedAt, set]);

  function handleChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    if (done) return;
    const value = e.target.value;
    const valueLength = graphemes(value).length;
    if (!startedAt) setStartedAt(Date.now());
    if (valueLength <= targetG.length) setTyped(value);
    if (valueLength >= targetG.length) setFinishedAt(Date.now());
  }

  if (isLoading || !set) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading passage...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <p className="font-data text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          Step 1 of 2 - type the passage
        </p>
        <h1 className="mt-1 font-headline text-2xl font-semibold">{set.titleEn}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Type the passage below before the timer runs out. Once you finish (or time runs out), you&rsquo;ll
          answer 5 real comprehension questions about it.
        </p>
      </div>

      <Card className="relative space-y-4 overflow-hidden p-4 sm:p-6">
        <div className="flex items-center justify-between font-data text-sm">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Keyboard className="size-4" /> {done ? "Finished" : startedAt ? "Typing..." : "Start typing to begin"}
          </span>
          <span className="text-lg font-semibold tabular-nums">
            {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
          </span>
        </div>

        <div className="relative">
          <div
            className={`h-48 select-none overflow-hidden rounded-lg bg-muted/40 p-4 font-data text-lg leading-relaxed tracking-wide transition-[filter] ${!focused && !done ? "blur-[3px]" : ""}`}
          >
            <p aria-hidden>
              {targetG.map((ch, i) => {
                let cls = "text-muted-foreground";
                if (i < typedG.length) cls = typedG[i] === ch ? "text-correct-fg" : "bg-wrong/40 text-wrong-fg";
                else if (i === typedG.length) cls = "animate-pulse bg-flag/50 text-foreground";
                return (
                  <span key={i} ref={i === typedG.length ? caretRef : undefined} className={cls}>
                    {ch}
                  </span>
                );
              })}
            </p>
          </div>

          {!focused && !done && (
            <button
              type="button"
              onClick={() => inputRef.current?.focus()}
              className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-lg bg-background/40 text-sm font-medium text-foreground"
            >
              <MousePointerClick className="size-6" />
              Click here, or start typing
            </button>
          )}
        </div>

        <textarea
          ref={inputRef}
          value={typed}
          onChange={handleChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onPaste={(e) => e.preventDefault()}
          disabled={done || !target}
          rows={3}
          autoFocus
          placeholder="Start typing here..."
          className="w-full resize-none rounded-lg border border-input bg-surface p-3 text-base outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20"
        />
      </Card>

      {done && (
        <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Grading your typing, then moving to the questions...
        </div>
      )}

      {!done && (
        <Button variant="outlined" onClick={() => setFinishedAt(Date.now())} disabled={!startedAt}>
          Finish early
        </Button>
      )}
    </div>
  );
}
