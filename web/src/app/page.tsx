import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpenCheck,
  Building2,
  ClipboardList,
  FileLock2,
  GraduationCap,
  Landmark,
  Keyboard,
  Laptop2,
  Newspaper,
  Scale,
  Shield,
  Sprout,
  Trophy,
  MessageCircleQuestion,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { createPublicClient } from "@/lib/supabase/public";
import { Reveal } from "@/components/landing/reveal";
import { AnimatedCounter } from "@/components/landing/animated-counter";
import { HomepageMiniQuiz } from "@/components/landing/homepage-mini-quiz";
import { PlayStoreButton } from "@/components/landing/play-store-button";
import { BrandMark } from "@/components/brand-mark";
import { AdSenseTag } from "@/components/public/adsense-tag";

const features = [
  {
    icon: BookOpenCheck,
    title: "Reviewed question bank",
    desc: "Every question is published only after bilingual review, with full Nepali and English parity.",
  },
  {
    icon: Trophy,
    title: "Practice that adapts",
    desc: "Your mistake bank turns every wrong answer into a targeted practice set.",
  },
  {
    icon: Keyboard,
    title: "Typing test with marks",
    desc: "Nepali and English typing practice scored with the Kharidar marks slab.",
  },
  {
    icon: MessageCircleQuestion,
    title: "Ask & Answer",
    desc: "Ask anything about exams or the syllabus. Aspirants and our team answer, inside the app.",
  },
];

const CATEGORY_ICONS: Record<string, typeof Shield> = {
  shield: Shield,
  "grad-cap": GraduationCap,
  bank: Landmark,
  "file-lock": FileLock2,
};

// Most categories have no `icon` column set yet, so fall back to a
// slug match before defaulting to the generic Shield - without this
// every category row renders the same icon, which made an 8-row list
// look like one row repeated.
const SLUG_ICONS: Record<string, typeof Shield> = {
  "llb-entrance-prep": Scale,
  "current-affairs": Newspaper,
  loksewa: Landmark,
  "sangathit-sanstha-pretest": Building2,
  bca: Laptop2,
  "agriculture-and-veterinary-special-gk": Sprout,
  "pretest-full-set": ClipboardList,
  "gorkhapatra-mcq-2083": FileLock2,
};

function iconForCategory(cat: { icon: string | null; slug: string }) {
  return CATEGORY_ICONS[cat.icon ?? ""] ?? SLUG_ICONS[cat.slug] ?? Shield;
}

// Rotating accent so the category list (and anywhere else that needs
// a per-row chip color) doesn't read as one flat monochrome column.
const ROW_ACCENTS = [
  "bg-secondary/10 text-secondary-fg",
  "bg-flag/15 text-flag-fg",
  "bg-wrong/10 text-wrong-fg",
  "bg-correct/10 text-correct-fg",
];

const structuredData = {
  "@context": "https://schema.org",
  "@type": "EducationalOrganization",
  name: "Loksewa Plus",
  url: "https://www.loksewaplus.com",
  description:
    "Bilingual Loksewa exam preparation platform with a reviewed question bank, an official syllabus library, a typing test with Kharidar marks, and a community to ask and answer.",
  sameAs: [],
};

export const revalidate = 3600;

