"use client";

import Link from "next/link";
import { NotificationBell } from "./notification-bell";
import { GlobalSearch } from "./global-search";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useCurrentProfile } from "@/lib/queries/profile";

export function TopBar({ title }: { title?: string }) {
  const { profile, user } = useCurrentProfile();
  const initial = (profile?.first_name || user?.email || "?").charAt(0).toUpperCase();
  const fullName = [profile?.first_name, profile?.last_name].filter(Boolean).join(" ");

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-card/95 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] backdrop-blur sm:px-6">
      <div className="min-w-0">
        {title ? (
          <h1 className="truncate font-headline text-lg font-semibold sm:text-xl">{title}</h1>
        ) : (
          <span className="font-headline text-lg font-semibold md:hidden">लोकसेवा Plus</span>
        )}
      </div>
      <div className="flex items-center gap-3">
        <GlobalSearch />
        <NotificationBell />
        <Link href="/app/settings" className="md:hidden" aria-label="Your profile">
          <Avatar className="size-9">
            {profile?.avatar_url && <AvatarImage src={profile.avatar_url} alt={fullName} />}
            <AvatarFallback>{initial}</AvatarFallback>
          </Avatar>
        </Link>
      </div>
    </header>
  );
}
