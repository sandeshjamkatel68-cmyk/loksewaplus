import Link from "next/link";

const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.loksewaplus.app";

/** Google Play badge, hand-drawn (not Google's trademarked asset) to
 *  keep this a plain inline SVG with no external image request. */
export function PlayStoreButton({ className = "" }: { className?: string }) {
  return (
    <Link
      href={PLAY_STORE_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-2.5 rounded-xl border border-ink/15 bg-ink px-4 py-2.5 text-paper shadow-sm transition-transform hover:-translate-y-0.5 hover:shadow-md ${className}`}
    >
      <svg viewBox="0 0 24 24" className="size-6 shrink-0" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M4 3.5v17a1 1 0 0 0 1.53.85l13.75-8.5a1 1 0 0 0 0-1.7L5.53 2.65A1 1 0 0 0 4 3.5Z" fill="url(#psg)" />
        <defs>
          <linearGradient id="psg" x1="4" y1="3" x2="19" y2="12" gradientUnits="userSpaceOnUse">
            <stop stopColor="#00D4FF" />
            <stop offset="0.5" stopColor="#5BE1A8" />
            <stop offset="1" stopColor="#FFCE00" />
          </linearGradient>
        </defs>
      </svg>
      <span className="text-left leading-tight">
        <span className="block text-[9px] uppercase tracking-wide text-paper/70">Get it on</span>
        <span className="block text-sm font-semibold">Google Play</span>
      </span>
    </Link>
  );
}
