"use client";

import { useT } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";

export function LanguageToggle({ className }: { className?: string }) {
  const { language, setLanguage } = useT();
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border border-border bg-muted p-0.5 font-data text-xs font-semibold",
        className,
      )}
    >
      {(["ne", "en"] as const).map((lang) => (
        <button
          key={lang}
          type="button"
          onClick={() => setLanguage(lang)}
          className={cn(
            "rounded-full px-2.5 py-1 uppercase transition-colors",
            language === lang ? "bg-ink text-paper" : "text-muted-foreground",
          )}
        >
          {lang}
        </button>
      ))}
    </div>
  );
}
