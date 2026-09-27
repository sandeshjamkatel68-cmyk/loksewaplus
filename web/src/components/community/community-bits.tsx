import { BadgeCheck } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { avatarTint } from "@/lib/anon-name";
import { cn } from "@/lib/utils";
import type { CommunityAuthor } from "@/lib/queries/community";

export function timeAgo(iso: string) {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} day${d === 1 ? "" : "s"} ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function AuthorAvatar({ id, author, className }: { id: string; author: CommunityAuthor; className?: string }) {
  return (
    <Avatar className={cn("size-8", className)}>
      {author.avatarUrl && <AvatarImage src={author.avatarUrl} alt="" />}
      <AvatarFallback className={cn("text-xs font-semibold", avatarTint(id))}>
        {author.name.charAt(0).toUpperCase()}
      </AvatarFallback>
    </Avatar>
  );
}

export function TeamBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-secondary/10 px-1.5 py-0.5 text-[11px] font-semibold text-secondary-fg">
      <BadgeCheck className="size-3.5" /> Loksewa Plus Team
    </span>
  );
}
