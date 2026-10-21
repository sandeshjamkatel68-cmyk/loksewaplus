"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { useT } from "@/lib/i18n/language-context";
import { useMarkNoticeRead, useUnreadNotices } from "@/lib/queries/notices";
import { useMarkPersonalNotificationRead, useUnreadPersonalNotifications } from "@/lib/queries/user-notifications";
import { cn } from "@/lib/utils";

export function NotificationBell() {
  const { language } = useT();
  const [open, setOpen] = useState(false);
  const { data: unread } = useUnreadNotices();
  const { data: unreadPersonal } = useUnreadPersonalNotifications();
  const markRead = useMarkNoticeRead();
  const markPersonalRead = useMarkPersonalNotificationRead();
  const count = (unread?.length ?? 0) + (unreadPersonal?.length ?? 0);

  // Merge both sources into one feed, newest first — a user shouldn't
  // have to know or care that "your report was resolved" and "new
  // notice from admin" live in two different tables. Personal
  // notifications show their body inline (there's no "view all" page
  // for them like notices have), so the message is actually read
  // before it's dismissed, not just a title that vanishes on tap.
  type FeedItem = { id: string; title: string; body: string | null; date: string; onRead: () => void };
  const feed: FeedItem[] = [
    ...(unreadPersonal ?? []).map((n) => ({
      id: `personal-${n.id}`,
      title: n.title,
      body: n.body,
      date: n.created_at,
      onRead: () => markPersonalRead.mutate(n.id),
    })),
    ...(unread ?? []).map((n) => ({
      id: `notice-${n.id}`,
      title: language === "ne" ? n.title_ne : n.title_en,
      body: null,
      date: n.publish_at,
      onRead: () => markRead.mutate(n.id),
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        aria-label={count > 0 ? `Notifications, ${count} unread` : "Notifications"}
        aria-expanded={open}
        className="relative flex size-9 items-center justify-center rounded-full border border-border text-foreground"
      >
        <Bell className="size-4.5 size-[18px]" />
        {count > 0 && (
          <span className="absolute right-1 top-1 flex size-2.5 items-center justify-center rounded-full bg-secondary" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-border bg-card shadow-lg">
          <div className="flex items-center justify-between border-b border-border px-3 py-2.5">
            <p className="text-sm font-semibold">Notifications</p>
            <Link href="/app/notices" className="text-xs font-medium text-secondary-fg" onMouseDown={(e) => e.preventDefault()}>
              View all
            </Link>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {feed.length === 0 && <p className="p-4 text-center text-xs text-muted-foreground">You&apos;re all caught up.</p>}
            {feed.map((n) => (
              <button
                key={n.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={n.onRead}
                className="flex w-full flex-col items-start gap-0.5 border-b border-border px-3 py-2.5 text-left last:border-0 hover:bg-muted"
              >
                <span className={cn("text-sm font-medium leading-snug", language === "ne" && "lang-ne")}>
                  {n.title}
                </span>
                {n.body && <span className="text-xs text-foreground/80">{n.body}</span>}
                <span className="text-xs text-muted-foreground">
                  {new Date(n.date).toLocaleDateString()}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
