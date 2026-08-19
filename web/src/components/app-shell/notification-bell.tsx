"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { useT } from "@/lib/i18n/language-context";
import { useMarkNoticeRead, useUnreadNotices } from "@/lib/queries/notices";
import { cn } from "@/lib/utils";

export function NotificationBell() {
  const { language } = useT();
  const [open, setOpen] = useState(false);
  const { data: unread } = useUnreadNotices();
  const markRead = useMarkNoticeRead();
  const count = unread?.length ?? 0;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        className="relative flex size-9 items-center justify-center rounded-full border border-border text-foreground"
      >
        <Bell className="size-4.5 size-[18px]" />
        {count > 0 && (
          <span className="absolute right-1 top-1 flex size-2.5 items-center justify-center rounded-full bg-secondary" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-80 rounded-lg border border-border bg-card shadow-lg">
          <div className="flex items-center justify-between border-b border-border px-3 py-2.5">
            <p className="text-sm font-semibold">Notifications</p>
            <Link href="/app/notices" className="text-xs font-medium text-secondary" onMouseDown={(e) => e.preventDefault()}>
              View all
            </Link>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {count === 0 && <p className="p-4 text-center text-xs text-muted-foreground">You&apos;re all caught up.</p>}
            {unread?.map((n) => (
              <button
                key={n.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => markRead.mutate(n.id)}
                className="flex w-full flex-col items-start gap-0.5 border-b border-border px-3 py-2.5 text-left last:border-0 hover:bg-muted"
              >
                <span className={cn("text-sm font-medium leading-snug", language === "ne" && "lang-ne")}>
                  {language === "ne" ? n.title_ne : n.title_en}
                </span>
                <span className="text-xs text-muted-foreground">
                  {new Date(n.publish_at).toLocaleDateString()}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