export default async function LandingPage() {
  const supabase = createPublicClient();
  const [{ data: stats }, { data: categories }, { data: demoRows }] = await Promise.all([
    supabase.rpc("get_public_stats").maybeSingle(),
    supabase
      .from("categories")
      .select("id, name_en, name_ne, slug, description_en, icon, code")
      .eq("is_active", true)
      .order("sort_order"),
    // A real interactive 5-question practice round for the homepage
    // specimen, not a scripted animation. question_options itself is
    // staff-only (see 0013_fix_options_exposure.sql - a real leak fix,
    // not just a convention) so this goes through a dedicated,
    // narrowly-scoped RPC that deliberately exposes is_correct for a
    // small random public sample only - the same trade-off the old
    // hardcoded demo question already made, just real and rotating
    // instead of one fixed question baked into the client bundle (see
    // 0095_homepage_demo_quiz.sql).
    supabase.rpc("get_homepage_demo_questions", { p_limit: 5 }),
  ]);
  const demoQuestionsMap = new Map<string, { id: string; questionEn: string; options: { id: string; label: string; textEn: string; isCorrect: boolean }[] }>();
  for (const row of demoRows ?? []) {
    if (!demoQuestionsMap.has(row.question_id)) {
      demoQuestionsMap.set(row.question_id, { id: row.question_id, questionEn: row.question_en, options: [] });
    }
    demoQuestionsMap.get(row.question_id)!.options.push({
      id: row.option_id,
      label: row.label,
      textEn: row.text_en,
      isCorrect: row.is_correct,
    });
  }
  const demoQuestions = Array.from(demoQuestionsMap.values()).filter((q) => q.options.length >= 2);

  return (
    <div className="min-h-screen overflow-x-clip bg-paper text-ink" data-theme="light">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <AdSenseTag />
      <header className="sticky top-0 z-30 border-b border-border bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] sm:px-6 sm:pb-4 sm:pt-[calc(1rem+env(safe-area-inset-top))]">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <BrandMark />
            <span className="truncate font-headline text-base font-semibold sm:text-lg">लोकसेवा Plus</span>
          </div>
          <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
            <Link href="#features" className="text-slate hover:text-ink">Features</Link>
            <Link href="#categories" className="text-slate hover:text-ink">Exams</Link>
            <Link href="/syllabus" className="text-slate hover:text-ink">Syllabus</Link>
          </nav>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <Button asChild variant="ghost" size="sm" className="px-2.5 sm:px-4">
              <Link href="/signin">Sign in</Link>
            </Button>
            <Button asChild size="sm" className="px-3 sm:px-4">
              <Link href="/signup">Get started</Link>
            </Button>
          </div>
        </div>
      </header>
      <main>

      {/* Hero - deliberately NOT the headline-left/app-screenshot-right
          split that nearly every SaaS template uses: no floating UI
          mockup card at all here. Full-width, text-first, like a
          notice/circular heading - the actual product demo moved down
          into the specimen exhibits below, on equal footing with the
          other real content instead of posed next to the headline. */}
      <section className="relative overflow-hidden bg-paper">
        <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-10">
          <div className="flex items-center gap-3 border-y border-border py-2 font-data text-[10px] uppercase tracking-[0.18em] text-slate sm:text-xs">
            <span>Reg. No. LP/2082</span>
            <span className="h-3 w-px bg-border" />
            <span>Lok Sewa Aayog syllabus aligned</span>
            <span className="hidden h-3 w-px bg-border sm:block" />
            <span className="hidden sm:block">Nepali &amp; English parity</span>
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20">
          <h1 className="max-w-3xl font-headline text-[2.25rem] font-semibold leading-[1.1] sm:text-6xl md:text-[4rem]">
            Prepare for Loksewa in नेपाली and English.
          </h1>
          <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-slate sm:text-lg">
            A trustworthy, reviewed question bank, the official syllabus, a typing test and practice that
            adapts to your mistakes: everything the guide books and Facebook groups never gave you.
          </p>
          <a
            href="#try-it"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-secondary-fg underline decoration-secondary/40 underline-offset-4 hover:decoration-secondary"
          >
            Try 5 real questions free, no signup <ArrowDown className="size-3.5" />
          </a>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href="/signup">
                Start preparing free <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="outlined" size="lg" className="w-full sm:w-auto">
              <Link href="/categories">Browse exam categories</Link>
            </Button>
            <PlayStoreButton size="lg" className="sm:ml-1" />
          </div>

          {/* Stat ledger spans the full hero width now, like a real
              tally line running the width of a page, not a small table
              stopping halfway and leaving the rest of a wide screen
              empty (the actual cause of the hero "feeling empty" on a
              real desktop monitor - it wasn't the font or the content,
              it was dead space nothing else filled). Each cell now
              carries a colored top bar and a bigger number so the
              strip reads as a real trust signal instead of a plain
              data table floating in whitespace. */}
          <div className="mt-10 grid grid-cols-2 divide-x divide-border border-y border-border sm:grid-cols-4">
            {[
              { value: stats?.total_questions ?? 0, suffix: "+", label: "Questions", delay: 150, bar: "bg-secondary" },
              { value: stats?.total_users ?? 0, suffix: "", label: "Aspirants", delay: 350, bar: "bg-flag" },
              { value: stats?.total_categories ?? 0, suffix: "", label: "Categories", delay: 550, bar: "bg-correct" },
            ].map((s) => (
              <div key={s.label} className="relative px-4 py-5 first:pl-0 sm:px-6">
                <span className={`absolute inset-x-4 top-0 h-0.5 sm:inset-x-6 ${s.bar}`} aria-hidden />
                <p className="font-data text-2xl font-bold tabular-nums sm:text-3xl">
                  <AnimatedCounter value={s.value} suffix={s.suffix} delay={s.delay} />
                </p>
                <p className="mt-1 text-[11px] uppercase tracking-wide text-slate sm:text-xs">{s.label}</p>
              </div>
            ))}
            <div className="relative px-4 py-5 sm:px-6">
              <span className="absolute inset-x-4 top-0 h-0.5 bg-wrong sm:inset-x-6" aria-hidden />
              <p className="font-data text-2xl font-bold tabular-nums sm:text-3xl">24/7</p>
              <p className="mt-1 text-[11px] uppercase tracking-wide text-slate sm:text-xs">Access</p>
            </div>
          </div>
        </div>
      </section>

      {/* Specimen exhibits: real question formats the bank actually
          contains (table, geometry, reading passage), shown as static
          exam-paper exhibits instead of a scroll-jacked phone mockup
          cycling through generic dashboard/mistake-bank screens - this
          shows the product's real range, not a marketing simulation
          of it, and ships zero extra client JS to do it. */}
      <section className="border-y border-border bg-paper py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <p className="font-data text-[11px] font-semibold uppercase tracking-widest text-slate">Specimen</p>
            <h2 className="mt-1.5 font-headline text-3xl font-semibold">Every real exam format, not just plain MCQs</h2>
          </Reveal>
          <div className="mt-10 grid gap-5 lg:grid-cols-[0.85fr_1.15fr] lg:items-stretch">
            <Reveal>
              <article id="try-it" className="flex h-full flex-col overflow-hidden rounded-xl border border-ink/15">
                <p className="flex items-center gap-1.5 border-b border-dashed border-border bg-flag/10 px-4 py-2 font-data text-[10px] font-semibold uppercase tracking-widest text-flag-fg">
                  <span className="relative flex size-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-flag opacity-75" />
                    <span className="relative inline-flex size-1.5 rounded-full bg-flag" />
                  </span>
                  Exhibit A &middot; Try it now
                </p>
                <div className="flex-1">
                  <HomepageMiniQuiz questions={demoQuestions} />
                </div>
              </article>
            </Reveal>

            {/* The other three specimens as compact ledger rows in one
                card - matches the live demo's height naturally instead
                of forcing four very different content shapes into
                equal-height boxes. */}
            <Reveal delayMs={60}>
              <article className="flex h-full flex-col divide-y divide-dashed divide-border overflow-hidden rounded-xl border border-ink/15">
                <div className="flex-1 p-4 sm:p-5">
                  <p className="inline-block rounded bg-secondary/10 px-1.5 py-0.5 font-data text-[10px] font-semibold uppercase tracking-widest text-secondary-fg">Exhibit B &middot; Data table</p>
                  <p className="mt-1.5 text-sm font-semibold">Province-wise literacy rate (2078 census)</p>
                  <table className="mt-2.5 w-full max-w-xs border-collapse text-xs">
                    <tbody className="font-data">
                      {[["Bagmati", "82.4%"], ["Gandaki", "79.3%"], ["Koshi", "74.8%"]].map(([p, r]) => (
                        <tr key={p} className="border-b border-border/60 last:border-0">
                          <td className="py-1 pr-4 text-foreground">{p}</td>
                          <td className="py-1 text-muted-foreground">{r}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex-1 p-4 sm:p-5">
                  <p className="inline-block rounded bg-wrong/10 px-1.5 py-0.5 font-data text-[10px] font-semibold uppercase tracking-widest text-wrong-fg">Exhibit C &middot; Live Contests</p>
                  <div className="mt-1.5 flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold">Compete live, same question, same moment</p>
                    <span className="flex shrink-0 items-center gap-1 rounded-full border border-wrong/30 bg-wrong/10 px-2 py-0.5 font-data text-[10px] font-semibold text-wrong-fg">
                      <span className="relative flex size-1.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-wrong opacity-75" />
                        <span className="relative inline-flex size-1.5 rounded-full bg-wrong" />
                      </span>
                      LIVE
                    </span>
                  </div>
                  <div className="mt-2 space-y-1">
                    {[["1", "Sandesh J.", "480"], ["2", "Priya R.", "420"], ["3", "You", "390"]].map(([rank, name, score]) => (
                      <div key={rank} className="flex items-center gap-2 font-data text-xs">
                        <span className="w-4 text-muted-foreground">{rank}</span>
                        <span className="flex-1 truncate text-foreground">{name}</span>
                        <span className="font-semibold text-ink">{score}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex-1 p-4 sm:p-5">
                  <p className="inline-block rounded bg-correct/10 px-1.5 py-0.5 font-data text-[10px] font-semibold uppercase tracking-widest text-correct-fg">Exhibit D &middot; Typing + comprehension</p>
                  <p className="mt-1.5 font-data text-xs leading-relaxed">
                    <span className="text-muted-foreground">Ordinary men and women are, for the most</span>{" "}
                    <span className="rounded bg-flag/40 px-0.5 font-semibold text-flag-fg">part, aware</span>
                    <span className="text-muted-foreground"> that there are many matters...</span>
                  </p>
                  <div className="mt-2 flex items-center gap-4 font-data text-xs text-muted-foreground">
                    <span>32 net wpm</span>
                    <span>96% accuracy</span>
                    <span className="font-semibold text-ink">2.00/2.5</span>
                  </div>
                </div>
              </article>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Features: a numbered ledger of rows, not a grid of identical
          icon-in-a-box cards - the question bank keeps real visual
          weight (its own stat), the rest read like line items in a
          register rather than marketing tiles. */}
      <section id="features" className="border-y border-border bg-surface py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <h2 className="font-headline text-3xl font-semibold">Built for the exam hall, not trivia night</h2>
          </Reveal>
          <div className="mt-10 divide-y divide-border border-y border-border">
            {features.map(({ icon: Icon, title, desc }, i) => (
              <Reveal key={title} delayMs={i * 80}>
                <div className="group flex items-start gap-5 py-6 sm:gap-8 sm:py-7">
                  <span className="shrink-0 font-data text-sm text-slate sm:text-base">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className={`flex size-9 shrink-0 items-center justify-center rounded-full sm:size-10 ${ROW_ACCENTS[i % ROW_ACCENTS.length]}`}>
                    <Icon className="size-4.5 sm:size-5" strokeWidth={1.8} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-headline text-lg font-semibold sm:text-xl">{title}</h3>
                    <p className="mt-1.5 max-w-xl text-sm text-slate sm:text-base">{desc}</p>
                  </div>
                  {i === 0 && (
                    <div className="hidden shrink-0 self-center border-l border-border pl-5 text-right sm:block">
                      <p className="font-stat text-3xl font-bold text-secondary-fg">
                        <AnimatedCounter value={stats?.total_questions ?? 0} suffix="+" delay={100} />
                      </p>
                      <p className="mt-0.5 text-[10px] uppercase tracking-wide text-slate">in the bank</p>
                    </div>
                  )}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="categories" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <Reveal>
          <h2 className="font-headline text-3xl font-semibold">Choose your exam</h2>
          <p className="mt-2 max-w-md text-sm text-slate">
            Every category is reviewed by our team before it reaches you.
          </p>
        </Reveal>
        <div className="mt-10 divide-y divide-border border-y border-border">
          {categories?.map((cat, i) => {
            const Icon = iconForCategory(cat);
            return (
              <Reveal key={cat.id} delayMs={i * 60}>
                <Link href={`/${cat.slug}`} className="group flex items-center gap-4 py-5 sm:gap-6 sm:py-6">
                  <span className="font-data text-sm text-slate sm:text-base">{String(i + 1).padStart(2, "0")}</span>
                  <span className={`flex size-9 shrink-0 items-center justify-center rounded-full sm:size-10 ${ROW_ACCENTS[i % ROW_ACCENTS.length]}`}>
                    <Icon className="size-4.5 sm:size-5" strokeWidth={1.8} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-headline text-lg font-semibold sm:text-xl">{cat.name_en}</h3>
                    {cat.name_ne && cat.name_ne !== cat.name_en && (
                      <p className="lang-ne text-sm text-slate">{cat.name_ne}</p>
                    )}
                    {cat.description_en && <p className="mt-1 text-sm text-slate">{cat.description_en}</p>}
                  </div>
                  <ArrowUpRight className="size-4 shrink-0 text-slate transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>
              </Reveal>
            );
          })}
          {(!categories || categories.length === 0) && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Exam categories are being added. Check back soon.
            </p>
          )}
          {categories && categories.length > 0 && (
            <Reveal delayMs={categories.length * 60}>
              <div className="flex items-center gap-4 py-5 text-slate sm:gap-6 sm:py-6">
                <span className="font-data text-sm sm:text-base">{String(categories.length + 1).padStart(2, "0")}</span>
                <div className="min-w-0 flex-1 border-l-2 border-dashed border-border pl-4">
                  <p className="font-headline text-lg font-semibold text-ink">More exam categories</p>
                  <p className="mt-1 text-sm">Nayab Subba, Ra.pa. Anamik, Shikshak Sewa, and more: launching soon.</p>
                </div>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* Final CTA: an admit-card ticket, torn in two along a dashed
          perforation - the headline/CTA is the main card, the Play
          Store button sits in a narrow stub, the way a real exam
          admit card separates the entry half from the office copy.
          Replaces the dark dotted-grid gradient band. */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <div className="grid overflow-hidden rounded-xl border border-ink/15 bg-ink text-paper sm:grid-cols-[1fr_auto]">
              <div className="p-7 sm:p-10">
                <p className="font-data text-[11px] font-semibold uppercase tracking-[0.18em] text-flag">Admit one</p>
                <h2 className="mt-2 font-headline text-2xl font-semibold sm:text-3xl">
                  Ready to start your preparation?
                </h2>
                <p className="mt-2 text-paper/80">Join the early aspirants preparing for excellence.</p>
                <Button asChild size="lg" className="mt-6 bg-paper text-ink hover:bg-paper/90">
                  <Link href="/signup">Create your free account</Link>
                </Button>
              </div>
              <div className="relative flex items-center justify-center border-t border-dashed border-paper/25 p-7 sm:border-l sm:border-t-0 sm:p-8">
                <div className="absolute -left-3 top-1/2 hidden size-6 -translate-y-1/2 rounded-full border-2 border-dashed border-paper/25 bg-background sm:block" aria-hidden />
                <div className="absolute -top-3 left-1/2 size-6 -translate-x-1/2 rounded-full border-2 border-dashed border-paper/25 bg-background sm:hidden" aria-hidden />
                <PlayStoreButton />
              </div>
            </div>
          </Reveal>
        </div>
      </section>
      </main>
      <footer className="border-t border-border py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-3">
            <div>
              <div className="flex items-center gap-2">
                <BrandMark size="sm" />
                <span className="font-headline text-base font-semibold">लोकसेवा Plus</span>
              </div>
              <p className="mt-3 max-w-xs text-sm text-slate">
                Bilingual Loksewa exam preparation, built for real exam pressure.
              </p>
              <PlayStoreButton className="mt-4" />
            </div>
            {/* Explore + Legal sit side by side even on mobile (sm:contents
                drops this wrapper from the layout at sm+, so each becomes
                its own direct column in the 3-col grid above, unchanged
                from before), two full-height stacked lists made the
                footer scroll on much longer than it needed to. */}
            <div className="grid grid-cols-2 gap-4 sm:contents">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Explore</p>
                <ul className="mt-3 space-y-2 text-sm">
                  <li><Link href="/categories" className="text-slate hover:text-ink">Exam categories</Link></li>
                  <li><Link href="/syllabus" className="text-slate hover:text-ink">Loksewa syllabus</Link></li>
                  <li><Link href="/signup" className="text-slate hover:text-ink">Create account</Link></li>
                  <li><Link href="/signin" className="text-slate hover:text-ink">Sign in</Link></li>
                </ul>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Legal</p>
                <ul className="mt-3 space-y-2 text-sm">
                  <li><Link href="/terms" className="text-slate hover:text-ink">Terms of Service</Link></li>
                  <li><Link href="/privacy" className="text-slate hover:text-ink">Privacy Policy</Link></li>
                  <li><Link href="/about" className="text-slate hover:text-ink">About us</Link></li>
                  <li><Link href="/contact" className="text-slate hover:text-ink">Contact</Link></li>
                </ul>
              </div>
            </div>
          </div>
          <div className="mt-10 border-t border-border pt-6 text-center text-sm text-slate">
            © 2082 लोकसेवा Plus. सर्वाधिकार सुरक्षित।
          </div>
        </div>
      </footer>
    </div>
  );
}
