"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Flame, Trophy } from "lucide-react";

// Four curated (not live-data) recreations of real screens, used purely
// as marketing mockups inside the phone frame below. Kept intentionally
// simple/static — this is a showcase, not a second copy of the app.

function DashboardMock() {
  return (
    <div className="flex h-full flex-col bg-paper p-3.5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[9px] text-slate">नमस्ते 👋</p>
          <p className="text-[12px] font-semibold text-ink">सन्देश</p>
        </div>
        <span className="flex items-center gap-1 rounded-full bg-flag/15 px-2 py-1 text-[9px] font-semibold text-flag-fg">
          <Flame className="size-3" /> 14
        </span>
      </div>
      <div className="mt-3 rounded-xl bg-ink p-3 text-paper">
        <p className="text-[9px] text-paper/60">आजको लक्ष्य</p>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-paper/20">
          <div className="h-full w-[70%] rounded-full bg-flag" />
        </div>
        <p className="mt-1 text-[8px] text-paper/50">35 / 50 XP</p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {["लोकसेवा", "करेन्ट अफेयर्स", "टाइपिङ", "सिलेबस"].map((label) => (
          <div key={label} className="rounded-lg border border-border bg-surface p-2">
            <span className="block size-5 rounded-md bg-secondary/15" />
            <p className="lang-ne mt-1.5 text-[9px] font-medium text-ink">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

const QUIZ_OPTIONS = ["३५ भाग, ३०८ धारा", "३४ भाग, ३०५ धारा", "३५ भाग, ३०५ धारा", "३६ भाग, ३०८ धारा"];

function QuizMock() {
  return (
    <div className="flex h-full flex-col bg-paper p-3.5">
      <div className="flex items-center justify-between text-[8px] text-slate">
        <span>Section Officer · Set 3</span>
        <span>प्रश्न ४/२०</span>
      </div>
      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-border">
        <div className="h-full w-1/5 rounded-full bg-secondary" />
      </div>
      <p className="lang-ne mt-3 text-[11px] font-semibold leading-snug text-ink">
        नेपालको संविधान (२०७२) मा कति भाग रहेका छन्?
      </p>
      <div className="mt-2.5 space-y-1.5">
        {QUIZ_OPTIONS.map((opt, i) => (
          <div
            key={opt}
            className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-[9px] ${
              i === 2 ? "border-correct bg-correct/10" : "border-border"
            }`}
          >
            <span
              className={`flex size-3.5 shrink-0 items-center justify-center rounded-full border text-[7px] ${
                i === 2 ? "border-correct bg-correct text-white" : "border-slate/40 text-slate"
              }`}
            >
              {i === 2 ? <CheckCircle2 className="size-2.5" /> : String.fromCharCode(65 + i)}
            </span>
            <span className="lang-ne text-ink">{opt}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const LEADERBOARD = [
  { name: "आकाश श्रेष्ठ", score: 2840 },
  { name: "सपना राई", score: 2715 },
  { name: "सन्देश जाम्काटेल", score: 2690 },
  { name: "प्रतिक थापा", score: 2410 },
  { name: "निशा गुरुङ", score: 2355 },
];
const MEDAL_COLORS = ["bg-amber-400", "bg-slate-300", "bg-amber-700"];

function LeaderboardMock() {
  return (
    <div className="flex h-full flex-col bg-paper p-3.5">
      <div className="flex items-center gap-1.5">
        <Trophy className="size-3.5 text-flag-fg" />
        <p className="text-[11px] font-semibold text-ink">यस हप्ताको लिडरबोर्ड</p>
      </div>
      <div className="mt-2.5 space-y-1.5">
        {LEADERBOARD.map((row, i) => (
          <div
            key={row.name}
            className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${i === 2 ? "bg-secondary/10" : ""}`}
          >
            <span
              className={`flex size-4 shrink-0 items-center justify-center rounded-full text-[7px] font-bold text-white ${
                MEDAL_COLORS[i] ?? "bg-border text-slate"
              }`}
            >
              {i + 1}
            </span>
            <span className="size-5 shrink-0 rounded-full bg-secondary/20" />
            <span className="lang-ne flex-1 truncate text-[9px] font-medium text-ink">{row.name}</span>
            <span className="font-data text-[9px] text-slate">{row.score}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProgressMock() {
  const bars = [40, 65, 50, 80, 45, 90, 70];
  return (
    <div className="flex h-full flex-col bg-paper p-3.5">
      <p className="text-[11px] font-semibold text-ink">तपाईंको प्रगति</p>
      <div className="mt-2.5 grid grid-cols-3 gap-1.5">
        {[
          ["82%", "शुद्धता"],
          ["1,240", "प्रश्न"],
          ["14", "दिन"],
        ].map(([value, label]) => (
          <div key={label} className="rounded-lg border border-border bg-surface p-2 text-center">
            <p className="font-stat text-[12px] font-bold text-ink">{value}</p>
            <p className="lang-ne text-[7px] text-slate">{label}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 flex h-16 items-end gap-1.5">
        {bars.map((h, i) => (
          <div key={i} className="flex-1 rounded-t-sm bg-secondary/60" style={{ height: `${h}%` }} />
        ))}
      </div>
    </div>
  );
}

const SCREENS = [
  { eyebrow: "ड्यासबोर्ड", heading: "Everything at a glance", caption: "Your streak, XP, and every exam category — one home screen.", Mock: DashboardMock },
  { eyebrow: "अभ्यास", heading: "Practice that feels real", caption: "Bilingual questions with instant feedback, styled like the real exam.", Mock: QuizMock },
  { eyebrow: "लिडरबोर्ड", heading: "See where you stand", caption: "Compete with other aspirants every week, not just against a syllabus.", Mock: LeaderboardMock },
  { eyebrow: "प्रगति", heading: "Progress you can see", caption: "Accuracy, streaks, and weekly activity tracked automatically.", Mock: ProgressMock },
];

function PhoneFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative mx-auto aspect-[9/19.5] w-[230px] shrink-0 rounded-[2.25rem] border-[8px] border-ink bg-ink shadow-2xl sm:w-[260px] sm:rounded-[2.5rem] sm:border-[10px]">
      <div className="absolute left-1/2 top-0 z-10 h-5 w-24 -translate-x-1/2 rounded-b-xl bg-ink sm:h-6 sm:w-28" />
      <div className="relative h-full w-full overflow-hidden rounded-[1.6rem] sm:rounded-[1.9rem]">{children}</div>
    </div>
  );
}

/** A sticky phone mockup that scrubs through four curated screens as the
 *  visitor scrolls past this section — the "scroll the app like a real
 *  phone" showcase. Pure scroll-position math (rAF-throttled), no
 *  animation library, same budget-conscious approach as Reveal. */
export function PhoneShowcase() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let raf = 0;
    function update() {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = rect.height - window.innerHeight;
      const scrolled = Math.min(Math.max(-rect.top, 0), Math.max(scrollable, 1));
      const progress = scrollable > 0 ? scrolled / scrollable : 0;
      const idx = Math.min(SCREENS.length - 1, Math.floor(progress * SCREENS.length));
      setActive(idx);
    }
    function onScroll() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const current = SCREENS[active];

  return (
    <section ref={sectionRef} style={{ height: `${SCREENS.length * 70}vh` }} className="relative bg-surface">
      <div className="sticky top-14 flex min-h-[calc(100vh-3.5rem)] items-center overflow-hidden py-10 sm:top-16 sm:min-h-[calc(100vh-4rem)]">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16">
          <div className="order-2 text-center lg:order-1 lg:text-left">
            <span className="inline-flex items-center rounded-full bg-secondary/10 px-3 py-1 text-xs font-semibold text-secondary-fg">
              {current.eyebrow}
            </span>
            <h2 className="mt-3 font-headline text-2xl font-semibold transition-all duration-300 sm:text-3xl">
              {current.heading}
            </h2>
            <p className="mx-auto mt-3 max-w-sm text-sm text-slate transition-all duration-300 lg:mx-0">
              {current.caption}
            </p>
            <div className="mt-5 flex justify-center gap-1.5 lg:justify-start">
              {SCREENS.map((s, i) => (
                <span
                  key={s.eyebrow}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === active ? "w-6 bg-secondary" : "w-1.5 bg-border"
                  }`}
                />
              ))}
            </div>
          </div>
          <div className="order-1 lg:order-2">
            <PhoneFrame>
              {SCREENS.map(({ Mock, eyebrow }, i) => (
                <div
                  key={eyebrow}
                  // top- clears the notch (an absolutely-positioned
                  // sibling one level up) instead of inset-0, which would
                  // sit the screen content's top:0 behind it, not below it.
                  className="absolute inset-x-0 bottom-0 top-5 transition-opacity duration-500 sm:top-6"
                  style={{ opacity: active === i ? 1 : 0, pointerEvents: active === i ? "auto" : "none" }}
                >
                  <Mock />
                </div>
              ))}
            </PhoneFrame>
          </div>
        </div>
      </div>
    </section>
  );
}
