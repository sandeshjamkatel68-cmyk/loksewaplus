import Link from "next/link";

export const metadata = {
  title: "Terms of Service",
  description: "The terms that govern using Loksewa Plus — accounts, content, acceptable use, and liability.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-border px-4 py-4 sm:px-6">
        <Link href="/" className="flex w-fit items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-lg bg-ink font-headline text-sm font-bold text-paper">
            L+
          </span>
          <span className="font-headline text-lg font-semibold">लोकसेवा Plus</span>
        </Link>
      </header>

      <main className="mx-auto max-w-2xl space-y-6 px-4 py-10 text-sm leading-relaxed text-slate sm:px-6">
        <div>
          <h1 className="font-headline text-2xl font-semibold text-ink sm:text-3xl">Terms of Service</h1>
          <p className="mt-1 text-xs text-muted-foreground">Last updated: August 21, 2026</p>
        </div>

        <p>
          Loksewa Plus is an independently operated exam-preparation service, developed and run by
          Sandesh (&quot;we&quot;, &quot;us&quot;). By creating an account or using the website or Android app, you
          agree to these terms.
        </p>

        <section>
          <h2 className="font-headline text-lg font-semibold text-ink">1. What Loksewa Plus is</h2>
          <p className="mt-1.5">
            A bilingual (Nepali/English) practice platform for Loksewa and related civil-service exams:
            a reviewed question bank, timed practice sets, a mistake-tracking system, live quiz rooms,
            study groups, and leaderboards. Content is prepared and reviewed by our staff/reviewer team,
            but we don&apos;t guarantee it matches any specific real exam paper, and it should not be treated
            as official guidance from any government body.
          </p>
        </section>

        <section>
          <h2 className="font-headline text-lg font-semibold text-ink">2. Your account</h2>
          <ul className="mt-1.5 list-disc space-y-1 pl-5">
            <li>You must provide accurate information when signing up and keep your login credentials secure.</li>
            <li>You&apos;re responsible for activity that happens under your account.</li>
            <li>One account per person. Accounts are for individual use, not for sharing access with others.</li>
            <li>
              You can delete your account at any time from Settings — this permanently removes your
              profile, attempt history, and XP.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="font-headline text-lg font-semibold text-ink">3. Acceptable use</h2>
          <p className="mt-1.5">You agree not to:</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5">
            <li>Copy, scrape, redistribute, or resell the question bank or other content without permission.</li>
            <li>Attempt to bypass exam timing, scoring, or anti-cheat mechanisms.</li>
            <li>Post harassing, abusive, or illegal content in group chats, messages, or shared notes.</li>
            <li>Use automated tools (bots, scripts) to interact with the service.</li>
            <li>Attempt to access another user&apos;s account or data without authorization.</li>
          </ul>
          <p className="mt-1.5">
            We may suspend or terminate accounts that violate these terms, at our discretion.
          </p>
        </section>

        <section>
          <h2 className="font-headline text-lg font-semibold text-ink">4. Content</h2>
          <p className="mt-1.5">
            Questions, explanations, and other material we publish belong to Loksewa Plus or our licensed
            sources. Anything you post yourself (group messages, notes, bookmarked notes) remains yours,
            but you grant us the right to store and display it back to you and other members of a group
            you&apos;ve joined, for as long as your account and that content exist.
          </p>
        </section>

        <section>
          <h2 className="font-headline text-lg font-semibold text-ink">5. No warranty, limited liability</h2>
          <p className="mt-1.5">
            The service is provided &quot;as is.&quot; We work to keep questions accurate and the platform
            available, but we don&apos;t guarantee it will be error-free or uninterrupted, and we&apos;re not
            liable for exam outcomes, missed opportunities, or damages arising from your use of the
            service, to the fullest extent permitted by law.
          </p>
        </section>

        <section>
          <h2 className="font-headline text-lg font-semibold text-ink">6. Changes</h2>
          <p className="mt-1.5">
            We may update these terms as the service evolves. Continuing to use Loksewa Plus after a
            change means you accept the updated terms.
          </p>
        </section>

        <section>
          <h2 className="font-headline text-lg font-semibold text-ink">7. Contact</h2>
          <p className="mt-1.5">
            Questions about these terms:{" "}
            <a href="mailto:sandeshjamkatel68@gmail.com" className="text-secondary-fg underline">
              sandeshjamkatel68@gmail.com
            </a>
          </p>
        </section>

        <p className="pt-4 text-xs text-muted-foreground">
          See also our <Link href="/privacy" className="text-secondary-fg underline">Privacy Policy</Link>.
        </p>
      </main>
    </div>
  );
}
