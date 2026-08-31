"use client";

import { useEffect } from "react";
import Link from "next/link";
import * as Sentry from "@sentry/nextjs";
import { Button } from "@/components/ui/button";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // eslint-disable-next-line no-console -- this is the one deliberate console.error in the app, the last line of defense before a user sees a blank/broken screen
    console.error(error);
    Sentry.captureException(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-4 text-center" data-theme="light">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-secondary font-headline text-2xl font-bold text-white">
        L+
      </span>
      <h1 className="mt-6 font-headline text-2xl font-semibold text-ink sm:text-3xl">Something went wrong</h1>
      <p className="mt-2 max-w-sm text-sm text-slate">
        This wasn&apos;t supposed to happen. Try again, or head back home — if it keeps happening, let us know.
      </p>
      <div className="mt-6 flex gap-3">
        <Button variant="outlined" onClick={() => reset()}>
          Try again
        </Button>
        <Button asChild>
          <Link href="/">Back to home</Link>
        </Button>
      </div>
    </div>
  );
}
