import Link from "next/link";
import { LanguageToggle } from "@/components/app-shell/language-toggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-paper">
      <header className="flex items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-lg bg-ink font-headline text-sm font-bold text-paper">
            L+
          </span>
          <span className="font-headline text-lg font-semibold">लोकसेवा Plus</span>
        </Link>
        <LanguageToggle />
      </header>
      <main className="mx-auto flex max-w-md flex-col px-4 pb-16 pt-6 sm:px-0">{children}</main>
    </div>
  );
}
