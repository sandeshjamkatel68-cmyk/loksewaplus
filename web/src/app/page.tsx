import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpenCheck,
  FileLock2,
  GraduationCap,
  Landmark,
  Keyboard,
  Shield,
  Trophy,
  MessageCircleQuestion,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { createPublicClient } from "@/lib/supabase/public";
import { Reveal } from "@/components/landing/reveal";
import { AnimatedCounter } from "@/components/landing/animated-counter";
import { QuizDemoCard } from "@/components/landing/quiz-demo-card";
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
  const [{ data: stats }, { data: categories }] = await Promise.all([
    supabase.rpc("get_public_stats").maybeSingle(),
    supabase
      .from("categories")
      .select("id, name_en, name_ne, slug, description_en, icon, code")
      .eq("is_active", true)
      .order("sort_order"),
  ]);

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

      {/* Hero - an admit-card/gazette register, not a SaaS hero: a thin
          document strip above the headline, a hairline stat ledger
          instead of floating colored counters, and the demo card framed
          like a ticket stub. No blurred glow blobs, no pill badge, no
          dot-grid background - this is the one composition on the page
          that most reads as "a template", so it gets rebuilt rather
          than restyled. */}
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

        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
          <div className="grid items-start gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
            <div>
              <h1 className="font-headline text-[2rem] font-semibold leading-[1.15] sm:text-5xl sm:leading-[1.1] md:text-[3.25rem]">
                Prepare for Loksewa
                <br />
                in <span className="text-secondary-fg">नेपाली</span> and{" "}
                <span className="text-flag-fg">English</span>.
              </h1>
              <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-slate sm:text-lg">
                A trustworthy, reviewed question bank, the official syllabus, a typing test and practice that
                adapts to your mistakes: everything the guide books and Facebook groups never gave you.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Button asChild size="lg" className="w-full sm:w-auto">
                  <Link href="/signup">
                    Start preparing free <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <Button asChild variant="outlined" size="lg" className="w-full sm:w-auto">
                  <Link href="/categories">Browse exam categories</Link>
                </Button>
              </div>
              <div className="mt-4">
                <PlayStoreButton />
              </div>

              {/* Stat ledger: a hairline table row, not three floating
                  colorful counters - reads like a document's own
                  tally line rather than a marketing stat strip. */}
              <div className="mt-9 grid grid-cols-3 divide-x divide-border border-y border-border">
                {[
                  { value: stats?.total_questions ?? 0, suffix: "+", label: "Questions", delay: 150 },
                  { value: stats?.total_users ?? 0, suffix: "", label: "Aspirants", delay: 350 },
                  { value: stats?.total_categories ?? 0, suffix: "", label: "Categories", delay: 550 },
                ].map((s) => (
                  <div key={s.label} className="px-3 py-3 first:pl-0 sm:px-5">
                    <p className="font-data text-xl font-semibold tabular-nums sm:text-2xl">
                      <AnimatedCounter value={s.value} suffix={s.suffix} delay={s.delay} />
                    </p>
                    <p className="mt-0.5 text-[11px] uppercase tracking-wide text-slate sm:text-xs">{s.label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Ticket-stub frame around the live demo: a serial header,
                a dashed perforation, small corner notches cut from the
                background color - an admit-card metaphor instead of a
                generic "app screenshot in a rounded box". */}
            <div className="relative mx-auto w-full max-w-sm lg:mx-0">
              <div className="rounded-t-xl border border-b-0 border-ink/15 bg-card px-4 py-2 font-data text-[10px] uppercase tracking-widest text-slate">
                Demo &middot; Daily Challenge
              </div>
              <div className="relative">
                <div className="absolute -left-2.5 top-0 size-5 -translate-y-1/2 rounded-full bg-paper" aria-hidden />
                <div className="absolute -right-2.5 top-0 size-5 -translate-y-1/2 rounded-full bg-paper" aria-hidden />
                <div className="border-x border-dashed border-ink/15" />
                <QuizDemoCard />
              </div>
              <div className="relative">
                <div className="absolute -left-2.5 bottom-full size-5 translate-y-1/2 rounded-full bg-paper" aria-hidden />
                <div className="absolute -right-2.5 bottom-full size-5 translate-y-1/2 rounded-full bg-paper" aria-hidden />
              </div>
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
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            <Reveal>
              <article className="h-full overflow-hidden rounded-xl border border-ink/15">
                <p className="border-b border-dashed border-border bg-surface px-4 py-2 font-data text-[10px] uppercase tracking-widest text-slate">
                  Exhibit A &middot; Data table
                </p>
                <div className="p-4">
                  <p className="text-sm font-semibold">Province-wise literacy rate (2078 census)</p>
                  <table className="mt-3 w-full border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-border text-left text-muted-foreground">
                        <th className="py-1.5 font-medium">Province</th>
                        <th className="py-1.5 font-medium">Rate</th>
                      </tr>
                    </thead>
                    <tbody className="font-data">
                      {[["Bagmati", "82.4%"], ["Gandaki", "79.3%"], ["Koshi", "74.8%"]].map(([p, r]) => (
                        <tr key={p} className="border-b border-border/60">
                          <td className="py-1.5">{p}</td>
                          <td className="py-1.5">{r}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="mt-3 text-xs text-muted-foreground">Which province has the highest literacy rate?</p>
                </div>
              </article>
            </Reveal>
            <Reveal delayMs={80}>
              <article className="h-full overflow-hidden rounded-xl border border-ink/15">
                <p className="border-b border-dashed border-border bg-surface px-4 py-2 font-data text-[10px] uppercase tracking-widest text-slate">
                  Exhibit B &middot; Geometry
                </p>
                <div className="flex flex-col items-center p-4">
                  <p className="self-start text-sm font-semibold">Find the area of the shaded circle</p>
                  <svg viewBox="0 0 120 80" className="mt-3 h-20">
                    <circle cx="60" cy="40" r="32" fill="none" stroke="var(--ink)" strokeWidth="2" />
                    <line x1="60" y1="40" x2="92" y2="40" stroke="var(--secondary)" strokeWidth="2" />
                    <text x="72" y="36" fontSize="9" fill="var(--ink)">r = 7cm</text>
                  </svg>
                  <p className="mt-2 w-full text-xs text-muted-foreground">
                    (Use &pi; = 22/7)
                  </p>
                </div>
              </article>
            </Reveal>
            <Reveal delayMs={160}>
              <article className="h-full overflow-hidden rounded-xl border border-ink/15">
                <p className="border-b border-dashed border-border bg-surface px-4 py-2 font-data text-[10px] uppercase tracking-widest text-slate">
                  Exhibit C &middot; Typing + comprehension
                </p>
                <div className="p-4">
                  <p className="text-sm font-semibold">Type the passage, then answer its real MCQs</p>
                  <p className="mt-2 font-data text-xs leading-relaxed">
                    <span className="text-correct-fg">Ordinary men and women are, for the most</span>{" "}
                    <span className="bg-flag/40">part, aware</span>
                    <span className="text-muted-foreground"> that there are many matters...</span>
                  </p>
                  <div className="mt-3 flex items-center justify-between font-data text-xs text-muted-foreground">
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
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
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
                  <Icon className="mt-0.5 size-5 shrink-0 text-secondary-fg sm:size-6" strokeWidth={1.6} />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-headline text-lg font-semibold sm:text-xl">{title}</h3>
                    <p className="mt-1.5 max-w-xl text-sm text-slate sm:text-base">{desc}</p>
                  </div>
                  {i === 0 && (
                    <p className="font-stat hidden shrink-0 self-center text-3xl font-bold text-ink sm:block">
                      <AnimatedCounter value={stats?.total_questions ?? 0} suffix="+" delay={100} />
                    </p>
                  )}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="categories" className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20">
        <Reveal>
          <h2 className="font-headline text-3xl font-semibold">Choose your exam</h2>
          <p className="mt-2 max-w-md text-sm text-slate">
            Every category is reviewed by our team before it reaches you.
          </p>
        </Reveal>
        <div className="mt-10 divide-y divide-border border-y border-border">
          {categories?.map((cat, i) => {
            const Icon = CATEGORY_ICONS[cat.icon ?? ""] ?? Shield;
            return (
              <Reveal key={cat.id} delayMs={i * 60}>
                <Link href={`/${cat.slug}`} className="group flex items-center gap-4 py-5 sm:gap-6 sm:py-6">
                  <span className="font-data text-sm text-slate sm:text-base">{String(i + 1).padStart(2, "0")}</span>
                  <Icon className="size-5 shrink-0 text-secondary-fg sm:size-6" strokeWidth={1.6} />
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
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <Reveal>
            <div className="grid overflow-hidden rounded-xl border border-ink/15 bg-ink text-paper sm:grid-cols-[1fr_auto]">
              <div className="p-7 sm:p-10">
                <p className="font-data text-[11px] uppercase tracking-[0.18em] text-paper/50">Admit one</p>
                <h2 className="mt-2 font-headline text-2xl font-semibold sm:text-3xl">
                  Ready to start your preparation?
                </h2>
                <p className="mt-2 text-paper/70">Join the early aspirants preparing for excellence.</p>
                <Button asChild size="lg" className="mt-6 bg-paper text-ink hover:bg-paper/90">
                  <Link href="/signup">Create your free account</Link>
                </Button>
              </div>
              <div className="relative flex items-center justify-center border-t border-dashed border-paper/20 p-7 sm:border-l sm:border-t-0 sm:p-8">
                <div className="absolute -left-2.5 top-1/2 hidden size-5 -translate-y-1/2 rounded-full bg-background sm:block" aria-hidden />
                <div className="absolute -top-2.5 left-1/2 size-5 -translate-x-1/2 rounded-full bg-background sm:hidden" aria-hidden />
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
