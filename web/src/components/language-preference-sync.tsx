"use client";

import { useEffect } from "react";
import { useT } from "@/lib/i18n/language-context";
import { useCurrentProfile } from "@/lib/queries/profile";

/** Adopts a signed-in user's own saved language preference on a browser
 *  that hasn't made an explicit choice yet (see adoptProfileLanguage). */
export function LanguagePreferenceSync() {
  const { profile } = useCurrentProfile();
  const { adoptProfileLanguage } = useT();

  useEffect(() => {
    if (profile?.preferred_language) adoptProfileLanguage(profile.preferred_language);
  }, [profile?.preferred_language, adoptProfileLanguage]);

  return null;
}
