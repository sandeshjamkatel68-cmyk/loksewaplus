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
import { PhoneShowcase } from "@/components/landing/phone-showcase";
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

      {/* Hero - background glow/wave are pure CSS+SVG (no image), h1
          text/markup unchanged from before so the LCP fix
          (font-display: swap) keeps applying to the exact same element. */}
      <section className="relative overflow-hidden bg-paper">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -top-16 -left-16 size-72 animate-drift rounded-full bg-secondary/25 blur-3xl sm:-top-24 sm:-left-24 sm:size-[28rem]" />
          <div className="absolute top-1/4 -right-16 size-64 animate-drift-slow rounded-full bg-flag/25 blur-3xl sm:-right-32 sm:size-[26rem]" />
          <div className="absolute bottom-0 left-1/3 size-56 animate-drift rounded-full bg-secondary/15 blur-3xl sm:size-96" />
          <div
            className="absolute inset-0 opacity-[0.05]"
            style={{
              backgroundImage:
                "linear-gradient(var(--ink) 1px, transparent 1px), linear-gradient(90deg, var(--ink) 1px, transparent 1px)",
              backgroundSize: "32px 32px",
            }}
          />
        </div>

        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-24">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-flag/40 bg-flag/15 px-3 py-1.5 text-[11px] font-semibold leading-snug text-flag-fg shadow-sm sm:text-xs">
                <Landmark className="size-3 shrink-0" />
                Built from the official Lok Sewa Aayog syllabus
              </span>
              <h1 className="mt-5 font-headline text-[1.75rem] font-semibold leading-[1.2] sm:mt-4 sm:text-4xl sm:leading-tight md:text-5xl">
                Prepare for Loksewa with confidence, in <span className="text-secondary-fg">नेपाली</span> and{" "}
                <span className="text-flag-fg">English</span>.
              </h1>
              <p className="mt-4 text-[15px] leading-relaxed text-slate sm:mt-4 sm:text-lg">
                A trustworthy, reviewed question bank, the official syllabus, a typing test and practice that
                adapts to your mistakes: everything the guide books and Facebook groups never gave you.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:mt-7 sm:flex-row sm:flex-wrap">
                <Button asChild size="lg" className="w-full sm:w-auto">
                  <Link href="/signup">
                    Start preparing free <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <Button asChild variant="outlined" size="lg" className="w-full sm:w-auto">
                  <Link href="/categories">Browse exam categories</Link>
                </Button>
              </div>
              <div className="mt-4 flex justify-center sm:justify-start">
                <PlayStoreButton />
              </div>
              <div className="font-stat mt-8 flex justify-between gap-4 text-xs text-slate sm:mt-8 sm:justify-start sm:gap-8 sm:text-sm">
                <div>
                  <span className="text-xl font-bold text-ink sm:text-2xl">
                    <AnimatedCounter value={stats?.total_questions ?? 0} suffix="+" delay={150} />
                  </span>
                  <br />Questions
                </div>
                <div>
                  <span className="text-xl font-bold text-ink sm:text-2xl">
                    <AnimatedCounter value={stats?.total_users ?? 0} delay={350} />
                  </span>
                  <br />Aspirants
                </div>
                <div>
                  <span className="text-xl font-bold text-ink sm:text-2xl">
                    <AnimatedCounter value={stats?.total_categories ?? 0} delay={550} />
                  </span>
                  <br />Exam categories
                </div>
              </div>
            </div>
            <QuizDemoCard />
          </div>
        </div>

        <svg
          className="relative block h-10 w-full sm:h-16"
          viewBox="0 0 1440 80"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0,32 C360,80 1080,0 1440,40 L1440,80 L0,80 Z" style={{ fill: "var(--surface)" }} />
        </svg>
      </section>

      <PhoneShowcase />

      <section id="features" className="border-y border-border bg-surface py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <h2 className="text-center font-headline text-3xl font-semibold">Built for the exam hall, not trivia night</h2>
          </Reveal>
          <div className="mt-10 grid gap-5 lg:grid-cols-5">
            {/* The question bank is the actual foundation everything else
                is built on, give it real visual weight and a real number
                instead of making it one of four identical cards — a flat
                grid of equal icon+title+description tiles is exactly the
                "generated from a feature list" look this replaces. */}
            <Reveal className="lg:col-span-2">
              <Card className="group relative flex h-full flex-col overflow-hidden bg-ink p-6 text-paper transition-all hover:-translate-y-1 hover:shadow-lg sm:p-7">
                <span className="flex size-12 items-center justify-center rounded-xl bg-paper/10 text-paper">
                  <BookOpenCheck className="size-6" />
                </span>
                <p className="font-stat mt-5 text-4xl font-bold sm:text-5xl">
                  <AnimatedCounter value={stats?.total_questions ?? 0} suffix="+" delay={100} />
                </p>
                <h3 className="mt-1.5 font-headline text-lg font-semibold">Reviewed question bank</h3>
                <p className="mt-2 max-w-xs text-sm text-paper/70">
                  {features[0].desc}
                </p>
              </Card>
            </Reveal>
            <div className="grid gap-5 sm:grid-cols-3 lg:col-span-3">
              {features.slice(1).map(({ icon: Icon, title, desc }, i) => (
                <Reveal key={title} delayMs={i * 90}>
                  <Card className="group relative h-full overflow-hidden p-5 transition-all hover:-translate-y-1 hover:shadow-lg">
                    <span className="relative flex size-11 items-center justify-center rounded-lg bg-secondary/10 text-secondary-fg transition-colors group-hover:bg-secondary group-hover:text-white">
                      <Icon className="size-5" />
                    </span>
                    <h3 className="relative mt-3 font-headline text-base font-semibold">{title}</h3>
                    <p className="relative mt-1 text-sm text-slate">{desc}</p>
                  </Card>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="categories" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <Reveal>
          <h2 className="text-center font-headline text-3xl font-semibold">Choose your exam</h2>
          <p className="mx-auto mt-2 max-w-md text-center text-sm text-slate">
            Every category is reviewed by our team before it reaches you.
          </p>
        </Reveal>
        <div className="mx-auto mt-10 grid max-w-4xl gap-4 sm:grid-cols-2">
          {categories?.map((cat, i) => {
            const Icon = CATEGORY_ICONS[cat.icon ?? ""] ?? Shield;
            return (
              <Reveal key={cat.id} delayMs={i * 70}>
                <Link href={`/${cat.slug}`} className="block h-full">
                  <Card className="group relative flex h-full items-start gap-4 overflow-hidden border-l-4 border-l-secondary/30 p-5 transition-all hover:-translate-y-0.5 hover:border-l-secondary hover:shadow-lg">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-secondary/10 text-secondary-fg">
                      <Icon className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-headline text-lg font-semibold">{cat.name_en}</h3>
                      {cat.name_ne && cat.name_ne !== cat.name_en && (
                        <p className="lang-ne text-sm text-slate">{cat.name_ne}</p>
                      )}
                      {cat.description_en && <p className="mt-2 text-sm text-slate">{cat.description_en}</p>}
                    </div>
                    <ArrowUpRight className="size-4 shrink-0 text-slate opacity-0 transition-opacity group-hover:opacity-100" />
                  </Card>
                </Link>
              </Reveal>
            );
          })}
          {(!categories || categories.length === 0) && (
            <p className="col-span-full text-center text-sm text-muted-foreground">
              Exam categories are being added. Check back soon.
            </p>
          )}
          {categories && categories.length > 0 && (
            <Reveal delayMs={categories.length * 70}>
              <Card className="flex h-full flex-col items-start justify-center border-dashed p-5 text-slate">
                <p className="font-headline text-lg font-semibold text-ink">More exam categories</p>
                <p className="mt-1 text-sm">Nayab Subba, Ra.pa. Anamik, Shikshak Sewa, and more: launching soon.</p>
              </Card>
            </Reveal>
          )}
        </div>
      </section>

      <section className="relative overflow-hidden bg-ink py-16 text-paper sm:py-20">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />
        <Reveal className="relative mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h2 className="font-headline text-3xl font-semibold">Ready to start your preparation?</h2>
          <p className="mt-3 text-paper/70">Join the early aspirants preparing for excellence.</p>
          <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Button asChild variant="inverted" size="lg">
              <Link href="/signup">Create your free account</Link>
            </Button>
            <PlayStoreButton />
          </div>
        </Reveal>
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
