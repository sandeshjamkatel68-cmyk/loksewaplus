"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useAdminGlobalSearch } from "@/lib/queries/admin/search";
import { cn } from "@/lib/utils";

export function AdminSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const { data: results, isFetching } = useAdminGlobalSearch(query);

  function go(path: string) {
    setOpen(false);
    setQuery("");
    router.push(path);
  }

  return (
    <div ref={containerRef} className="relative hidden max-w-sm flex-1 sm:block">
      <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        placeholder="Search questions, users..."
        className="pl-9"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && query.trim().length >= 2 && (
        <div className="absolute left-0 right-0 top-full z-40 mt-1 max-h-80 overflow-y-auto rounded-lg border border-border bg-card p-1 shadow-lg">
          {isFetching && (
            <div className="flex items-center justify-center gap-2 py-4 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" /> Searching...
            </div>
          )}
          {!isFetching && (!results || results.length === 0) && (
            <p className="px-3 py-3 text-xs text-muted-foreground">No matches.</p>
          )}
          {!isFetching &&
            results?.map((r) => (
              <button
                key={`${r.type}-${r.id}`}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() =>
                  go(
                    r.type === "question"
                      ? `/admin/questions?search=${encodeURIComponent(r.label)}`
                      : `/admin/users?q=${encodeURIComponent(r.sublabel)}`,
                  )
                }
                className={cn(
                  "flex w-full flex-col items-start gap-0.5 rounded-md px-3 py-2 text-left text-sm hover:bg-muted",
                )}
              >
                <span className="flex items-center gap-2">
                  <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">
                    {r.type}
                  </span>
                  <span className="truncate">{r.label}</span>
                </span>
                {r.sublabel && <span className="pl-1 text-xs text-muted-foreground">{r.sublabel}</span>}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
