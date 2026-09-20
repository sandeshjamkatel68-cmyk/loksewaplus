"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileStack, Loader2, Map, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useT } from "@/lib/i18n/language-context";
import { useGlobalSearch, type SearchResult } from "@/lib/queries/search";

const SOURCE_ICON: Record<SearchResult["source"], typeof Search> = {
  set: FileStack,
  study_material: FileStack,
  nepal_fact: Map,
};

const SOURCE_LABEL_EN: Record<SearchResult["source"], string> = {
  set: "Exam set",
  study_material: "Study material",
  nepal_fact: "Nepal map",
};

export function GlobalSearch() {
  const { language } = useT();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebounced(input), 250);
    return () => clearTimeout(t);
  }, [input]);

  const { data: results, isLoading } = useGlobalSearch(debounced);

  useEffect(() => {
    if (!open) {
      setInput("");
      setDebounced("");
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button variant="ghost" size="icon" className="size-9" onClick={() => setOpen(true)} aria-label={language === "ne" ? "खोज्नुहोस्" : "Search"}>
        <Search className="size-4.5" />
      </Button>
      <DialogContent className="top-24 max-w-md translate-y-0">
        <DialogHeader>
          <DialogTitle>{language === "ne" ? "खोज्नुहोस्" : "Search"}</DialogTitle>
        </DialogHeader>
        <Input
          autoFocus
          placeholder={language === "ne" ? "सेट, अध्ययन सामग्री, जिल्ला..." : "Sets, study materials, districts..."}
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <div className="max-h-80 space-y-1 overflow-y-auto">
          {isLoading && (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> {language === "ne" ? "खोजिँदै..." : "Searching..."}
            </div>
          )}
          {!isLoading && debounced.length > 1 && results?.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {language === "ne" ? "कुनै नतिजा फेला परेन।" : "No results found."}
            </p>
          )}
          {results?.map((r) => {
            const Icon = SOURCE_ICON[r.source];
            return (
              <Link
                key={`${r.source}-${r.id}`}
                href={r.href}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-lg px-2.5 py-2 hover:bg-muted"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-secondary/10 text-secondary-fg">
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{language === "ne" ? r.titleNe : r.titleEn}</p>
                  <p className="text-xs text-muted-foreground">{SOURCE_LABEL_EN[r.source]}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
