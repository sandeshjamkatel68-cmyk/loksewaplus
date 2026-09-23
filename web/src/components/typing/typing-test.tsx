"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Award, ChevronDown, Keyboard, Laptop, Loader2, MousePointerClick, RotateCcw, Trophy, Zap } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ENGLISH_PASSAGES, NEPALI_PASSAGES, OFFICIAL_WORD_COUNT, buildWords } from "@/lib/typing-passages";
import { graphemes } from "@/lib/typing-utils";
import { useRecentTypingResults, useSubmitTypingResult, useTypingBest, type TypingLang } from "@/lib/queries/typing";

const DURATIONS = [60, 180, 300] as const;
type Duration = (typeof DURATIONS)[number];

// Mirrors the slab in supabase/migrations/0063_typing_marks_slab.sql
// exactly — shown here so a candidate can see how they're graded, not
// used to compute the actual marks (the server always recomputes that).
const SLAB: Record<TypingLang, { belowLabel: string; steps: [number, number][] }> = {
  ne: {
    belowLabel: "5",
    steps: [
      [5, 0.5],
      [7.5, 0.75],
      [10, 1.0],
      [12.5, 1.25],
      [15, 1.5],
      [17.5, 1.75],
      [20, 2.0],
      [22.5, 2.25],
      [25, 2.5],
    ],
  },
  en: {
    belowLabel: "6",
    steps: [
      [6, 0.5],
      [9, 0.75],
      [12, 1.0],
      [15, 1.25],
      [18, 1.5],
      [21, 1.75],
      [24, 2.0],
      [27, 2.25],
      [30, 2.5],
    ],
  },
};

// Live (client-only) stats for the in-progress "___ wpm" readout and the
// unofficial practice rounds — grapheme-aware so Devanagari combining
// marks don't throw the count off. The submitted, saved score always
// comes back from the server (see submit_typing_result), never from
// this function.
function liveStats(targetG: string[], typedG: string[], elapsedMs: number) {
  let correct = 0;
  for (let i = 0; i < typedG.length; i++) if (typedG[i] === targetG[i]) correct++;
  const incorrect = typedG.length - correct;
  const minutes = Math.max(elapsedMs, 1) / 60_000;
  const grossWpm = Math.round(typedG.length / 5 / minutes);
  const netWpm = Math.max(0, Math.round(correct / 5 / minutes - incorrect / minutes));
  const accuracy = typedG.length > 0 ? Math.round((correct / typedG.length) * 100) : 100;
  return { correct, incorrect, grossWpm, netWpm, accuracy };
}

function buildPassage(lang: TypingLang, duration: Duration) {
  const pool = lang === "ne" ? NEPALI_PASSAGES : ENGLISH_PASSAGES;
  // The 5-minute run uses the syllabus's own word count exactly (150
  // Nepali / 200 English); shorter practice rounds scale down from it.
  const words = Math.round(OFFICIAL_WORD_COUNT[lang] * (duration / 300));
  return buildWords(pool, words);
}

