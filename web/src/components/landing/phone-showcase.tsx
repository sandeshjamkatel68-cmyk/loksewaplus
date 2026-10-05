"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Flame,
  GraduationCap,
  MessageCircleQuestion,
  Radio,
  ThumbsUp,
  Video,
  XCircle,
} from "lucide-react";

// Curated (not live-data) recreations of real screens, used purely as
// marketing mockups inside the phone frame below. Kept intentionally
// simple/static — this is a showcase, not a second copy of the app.

function LoadingMock() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 bg-ink p-3.5">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-paper/10">
        <GraduationCap className="size-6 text-paper" />
      </span>
      <p className="font-headline text-[13px] font-semibold text-paper">लोकसेवा Plus</p>
      <span className="mt-1 size-4 animate-spin rounded-full border-2 border-paper/25 border-t-paper" />
    </div>
  );
}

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

function FinalAnswerMock() {
  return (
    <div className="flex h-full flex-col items-center bg-paper p-3.5 text-center">
      <p className="text-[9px] text-slate">Set Submitted</p>
      <div className="relative mt-2 flex size-16 items-center justify-center rounded-full border-4 border-correct">
        <span className="font-stat text-[14px] font-bold text-ink">84%</span>
      </div>
      <span className="mt-2 rounded-full bg-correct/15 px-2.5 py-1 text-[9px] font-semibold text-correct-fg">
        Passed
      </span>
      <div className="mt-3 grid w-full grid-cols-3 gap-1.5">
        {[
          ["17", "सही", "text-correct-fg"],
          ["2", "गलत", "text-wrong-fg"],
          ["1", "छुटेको", "text-slate"],
        ].map(([value, label, color]) => (
          <div key={label} className="rounded-lg border border-border bg-surface p-2">
            <p className={`font-stat text-[12px] font-bold ${color}`}>{value}</p>
            <p className="lang-ne text-[7px] text-slate">{label}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 w-full rounded-lg bg-ink py-2 text-[9px] font-semibold text-paper">उत्तरहरू हेर्नुहोस्</div>
    </div>
  );
}

const MISTAKES = [
  { q: "संघीय संसदको तल्लो सदन कुन हो?", topic: "Constitution" },
  { q: "नेपालको सबैभन्दा अग्लो हिमाल कुन हो?", topic: "Geography" },
  { q: "'परिश्रम' शब्दको विलोम शब्द कुन हो?", topic: "Nepali Grammar" },
];

function MistakeBankMock() {
  return (
    <div className="flex h-full flex-col bg-paper p-3.5">
      <p className="text-[11px] font-semibold text-ink">मिस्टेक बैंक</p>
      <div className="mt-2.5 space-y-1.5">
        {MISTAKES.map((m) => (
          <div key={m.q} className="rounded-lg border border-wrong/20 bg-wrong/5 p-2">
            <div className="flex items-start gap-1.5">
              <XCircle className="mt-0.5 size-3 shrink-0 text-wrong-fg" />
              <p className="lang-ne text-[9px] leading-snug text-ink">{m.q}</p>
            </div>
            <p className="mt-1 text-[7px] text-slate">{m.topic}</p>
          </div>
        ))}
      </div>
      <div className="mt-auto w-full rounded-lg bg-secondary py-2 text-center text-[9px] font-semibold text-white">
        फेरि अभ्यास गर्नुहोस्
      </div>
    </div>
  );
}

function LiveClassesMock() {
  return (
    <div className="flex h-full flex-col bg-paper p-3.5">
      <p className="text-[11px] font-semibold text-ink">लाइभ कक्षाहरू</p>
      <div className="mt-2.5 rounded-xl bg-ink p-2.5 text-paper">
        <span className="flex items-center gap-1 text-[8px] font-semibold text-flag">
          <Radio className="size-2.5" /> LIVE NOW
        </span>
        <p className="mt-1 text-[10px] font-semibold">Constitution Deep Dive</p>
        <p className="text-[8px] text-paper/60">with Ram Sharma</p>
        <div className="mt-2 rounded-md bg-paper py-1.5 text-center text-[8px] font-semibold text-ink">Join now</div>
      </div>
      <div className="mt-2.5 space-y-1.5">
        {[
          ["Economics Revision", "Tomorrow · 6 PM"],
          ["Mock Interview Tips", "Fri · 5 PM"],
        ].map(([title, time]) => (
          <div key={title} className="flex items-center gap-2 rounded-lg border border-border p-2">
            <Video className="size-3.5 shrink-0 text-secondary-fg" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[9px] font-medium text-ink">{title}</p>
              <p className="text-[7px] text-slate">{time}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const QNA = [
  { q: "टाइपिङ टेस्टमा मार्क्स कसरी गणना हुन्छ?", replies: 4 },
  { q: "खरिदार र नासुको पाठ्यक्रम फरक छ?", replies: 7 },
];

function CommunityQnaMock() {
  return (
    <div className="flex h-full flex-col bg-paper p-3.5">
      <div className="flex items-center gap-1.5">
        <MessageCircleQuestion className="size-3.5 text-secondary-fg" />
        <p className="text-[11px] font-semibold text-ink">Ask &amp; Answer</p>
      </div>
      <div className="mt-2.5 space-y-2">
        {QNA.map((item) => (
          <div key={item.q} className="rounded-lg border border-border p-2">
            <div className="flex items-center gap-1.5">
              <span className="size-4 shrink-0 rounded-full bg-secondary/20" />
              <p className="lang-ne flex-1 text-[9px] leading-snug text-ink">{item.q}</p>
            </div>
            <div className="mt-1.5 flex items-center gap-3 text-[7px] text-slate">
              <span className="flex items-center gap-0.5">
                <ThumbsUp className="size-2.5" /> 12
              </span>
              <span>{item.replies} जवाफहरू</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const SCREENS = [
  { eyebrow: "सुरु हुँदै", heading: "Opens in an instant", caption: "A fast, native-feeling start every time you open the app.", Mock: LoadingMock },
  { eyebrow: "ड्यासबोर्ड", heading: "Everything at a glance", caption: "Your streak, XP, and every exam category — one home screen.", Mock: DashboardMock },
  { eyebrow: "अभ्यास", heading: "Practice that feels real", caption: "Bilingual questions with instant feedback, styled like the real exam.", Mock: QuizMock },
  { eyebrow: "नतिजा", heading: "Know your score instantly", caption: "Correct, wrong, and skipped — broken down the moment you submit.", Mock: FinalAnswerMock },
  { eyebrow: "मिस्टेक बैंक", heading: "Every wrong answer, remembered", caption: "Mistakes automatically become their own targeted practice set.", Mock: MistakeBankMock },
  { eyebrow: "लाइभ कक्षा", heading: "Live classes, not just PDFs", caption: "Join real sessions with real teachers, not a static guidebook.", Mock: LiveClassesMock },
  { eyebrow: "प्रश्नोत्तर", heading: "Ask anything, anytime", caption: "Stuck on a concept? Ask the community and our team directly.", Mock: CommunityQnaMock },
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
    <section ref={sectionRef} style={{ height: `${SCREENS.length * 55}vh` }} className="relative bg-surface">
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
