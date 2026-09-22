"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Keyboard, Laptop, RotateCcw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ENGLISH_PASSAGES, NEPALI_PASSAGES } from "@/lib/typing-passages";

type Lang = "en" | "ne";
const DURATIONS = [1, 3, 5] as const;

function buildText(pool: string[], minChars: number) {
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  let text = "";
  let i = 0;
  while (text.length < minChars) {
    text += (text ? " " : "") + shuffled[i % shuffled.length];
    i++;
  }
  return text;
}

export function TypingTest() {
  const [lang, setLang] = useState<Lang>("ne");
  const [duration, setDuration] = useState<(typeof DURATIONS)[number]>(1);
  const [target, setTarget] = useState(() => buildText(NEPALI_PASSAGES, 220));
  const [typed, setTyped] = useState("");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [finishedAt, setFinishedAt] = useState<number | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const reset = useCallback(
    (nextLang: Lang = lang, nextDuration: typeof duration = duration) => {
      const pool = nextLang === "ne" ? NEPALI_PASSAGES : ENGLISH_PASSAGES;
      // Comfortably more characters than anyone types in the window, so
      // the test always ends on the clock, never on running out of text.
      setTarget(buildText(pool, nextDuration * 220));
      setTyped("");
      setStartedAt(null);
      setFinishedAt(null);
      setNow(null);
    },
    [lang, duration],
  );

  useEffect(() => {
    if (!startedAt || finishedAt) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t - startedAt >= duration * 60_000) {
        setFinishedAt(t);
      }
    }, 200);
    return () => clearInterval(id);
  }, [startedAt, finishedAt, duration]);

  const secondsLeft = useMemo(() => {
    if (!startedAt) return duration * 60;
    const elapsed = ((finishedAt ?? now ?? startedAt) - startedAt) / 1000;
    return Math.max(0, Math.ceil(duration * 60 - elapsed));
  }, [startedAt, finishedAt, now, duration]);

  const stats = useMemo(() => {
    let correct = 0;
    for (let i = 0; i < typed.length; i++) {
      if (typed[i] === target[i]) correct++;
    }
    const incorrect = typed.length - correct;
    const minutes = startedAt ? Math.max((finishedAt ?? now ?? startedAt) - startedAt, 1) / 60_000 : 0;
    const grossWpm = minutes > 0 ? Math.round(typed.length / 5 / minutes) : 0;
    const netWpm = minutes > 0 ? Math.max(0, Math.round(correct / 5 / minutes - incorrect / minutes)) : 0;
    const accuracy = typed.length > 0 ? Math.round((correct / typed.length) * 100) : 100;
    return { correct, incorrect, grossWpm, netWpm, accuracy };
  }, [typed, target, startedAt, finishedAt, now]);

  const done = !!finishedAt;

  function handleChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    if (done) return;
    const value = e.target.value;
    if (!startedAt) setStartedAt(Date.now());
    if (value.length <= target.length) setTyped(value);
    if (value.length >= target.length) setFinishedAt(Date.now());
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-10">
      <div>
        <p className="font-data text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          Computer Skill Test practice
        </p>
        <h1 className="mt-1 font-headline text-3xl font-semibold sm:text-4xl">Typing test</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The final-stage Computer Skill Test for Kharidar, Nayab Subba and Section Officer includes typing in
          both Nepali (Unicode) and English. Practice both here.
        </p>
      </div>

      <Card className="flex items-start gap-3 border-secondary/30 bg-secondary/5 p-4 text-sm">
        <Laptop className="mt-0.5 size-5 shrink-0 text-secondary-fg" strokeWidth={1.5} />
        <p className="text-secondary-fg">
          Practice this on a desktop or laptop keyboard, not a phone screen. For Nepali, turn on a Nepali Unicode
          input method in your computer&rsquo;s keyboard settings first — that is what Lok Sewa Aayog&rsquo;s own test
          centres use, not Preeti.
        </p>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {(["ne", "en"] as Lang[]).map((l) => (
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
                  : "rounded-full border border-border bg-card px-4 py-1.5 text-sm font-medium"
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
                  : "rounded-full border border-border bg-card px-4 py-1.5 text-sm font-medium"
              }
            >
              {d} min
            </button>
          ))}
        </div>
      </div>

      <Card className="space-y-4 p-4 sm:p-6">
        <div className="flex items-center justify-between font-data text-sm">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Keyboard className="size-4" /> {done ? "Finished" : startedAt ? "Typing…" : "Start typing to begin"}
          </span>
          <span className="text-lg font-semibold tabular-nums">
            {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
          </span>
        </div>

        <p
          className={`select-none rounded-lg bg-muted/40 p-4 text-lg leading-relaxed ${lang === "ne" ? "lang-ne" : ""}`}
          aria-hidden
        >
          {target.split("").map((ch, i) => {
            let cls = "text-muted-foreground";
            if (i < typed.length) cls = typed[i] === ch ? "text-correct-fg" : "bg-wrong/20 text-wrong-fg";
            else if (i === typed.length) cls = "bg-flag/40 text-foreground";
            return (
              <span key={i} className={cls}>
                {ch}
              </span>
            );
          })}
        </p>

        <textarea
          ref={inputRef}
          value={typed}
          onChange={handleChange}
          disabled={done}
          rows={3}
          autoFocus
          placeholder={lang === "ne" ? "यहाँ टाइप गर्नुहोस्..." : "Start typing here..."}
          className={`w-full resize-none rounded-lg border border-input bg-surface p-3 text-base outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 ${lang === "ne" ? "lang-ne" : ""}`}
        />
      </Card>

      {done && (
        <Card className="grid grid-cols-2 divide-x divide-dashed divide-border overflow-hidden p-0 sm:grid-cols-4">
          {[
            { label: "Net WPM", value: stats.netWpm },
            { label: "Gross WPM", value: stats.grossWpm },
            { label: "Accuracy", value: `${stats.accuracy}%` },
            { label: "Errors", value: stats.incorrect },
          ].map((s) => (
            <div key={s.label} className="p-4">
              <p className="text-xs font-medium text-muted-foreground">{s.label}</p>
              <p className="font-stat text-2xl font-semibold tabular-nums sm:text-3xl">{s.value}</p>
            </div>
          ))}
        </Card>
      )}

      <Button variant="outlined" onClick={() => reset()}>
        <RotateCcw className="size-4" /> {done ? "Try again" : "Restart"}
      </Button>

      <p className="text-xs text-muted-foreground">
        Net WPM = correct words per minute minus errors. This is a practice tool built for exam prep — the exact
        speed and accuracy cutoff used at your test centre is set by the notice for your post, so confirm it there.
      </p>
    </div>
  );
}