export function TypingTest() {
  const [lang, setLang] = useState<TypingLang>("ne");
  const [duration, setDuration] = useState<Duration>(300);
  // Empty on first render (server and client agree on that, so there's
  // no hydration mismatch) — the real, randomized passage is picked
  // once on mount, client-side only, since it uses Math.random().
  const [target, setTarget] = useState("");
  const [typed, setTyped] = useState("");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [finishedAt, setFinishedAt] = useState<number | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);
  const [showSlab, setShowSlab] = useState(false);
  const [resultOpen, setResultOpen] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);
  const scrollBoxRef = useRef<HTMLDivElement>(null);
  // A ref, not state — this only guards against double-submitting the
  // same run and never needs to trigger a render itself.
  const submittedRef = useRef(false);

  const submit = useSubmitTypingResult();
  const { data: best } = useTypingBest();
  const { data: recent } = useRecentTypingResults();

  const reset = useCallback(
    (nextLang: TypingLang = lang, nextDuration: Duration = duration) => {
      setTarget(buildPassage(nextLang, nextDuration));
      setTyped("");
      setStartedAt(null);
      setFinishedAt(null);
      setNow(null);
      setResultOpen(false);
      submittedRef.current = false;
      requestAnimationFrame(() => inputRef.current?.focus());
    },
    [lang, duration],
  );

  // First passage, picked client-side only — see the note on `target`'s
  // initial state above. Intentionally a one-time random pick on mount,
  // not state synced from any external system.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTarget(buildPassage("ne", 300));
  }, []);

  useEffect(() => {
    if (!startedAt || finishedAt) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t - startedAt >= duration * 1000) setFinishedAt(t);
    }, 200);
    return () => clearInterval(id);
  }, [startedAt, finishedAt, duration]);

  const done = !!finishedAt;
  const elapsedMs = startedAt ? (finishedAt ?? now ?? startedAt) - startedAt : 0;
  const secondsLeft = startedAt ? Math.max(0, Math.ceil(duration - elapsedMs / 1000)) : duration;
  const isOfficial = duration === 300;

  // Compared as visual characters (graphemes), not raw string units —
  // see lib/typing-utils.ts. This is what both the highlighting below
  // and the live "___ wpm" readout are based on.
  const targetG = useMemo(() => graphemes(target), [target]);
  const typedG = useMemo(() => graphemes(typed), [typed]);
  const stats = useMemo(() => liveStats(targetG, typedG, elapsedMs), [targetG, typedG, elapsedMs]);

  // Keeps the current line scrolled into view inside the fixed-height
  // passage box, so the passage reads like a few lines flowing past
  // rather than one long block taking up the whole page.
  useEffect(() => {
    caretRef.current?.scrollIntoView({ block: "center", behavior: typed ? "smooth" : "auto" });
  }, [typedG.length, typed]);

  // Submit once, the moment the run finishes — scored by the server, not
  // by this component's own arithmetic (see lib/queries/typing.ts). The
  // results popup opens right away with a brief "grading" state rather
  // than waiting for the response, so finishing always reads as one
  // continuous moment instead of the page just going quiet.
  useEffect(() => {
    if (done && !submittedRef.current && startedAt) {
      submittedRef.current = true;
      setResultOpen(true);
      submit.mutate({ lang, durationSeconds: duration, target, typed });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, startedAt]);

  function handleChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    if (done) return;
    const value = e.target.value;
    const valueLength = graphemes(value).length;
    if (!startedAt) setStartedAt(Date.now());
    if (valueLength <= targetG.length) setTyped(value);
    if (valueLength >= targetG.length) setFinishedAt(Date.now());
  }

  const result = submit.data;
  const bestForLang = best?.find((b) => b.lang === lang);
  const isNewBest = !!result && (!bestForLang || result.netWpm >= bestForLang.net_wpm);

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-10">
      <div>
        <p className="font-data text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          Computer Skill Test practice
        </p>
        <h1 className="mt-1 font-headline text-3xl font-semibold sm:text-4xl">Typing test</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The final-stage Computer Skill Test for Kharidar, Nayab Subba and Section Officer includes typing in
          both Nepali (Unicode) and English. Practice both here — your best scores are saved and earn XP.
        </p>
      </div>

      <Card className="flex items-start gap-3 border-secondary/30 bg-secondary/5 p-4 text-sm">
        <Laptop className="mt-0.5 size-5 shrink-0 text-secondary-fg" strokeWidth={1.5} />
        <p className="text-secondary-fg">
          Practice this on a desktop or laptop keyboard, not a phone screen. For Nepali, turn on a Nepali Unicode
          input method in your computer&rsquo;s keyboard settings first — that is what Lok Sewa Aayog&rsquo;s own
          test centres use, not Preeti.
        </p>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {(["ne", "en"] as TypingLang[]).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => {
                setLang(l);
                reset(l, duration);
              }}
              className={
                lang === l
                  ? "rounded-full bg-ink px-4 py-1.5 text-sm font-medium text-paper"
                  : "rounded-full border border-border bg-card px-4 py-1.5 text-sm font-medium hover:border-ink/30"
              }
            >
              {l === "ne" ? "नेपाली" : "English"}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          {DURATIONS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                setDuration(d);
                reset(lang, d);
              }}
              className={
                duration === d
                  ? "rounded-full bg-ink px-4 py-1.5 text-sm font-medium text-paper"
                  : "rounded-full border border-border bg-card px-4 py-1.5 text-sm font-medium hover:border-ink/30"
              }
            >
              {d / 60} min{d === 300 ? " · Official" : ""}
            </button>
          ))}
        </div>
      </div>

      <details
        open={showSlab}
        onToggle={(e) => setShowSlab(e.currentTarget.open)}
        className="rounded-lg border border-border bg-card"
      >
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-2.5 text-xs font-medium text-muted-foreground [&::-webkit-details-marker]:hidden">
          How the {isOfficial ? "5-minute Computer Skill Test" : "official test"} is marked, out of 2.5
          <ChevronDown className="size-4 shrink-0 transition-transform [details[open]_&]:rotate-180" />
        </summary>
        <div className="space-y-1.5 border-t border-dashed border-border px-4 py-3 font-data text-xs">
          <div className="flex justify-between text-muted-foreground">
            <span>below {SLAB[lang].belowLabel} correct wpm</span>
            <span>0 marks</span>
          </div>
          {SLAB[lang].steps.map(([from, marks], i) => {
            const to = SLAB[lang].steps[i + 1]?.[0];
            return (
              <div key={from} className="flex justify-between">
                <span>
                  {from}
                  {to ? `–${to}` : "+"} correct wpm
                </span>
                <span className="font-semibold">{marks.toFixed(2)} marks</span>
              </div>
            );
          })}
          <p className="pt-1 font-sans text-[11px] normal-case tracking-normal text-muted-foreground">
            Correct words/minute = (total words typed − wrong words) / 5, from Kharidar&rsquo;s Computer Skill
            Test syllabus.
          </p>
        </div>
      </details>

      {bestForLang && !startedAt && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Trophy className="size-3.5 text-flag-fg" />
          Your best in {lang === "ne" ? "Nepali" : "English"}:{" "}
          <span className="font-data font-semibold text-foreground">{bestForLang.net_wpm} WPM</span>
          <span>·</span>
          <span className="font-data">{bestForLang.accuracy}% accuracy</span>
        </div>
      )}

      <Card className="relative space-y-4 overflow-hidden p-4 sm:p-6">
        <div className="flex items-center justify-between font-data text-sm">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Keyboard className="size-4" /> {done ? "Finished" : startedAt ? "Typing…" : "Start typing to begin"}
          </span>
          <span className="flex items-center gap-4">
            {startedAt && !done && (
              <span className="flex items-center gap-1 text-secondary-fg">
                <Zap className="size-3.5" /> {stats.netWpm} wpm
              </span>
            )}
            <span className="text-lg font-semibold tabular-nums">
              {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
            </span>
          </span>
        </div>

        <div className="relative">
          <div
            ref={scrollBoxRef}
            className={`h-[7.5rem] select-none overflow-hidden rounded-lg bg-muted/40 p-4 font-data text-lg leading-relaxed tracking-wide transition-[filter] ${!focused && !done ? "blur-[3px]" : ""}`}
          >
            <p className={lang === "ne" ? "lang-ne" : ""} aria-hidden>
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
          placeholder={lang === "ne" ? "यहाँ टाइप गर्नुहोस्..." : "Start typing here..."}
          className={`w-full resize-none rounded-lg border border-input bg-surface p-3 text-base outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 ${lang === "ne" ? "lang-ne" : ""}`}
        />
      </Card>

      <Button variant="outlined" onClick={() => reset()}>
        <RotateCcw className="size-4" /> {done ? "Try again" : "Restart"}
      </Button>

      {/* Result popup — opens the moment a run ends, shows a brief
          "grading" state while the server scores it, then reveals the
          real numbers. Marks (the syllabus-graded number) lead on the
          5-minute Official run since that's the one that actually
          counts; XP is always shown alongside it, not buried in a grid. */}
      <Dialog open={resultOpen} onOpenChange={setResultOpen}>
        <DialogContent className="text-center sm:max-w-sm">
          {submit.isPending || !result ? (
            <div className="flex flex-col items-center gap-3 py-8">
              <Loader2 className="size-8 animate-spin text-secondary-fg" />
              <p className="text-sm text-muted-foreground">Grading your run…</p>
            </div>
          ) : (
            <>
              <DialogHeader className="items-center">
                {isNewBest && (
                  <span className="mb-1 flex items-center gap-1.5 rounded-full bg-flag/15 px-3 py-1 text-xs font-semibold text-flag-fg">
                    <Award className="size-3.5" /> New personal best
                  </span>
                )}
                <DialogTitle className="text-base font-medium text-muted-foreground">
                  {isOfficial ? "Your marks" : "Run complete"}
                </DialogTitle>
                <DialogDescription className="sr-only">
                  Your typing test result: {result.netWpm} net WPM, {result.accuracy}% accuracy
                  {result.marks !== null ? `, ${result.marks.toFixed(2)} out of 2.5 marks` : ""}.
                </DialogDescription>
              </DialogHeader>

              <div className="py-2">
                {result.marks !== null ? (
                  <p className="font-stat text-6xl font-bold tabular-nums text-ink">
                    {result.marks.toFixed(2)}
                    <span className="text-2xl font-medium text-muted-foreground">/2.5</span>
                  </p>
                ) : (
                  <p className="font-stat text-6xl font-bold tabular-nums text-ink">
                    {result.netWpm}
                    <span className="ml-1 text-xl font-medium text-muted-foreground">wpm</span>
                  </p>
                )}
              </div>

              <div className="grid grid-cols-3 divide-x divide-dashed divide-border overflow-hidden rounded-lg border border-border">
                <div className="p-3">
                  <p className="text-[11px] text-muted-foreground">Net WPM</p>
                  <p className="font-stat text-lg font-semibold">{result.netWpm}</p>
                </div>
                <div className="p-3">
                  <p className="text-[11px] text-muted-foreground">Accuracy</p>
                  <p className="font-stat text-lg font-semibold">{result.accuracy}%</p>
                </div>
                <div className="bg-flag/10 p-3">
                  <p className="flex items-center justify-center gap-0.5 text-[11px] text-flag-fg">
                    <Zap className="size-3" /> XP earned
                  </p>
                  <p className="font-stat text-lg font-semibold text-flag-fg">{result.xpAwarded}</p>
                </div>
              </div>

              {!isOfficial && (
                <p className="text-xs text-muted-foreground">
                  Marks are only awarded on the 5-minute Official run, matching the syllabus&rsquo;s fixed word
                  count and duration.
                </p>
              )}
              {result.xpAwarded === 0 && (
                <p className="text-xs text-muted-foreground">
                  No XP this run — type at least 20 characters with 80% accuracy or better (max 10 XP-earning
                  runs a day).
                </p>
              )}

              <Button
                onClick={() => {
                  setResultOpen(false);
                  reset();
                }}
              >
                <RotateCcw className="size-4" /> Try again
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>

      {recent && recent.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-data text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
            Recent runs
          </h2>
          <Card className="divide-y divide-border overflow-hidden p-0">
            {recent.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm">
                <span className="flex items-center gap-2">
                  <span className="lang-ne text-xs text-muted-foreground">
                    {r.lang === "ne" ? "नेपाली" : "English"}
                  </span>
                  <span className="font-data text-xs text-muted-foreground">{r.duration_seconds / 60}min</span>
                </span>
                <span className="font-data font-semibold">
                  {r.marks !== null ? `${r.marks.toFixed(2)}/2.5` : `${r.net_wpm} wpm`}
                </span>
                <span className="font-data text-xs text-muted-foreground">{r.accuracy}%</span>
                {r.xp_awarded > 0 && (
                  <span className="flex items-center gap-1 font-data text-xs text-flag-fg">
                    <Zap className="size-3" /> +{r.xp_awarded}
                  </span>
                )}
              </div>
            ))}
          </Card>
        </section>
      )}

      <p className="text-xs text-muted-foreground">
        The 5-minute run and marks slab come directly from the Kharidar syllabus&rsquo;s Computer Skill Test.
        Nayab Subba and Section Officer use the same typing components — check your own notice for any
        post-specific difference.
      </p>
    </div>
  );
}
