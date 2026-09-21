"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import en from "./en.json";
import ne from "./ne.json";

export type Language = "ne" | "en";

const dictionaries: Record<Language, Record<string, string>> = { en, ne };

type LanguageContextValue = {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string) => string;
  adoptProfileLanguage: (lang: Language) => void;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

const STORAGE_KEY = "loksewaplus:lang";

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  // Nepali-first audience (matches profiles.preferred_language's own
  // 'ne' default in the DB) — English only once someone actually picks
  // it, either via the toggle or their own saved profile preference.
  const [language, setLanguageState] = useState<Language>("ne");
  const [hasExplicitChoice, setHasExplicitChoice] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY) as Language | null;
    if (stored === "en" || stored === "ne") {
      setLanguageState(stored);
      setHasExplicitChoice(true);
    }
  }, []);

  // Once signed in, a returning user's own saved preference wins over
  // the generic default — but only if this browser has no explicit
  // choice of its own yet (never overrides a toggle they already made
  // here, even if it doesn't match their profile).
  const adoptProfileLanguage = useCallback(
    (lang: Language) => {
      setHasExplicitChoice((had) => {
        if (!had) setLanguageState(lang);
        return had;
      });
    },
    [],
  );

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    setHasExplicitChoice(true);
    window.localStorage.setItem(STORAGE_KEY, lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setHasExplicitChoice(true);
    setLanguageState((prev) => {
      const next = prev === "ne" ? "en" : "ne";
      window.localStorage.setItem(STORAGE_KEY, next);
      return next;
    });
  }, []);

  const t = useCallback(
    (key: string) => dictionaries[language][key] ?? dictionaries.en[key] ?? key,
    [language],
  );

  const value = useMemo(
    () => ({ language, setLanguage, toggleLanguage, t, adoptProfileLanguage }),
    [language, setLanguage, toggleLanguage, t, adoptProfileLanguage],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useT() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useT must be used within a LanguageProvider");
  return ctx;
}

/** Renders NE/EN text side by side, picking layout based on the active language. */
export function bilingual(ne: string, en: string, language: Language) {
  return language === "ne" ? ne : en;
}
