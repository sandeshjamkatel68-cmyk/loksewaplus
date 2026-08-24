"use client";

import { useT, type Language } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";

export function LanguageToggle({
  className,
  value,
  onChange,
}: {
  className?: string;
  /** Controlled mode — pass both to drive a local toggle (e.g. the quiz
   *  player's question-language switch) without touching the app-wide
   *  language/UI strings. Omit both to fall back to the global toggle. */
  value?: Language;
  onChange?: (lang: Language) => void;
}) {
  const { language: globalLanguage, setLanguage: setGlobalLanguage } = useT();
  const language = value ?? globalLanguage;
  const setLanguage = onChange ?? setGlobalLanguage;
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
