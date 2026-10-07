"use client";

import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";

const QUESTION = "नेपालको संविधान (२०७२) मा कति भाग, धारा र अनुसूची रहेका छन्?";
// Nepal's 2072 BS constitution: 35 parts, 308 articles, 9 schedules —
// option A is the factually correct one.
const OPTIONS = [
  { label: "३५ भाग, ३०८ धारा, ९ अनुसूची", correct: true },
  { label: "३४ भाग, ३०५ धारा, ८ अनुसूची", correct: false },
  { label: "३५ भाग, ३०५ धारा, ९ अनुसूची", correct: false },
  { label: "३६ भाग, ३०८ धारा, ९ अनुसूची", correct: false },
];

// Loops through: highlight A (correct, holds longer with a check) -> B
// -> C -> D -> reset. Purely decorative, gives the "Live" badge on
// this card something to actually back up. No layout-affecting DOM
// changes (only class/icon swaps), so it can't introduce CLS.
export function QuizDemoCard() {
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    let step = 0;
    const order = [0, 1, 2, 3, -1];
    const holdMs = order.map((i) => (i === -1 ? 1400 : OPTIONS[i].correct ? 2200 : 900));
    let timer: ReturnType<typeof setTimeout>;
    function advance() {
      setActiveIndex(order[step]);
      timer = setTimeout(() => {
        step = (step + 1) % order.length;
        advance();
      }, holdMs[step]);
    }
    advance();
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="relative rounded-xl border-2 border-ink/10 bg-ink p-5 text-paper shadow-2xl sm:p-8">
      <div className="flex items-center gap-2">
        <span className="relative flex size-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-flag opacity-75" />
          <span className="relative inline-flex size-2 rounded-full bg-flag" />
        </span>
        <p className="font-data text-[11px] uppercase tracking-widest text-paper/60 sm:text-xs">Daily Challenge · Live</p>
      </div>
      <p className="lang-ne mt-3.5 text-base font-semibold leading-snug sm:mt-4 sm:text-lg">{QUESTION}</p>
      <div className="mt-4 space-y-2 sm:mt-5 sm:space-y-2.5">
        {OPTIONS.map((opt, i) => {
          const isActive = activeIndex === i;
          const showCorrect = isActive && opt.correct;
          return (
            <div
              key={i}
              className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-[13px] transition-all duration-300 sm:gap-3 sm:px-3.5 sm:py-2.5 sm:text-sm ${
                showCorrect
                  ? "border-correct bg-correct/15"
                  : isActive
                    ? "border-white/40 bg-white/10"
                    : "border-white/15"
              }`}
            >
              <span
                className={`flex size-5 shrink-0 items-center justify-center rounded-full border font-data text-[11px] transition-colors duration-300 sm:size-6 sm:text-xs ${
                  showCorrect ? "border-correct bg-correct text-white" : "border-white/30"
                }`}
              >
                {showCorrect ? <CheckCircle2 className="size-3.5" /> : String.fromCharCode(65 + i)}
              </span>
              <span className="lang-ne">{opt.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
