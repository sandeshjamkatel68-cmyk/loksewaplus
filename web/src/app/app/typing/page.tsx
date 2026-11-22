import Link from "next/link";
import { BookOpen, ChevronRight } from "lucide-react";
import { TypingTest } from "@/components/typing/typing-test";

export const metadata = {
  title: "Typing test",
  description: "Practice Nepali and English typing for the Lok Sewa Aayog Computer Skill Test.",
};

export default function TypingPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link
        href="/app/typing/comprehension"
        className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-ink/30"
      >
        <BookOpen className="size-5 shrink-0 text-secondary-fg" strokeWidth={1.6} />
        <div className="flex-1">
          <p className="text-sm font-semibold">Reading comprehension typing</p>
          <p className="text-xs text-muted-foreground">Type a real exam passage, then answer its comprehension questions</p>
        </div>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
      </Link>
      <TypingTest />
    </div>
  );
}
