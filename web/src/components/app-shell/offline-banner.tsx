"use client";

import { WifiOff } from "lucide-react";
import { useOnlineStatus } from "@/lib/hooks/use-online-status";
import { useT } from "@/lib/i18n/language-context";

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  const { language } = useT();

  if (isOnline) return null;

  return (
    <div className="flex items-center justify-center gap-2 bg-wrong px-4 py-2 text-center text-sm font-medium text-white">
      <WifiOff className="size-4 shrink-0" />
      {language === "ne"
        ? "तपाईं अफलाइन हुनुहुन्छ — केही सुविधाहरू काम नगर्न सक्छन्।"
        : "You're offline — some features may not work until your connection returns."}
    </div>
  );
}
