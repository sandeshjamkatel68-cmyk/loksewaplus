import Link from "next/link";
import { ArrowRight, BookOpenCheck, Radio, Trophy, Users2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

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
    icon: Radio,
    title: "Live quiz rooms",
    desc: "Admin-hosted live rooms with real-time leaderboards, so you study with pressure, not alone.",
  },
  {
    icon: Users2,
    title: "Study groups",
    desc: "Share notes, discuss questions, and keep each other accountable.",
  },
];

const structuredData = {
  "@context": "https://schema.org",
  "@type": "EducationalOrganization",
  name: "Loksewa Plus",
  url: "https://www.loksewaplus.com",
  description:
    "Bilingual Loksewa exam preparation platform with a reviewed question bank, adaptive mistake-based practice, live quiz rooms, and study groups.",
  sameAs: [],
};

export const revalidate = 3600;

export default async function LandingPage() {
  const supabase = await createClient();
  const [{ data: stats }, { data: categories }] = await Promise.all([
    supabase.rpc("get_public_stats").maybeSingle(),
    supabase
      .from("categories")
      .select("id, name_en, name_ne, slug, description_en")
      .eq("is_active", true)
      .order("sort_order"),
  ]);

  return (
    <div className="min-h-screen bg-paper text-ink" data-theme="light">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <header className="sticky top-0 z-30 border-b border-border bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-lg bg-ink font-headline text-sm font-bold text-paper">
              L+
            </span>
            <span className="font-headline text-lg font-semibold">लोकसेवा Plus</span>
          </div>
          <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
            <Link href="#features" className="text-slate hover:text-ink">Features</Link>
            <Link href="#categories" className="text-slate hover:text-ink">Exams</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/signin">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/signup">Get started</Link>
            </Button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
          <div>
            <span className="inline-block rounded-full border border-flag/40 bg-flag/10 px-3 py-1 text-xs font-semibold text-flag">
              Bureaucratic Excellence
            </span>
            <h1 className="mt-4 font-headline text-4xl font-semibold leading-tight sm:text-5xl">
              Prepare for Loksewa with confidence, in नेपाली and English.
            </h1>
            <p className="mt-4 text-lg text-slate">
              A trustworthy, reviewed question bank, practice that adapts to your mistakes, and live
              quiz rooms: everything the guide books and Facebook groups never gave you.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/signup">
                  Start preparing free <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button asChild variant="outlined" size="lg">
                <Link href="/exams">Browse exam categories</Link>
              </Button>
            </div>
            <div className="font-stat mt-8 flex gap-8 text-sm text-slate">
              <div><span className="text-xl font-bold text-ink">{stats?.total_questions ?? 0}+</span><br />Questions</div>
              <div><span className="text-xl font-bold text-ink">{stats?.total_users ?? 0}</span><br />Aspirants</div>
              <div><span className="text-xl font-bold text-ink">{stats?.total_categories ?? 0}</span><br />Exam categories</div>
            </div>
          </div>
          <Card className="border-2 border-ink/10 bg-ink p-8 text-paper">
            <p className="font-data text-xs uppercase tracking-widest text-paper/60">Daily Challenge · Live</p>
            <p className="mt-3 text-lg font-semibold">
              नेपालको संविधान (२०७२) मा कति भाग, धारा र अनुसूची रहेका छन्?
            </p>
            <div className="mt-5 space-y-2.5">
              {["३५ भाग, ३०८ धारा, ९ अनुसूची", "३४ भाग, ३०५ धारा, ८ अनुसूची", "३५ भाग, ३०५ धारा, ९ अनुसूची", "३६ भाग, ३०८ धारा, ९ अनुसूची"].map(
                (opt, i) => (
                  <div key={i} className="flex items-center gap-3 rounded-lg border border-white/15 px-3.5 py-2.5 text-sm">
                    <span className="flex size-6 items-center justify-center rounded-full border border-white/30 font-data text-xs">
                      {String.fromCharCode(65 + i)}
                    </span>
                    {opt}
                  </div>
                ),
              )}
            </div>
          </Card>
        </div>
      </section>

      <section id="features" className="border-y border-border bg-surface py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-center font-headline text-3xl font-semibold">Built for the exam hall, not trivia night</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, title, desc }) => (
              <Card key={title} className="p-5">
                <span className="flex size-10 items-center justify-center rounded-lg bg-secondary/10 text-secondary">
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-3 font-headline text-base font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-slate">{desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section id="categories" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <h2 className="text-center font-headline text-3xl font-semibold">Choose your exam</h2>
        <div className="mx-auto mt-10 grid max-w-3xl gap-4 sm:grid-cols-2">
          {categories?.map((cat) => (
            <Link key={cat.id} href={`/exams/${cat.slug}`}>
              <Card className="h-full p-5 transition-colors hover:border-ink/30">
                <h3 className="font-headline text-lg font-semibold">{cat.name_en}</h3>
                {cat.name_ne && cat.name_ne !== cat.name_en && <p className="text-sm text-slate">{cat.name_ne}</p>}
                {cat.description_en && <p className="mt-2 text-sm text-slate">{cat.description_en}</p>}
              </Card>
            </Link>
          ))}
          {(!categories || categories.length === 0) && (
            <p className="col-span-full text-center text-sm text-muted-foreground">
              Exam categories are being added — check back soon.
            </p>
          )}
          {categories && categories.length > 0 && (
            <Card className="flex h-full flex-col items-start justify-center border-dashed p-5 text-slate">
              <p className="font-headline text-lg font-semibold text-ink">More exam categories</p>
              <p className="mt-1 text-sm">Nayab Subba, Ra.pa. Anamik, Shikshak Sewa, and more — launching soon.</p>
            </Card>
          )}
        </div>
      </section>

      <section className="bg-ink py-16 text-paper sm:py-20">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h2 className="font-headline text-3xl font-semibold">Ready to start your preparation?</h2>
          <p className="mt-3 text-paper/70">Join the early aspirants preparing for excellence.</p>
          <Button asChild variant="inverted" size="lg" className="mt-6">
            <Link href="/signup">Create your free account</Link>
          </Button>
        </div>
      </section>

      <footer className="border-t border-border py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex size-8 items-center justify-center rounded-lg bg-ink font-headline text-xs font-bold text-paper">L+</span>
                <span className="font-headline text-base font-semibold">लोकसेवा Plus</span>
              </div>
              <p className="mt-3 max-w-xs text-sm text-slate">
                Bilingual Loksewa exam preparation, built for real exam pressure.
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Explore</p>
              <ul className="mt-3 space-y-2 text-sm">
                <li><Link href="/exams" className="text-slate hover:text-ink">Exam categories</Link></li>
                <li><Link href="/signup" className="text-slate hover:text-ink">Create account</Link></li>
                <li><Link href="/signin" className="text-slate hover:text-ink">Sign in</Link></li>
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Legal</p>
              <ul className="mt-3 space-y-2 text-sm">
                <li><Link href="/terms" className="text-slate hover:text-ink">Terms of Service</Link></li>
                <li><Link href="/privacy" className="text-slate hover:text-ink">Privacy Policy</Link></li>
                <li>
                  <a href="mailto:sandeshjamkatel68@gmail.com" className="text-slate hover:text-ink">
                    Contact
                  </a>
                </li>
              </ul>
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
