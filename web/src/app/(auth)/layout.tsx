import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <header className="flex items-center justify-between px-4 pb-4 pt-[calc(1.5rem+env(safe-area-inset-top))] sm:px-6 sm:pt-[calc(2rem+env(safe-area-inset-top))]">
        <Link href="/" className="flex items-center gap-2">
          <BrandMark />
          <span className="font-headline text-lg font-semibold">लोकसेवा Plus</span>
        </Link>
      </header>
      {/* Was just top-padded before, so on a tall phone the card sat
          near the top with a big dead gap underneath it. Centering in
          the remaining height (below the header) instead. */}
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-6 sm:px-0">
        {children}
      </main>
    </div>
  );
}
