import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-4 text-center" data-theme="light">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-secondary font-headline text-2xl font-bold text-white">
        L+
      </span>
      <p className="mt-6 font-data text-sm uppercase tracking-[0.2em] text-muted-foreground">Error 404</p>
      <h1 className="mt-2 font-headline text-2xl font-semibold text-ink sm:text-3xl">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-slate">
        The page you&apos;re looking for doesn&apos;t exist or may have moved.
      </p>
      <Button asChild className="mt-6">
        <Link href="/">Back to home</Link>
      </Button>
    </div>
  );
}
