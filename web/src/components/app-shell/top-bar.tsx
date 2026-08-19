"use client";

import { Bell } from "lucide-react";
import { LanguageToggle } from "./language-toggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useCurrentProfile } from "@/lib/queries/profile";

export function TopBar({ title }: { title?: string }) {
  const { profile, user } = useCurrentProfile();
  const initial = (profile?.first_name || user?.email || "?").charAt(0).toUpperCase();
  const fullName = [profile?.first_name, profile?.last_name].filter(Boolean).join(" ");

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-card/95 px-4 py-3 backdrop-blur sm:px-6">
      <div className="min-w-0">
        {title ? (
          <h1 className="truncate font-headline text-lg font-semibold sm:text-xl">{title}</h1>
        ) : (
          <span className="font-headline text-lg font-semibold md:hidden">लोकसेवा Plus</span>
        )}
      </div>
      <div className="flex items-center gap-3">
        <LanguageToggle />
        <button
          type="button"
          disabled
          title="Notifications are coming soon"
          className="flex size-9 items-center justify-center rounded-full border border-border text-foreground opacity-50"
        >
          <Bell className="size-4.5 size-[18px]" />
        </button>
        <Avatar className="size-9 md:hidden">
          {profile?.avatar_url && <AvatarImage src={profile.avatar_url} alt={fullName} />}
          <AvatarFallback>{initial}</AvatarFallback>
        </Avatar>
      </div>
    </header>
  );
}
