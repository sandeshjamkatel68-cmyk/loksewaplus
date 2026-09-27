import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { PublicShell } from "@/components/public/public-shell";

export const metadata: Metadata = {
  title: "About Loksewa Plus",
  description:
    "Loksewa Plus is a free bilingual preparation platform for Nepal's Lok Sewa Aayog exams: reviewed practice questions, official syllabus, typing test and a community Q&A.",
  alternates: { canonical: "/about" },
};

const POINTS = [
  {
    title: "Reviewed question bank",
    body: "Practice sets are organised the way the Commission structures its exams, by category, subject and topic, and every question is available in both Nepali and English.",
  },
  {
    title: "Official syllabus, readable anywhere",
    body: "Kharidar, Nayab Subba and Section Officer syllabi in one place, linked to practice for each paper, so you always know what to study next.",
  },
  {
    title: "Typing test with real marking",
    body: "Nepali and English typing practice scored with the Kharidar marks slab, so you know what your speed is worth on exam day.",
  },
  {
    title: "Ask and answer",
    body: "Stuck on a question or the syllabus? Ask inside the app. Other aspirants and our team answer, so everyone learns from it.",
  },
];

export default function AboutPage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="font-headline text-3xl font-semibold sm:text-4xl">About Loksewa Plus</h1>
        <p className="mt-4 text-lg text-slate">
          Loksewa Plus exists to give every Nepali aspirant, in any district, the same quality of preparation for the
          Lok Sewa Aayog exams, free, in the language they think in.
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {POINTS.map((p) => (
            <Card key={p.title} className="p-5">
              <h2 className="font-headline text-lg font-semibold">{p.title}</h2>
              <p className="mt-2 text-sm text-slate">{p.body}</p>
            </Card>
          ))}
        </div>

        <h2 className="mt-12 font-headline text-2xl font-semibold">How our content is made</h2>
        <p className="mt-3 text-slate">
          Questions are prepared from official syllabi, past exam patterns and standard reference sources, then reviewed
          before they are published. If you spot a wrong answer or a typo, use the report button on any question, we
          check every report.
        </p>

        <h2 className="mt-10 font-headline text-2xl font-semibold">Independent, not official</h2>
        <p className="mt-3 text-slate">
          Loksewa Plus is an independent platform and is not affiliated with, or endorsed by, the Lok Sewa Aayog (Public
          Service Commission, Nepal). Always confirm the exam notice for your advertisement on the Commission&apos;s
          website.
        </p>

        <h2 className="mt-10 font-headline text-2xl font-semibold">Get in touch</h2>
        <p className="mt-3 text-slate">
          Questions about the site, a specific exam question, or a suggestion for a new category?{" "}
          <Link href="/contact" className="text-secondary-fg underline">
            Contact us
          </Link>{" "}
          or message us on WhatsApp at 981-4509194.
        </p>
      </main>
    </PublicShell>
  );
}
