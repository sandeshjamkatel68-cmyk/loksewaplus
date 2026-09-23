import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-paper">
      <header className="flex items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <BrandMark />
          <span className="font-headline text-lg font-semibold">लोकसेवा Plus</span>
        </Link>
      </header>
      <main className="mx-auto flex max-w-md flex-col px-4 pb-16 pt-6 sm:px-0">{children}</main>
    </div>
  );
}
