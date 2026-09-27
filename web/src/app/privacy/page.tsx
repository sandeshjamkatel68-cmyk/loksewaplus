import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";

export const metadata = {
  title: "Privacy Policy",
  description: "How Loksewa Plus collects, uses, and protects your data, including the providers involved (Supabase, Vercel) and what we never do with it.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-border px-4 py-4 sm:px-6">
        <Link href="/" className="flex w-fit items-center gap-2">
          <BrandMark />
          <span className="font-headline text-lg font-semibold">लोकसेवा Plus</span>
        </Link>
      </header>

      <main className="mx-auto max-w-2xl space-y-6 px-4 py-10 text-sm leading-relaxed text-slate sm:px-6">
        <div>
          <h1 className="font-headline text-2xl font-semibold text-ink sm:text-3xl">Privacy Policy</h1>
          <p className="mt-1 text-xs text-muted-foreground">Last updated: September 3, 2026</p>
        </div>

        <p>
          This explains what Loksewa Plus collects, why, and how it&apos;s handled, on both the website and
          the Android app (they use the same account and the same data).
        </p>

        <section>
          <h2 className="font-headline text-lg font-semibold text-ink">1. What we collect</h2>
          <ul className="mt-1.5 list-disc space-y-1 pl-5">
            <li><strong>Account info:</strong> name, email address, date of birth, and password (or, if you sign in with Google, the profile info Google shares with us, name, email, avatar).</li>
            <li><strong>Study activity:</strong> exam attempts, answers, scores, XP, streaks, bookmarks, and mistake history, this is the core of how the app tracks your progress.</li>
            <li><strong>Content you create:</strong> questions and answers you post in Ask &amp; Answer, and questions you flag or report.</li>
            <li><strong>Profile photo</strong>, if you choose to upload one.</li>
            <li><strong>Basic technical data:</strong> device/browser type and IP address, collected automatically for security and to keep the service running (e.g. rate-limiting abuse).</li>
          </ul>
          <p className="mt-1.5">We don&apos;t collect payment information, Loksewa Plus doesn&apos;t process payments at this time.</p>
        </section>

        <section>
          <h2 className="font-headline text-lg font-semibold text-ink">2. How we use it</h2>
          <ul className="mt-1.5 list-disc space-y-1 pl-5">
            <li>To run your account, save your progress, and show you your own history and rank.</li>
            <li>To send account-related email (password resets, verification), we don&apos;t send marketing email.</li>
            <li>To keep the leaderboard and Ask &amp; Answer working as shared features.</li>
            <li>To detect abuse (e.g. cheating patterns, spam, unusual import activity) and keep the question bank reliable.</li>
          </ul>
          <p className="mt-1.5">We do not sell your data.</p>
        </section>

        <section>
          <h2 className="font-headline text-lg font-semibold text-ink">Advertising</h2>
          <p className="mt-1.5">
            We use Google AdSense to show ads on some pages. Google may use cookies or similar technologies
            to serve ads based on your prior visits to this or other websites. You can opt out of
            personalized advertising by visiting{" "}
            <a
              href="https://adssettings.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-secondary-fg underline"
            >
              Google Ads Settings
            </a>
            , or generally at{" "}
            <a
              href="https://www.aboutads.info/choices"
              target="_blank"
              rel="noopener noreferrer"
              className="text-secondary-fg underline"
            >
              aboutads.info
            </a>
            .
          </p>
        </section>

        <section>
          <h2 className="font-headline text-lg font-semibold text-ink">3. Who we share it with</h2>
          <p className="mt-1.5">We use a small number of infrastructure providers to run the service: they process data on our behalf, under their own security commitments.</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5">
            <li><strong>Supabase</strong>: hosts our database, authentication, and file storage (profile photos).</li>
            <li><strong>Vercel</strong>: hosts the website.</li>
            <li><strong>Resend</strong>: delivers account emails (verification, password reset).</li>
            <li><strong>Google</strong> (and, if you use it, Facebook), only if you choose to sign in with them, to verify your identity.</li>
            <li><strong>Google AdSense</strong>: serves ads on some pages; see Advertising below for how it uses cookies.</li>
          </ul>
          <p className="mt-1.5">We don&apos;t share your data with anyone else, except where required by law.</p>
        </section>

        <section>
          <h2 className="font-headline text-lg font-semibold text-ink">4. Ask &amp; Answer and the leaderboard</h2>
          <p className="mt-1.5">
            Questions and answers you post in Ask &amp; Answer are visible to other signed-in users, together
            with your display name and avatar. Your display name and XP are also visible on the leaderboard.
            Don&apos;t share anything in these spaces you wouldn&apos;t want other users to see.
          </p>
        </section>

        <section>
          <h2 className="font-headline text-lg font-semibold text-ink">Cookies, analytics &amp; advertising</h2>
          <p className="mt-1.5">
            We use Google Analytics to understand how the site is used. We may also show ads served by Google
            AdSense. Third-party vendors, including Google, use cookies to serve ads based on a user&apos;s prior
            visits to this and other websites. Google&apos;s use of advertising cookies enables it and its partners
            to serve ads based on your visit to this site and/or other sites on the Internet. You can opt out of
            personalised advertising at{" "}
            <a href="https://www.google.com/settings/ads" className="underline" rel="noreferrer">Google Ads Settings</a>.
          </p>
        </section>

        <section>
          <h2 className="font-headline text-lg font-semibold text-ink">5. Your controls</h2>
          <ul className="mt-1.5 list-disc space-y-1 pl-5">
            <li>Edit your profile, change your password, or set up two-factor authentication from Settings.</li>
            <li>
              Delete your account from Settings at any time. This permanently removes your profile, exam
              history, XP, and messages. This can&apos;t be undone.
            </li>
            <li>Email <a href="mailto:sandeshjamkatel68@gmail.com" className="text-secondary-fg underline">sandeshjamkatel68@gmail.com</a> for any data request we haven&apos;t built a self-service option for yet.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-headline text-lg font-semibold text-ink">6. Children&apos;s privacy</h2>
          <p className="mt-1.5">
            Loksewa Plus is built for exam candidates and isn&apos;t directed at children under 13. We don&apos;t
            knowingly collect data from children under 13; if you believe a child has created an account,
            contact us and we&apos;ll remove it.
          </p>
        </section>

        <section>
          <h2 className="font-headline text-lg font-semibold text-ink">7. Data retention</h2>
          <p className="mt-1.5">
            We keep your account data for as long as your account is active. If you delete your account,
            your personal data is removed immediately; some anonymized, aggregate statistics (like overall
            question difficulty stats) may be retained since they no longer identify you.
          </p>
        </section>

        <section>
          <h2 className="font-headline text-lg font-semibold text-ink">8. Changes to this policy</h2>
          <p className="mt-1.5">
            If this policy changes materially, we&apos;ll update the date at the top of this page.
          </p>
        </section>

        <section>
          <h2 className="font-headline text-lg font-semibold text-ink">9. Contact</h2>
          <p className="mt-1.5">
            <a href="mailto:sandeshjamkatel68@gmail.com" className="text-secondary-fg underline">
              sandeshjamkatel68@gmail.com
            </a>
          </p>
        </section>

        <p className="pt-4 text-xs text-muted-foreground">
          See also our <Link href="/terms" className="text-secondary-fg underline">Terms of Service</Link>.
        </p>
      </main>
    </div>
  );
}
