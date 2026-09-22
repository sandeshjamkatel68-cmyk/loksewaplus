"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, FileText, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { FEATURED_SYLLABI, PSC_ENTRIES } from "@/lib/syllabus-library";

const SERVICE_LABELS: Record<string, string> = {
  "नेपाल संसद सेवा": "Parliament",
  "न्याय, परराष्ट्र, प्रशासन, लेखापरीक्षण र संसद सेवा": "Justice, Admin, Audit",
  "परराष्ट्र, प्रशासन, लेखापरीक्षण र संसद सेवा": "Admin, Audit, Parliament",
  "नेपाल आर्थिक योजना तथा तथ्याङ्क सेवा": "Economic planning",
  "राष्ट्रिय मानव अधिकार सेवा": "Human rights",
  "नेपाल परराष्ट्र सेवा": "Foreign service",
  "नेपाल प्रशासन सेवा": "Administration",
  "नेपाल नेपाल इन्जिनियरिङ सेवा": "Engineering",
};

export function SyllabusLibrary() {
  const [query, setQuery] = useState("");
  const [service, setService] = useState<string | null>(null);

  const services = useMemo(() => Array.from(new Set(PSC_ENTRIES.map((e) => e.service))), []);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PSC_ENTRIES.filter(
      (e) => (!service || e.service === service) && (!q || e.text.toLowerCase().includes(q)),
    );
  }, [query, service]);

  return (
    <div className="mx-auto max-w-4xl space-y-8 pb-10">
      <div>
        <p className="font-data text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          Lok Sewa Aayog
        </p>
        <h1 className="mt-1 font-headline text-3xl font-semibold sm:text-4xl">Syllabus</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Official syllabus documents, exactly as published. Open one, read it like a PDF, then jump to practice.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="font-data text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          Most searched
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {FEATURED_SYLLABI.map((s) => (
            <Link key={s.slug} href={`/app/syllabus/${s.slug}`}>
              <Card className="flex h-full flex-col gap-2 border-flag/30 bg-flag/5 p-4 transition-all hover:-translate-y-0.5 hover:border-flag/60 hover:shadow-sm">
                <FileText className="size-6 text-foreground" strokeWidth={1.5} />
                <p className="font-semibold">
                  {s.nameEn} <span className="lang-ne text-muted-foreground">({s.nameNe})</span>
                </p>
                <p className="flex-1 text-xs text-muted-foreground">{s.blurb}</p>
                <p className="flex items-center gap-1 text-xs font-medium text-secondary-fg">
                  {s.pages} pages <ChevronRight className="size-3.5" />
                </p>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-data text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          All published syllabi ({PSC_ENTRIES.length})
        </h2>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by post, e.g. खरिदार, इन्जिनियर, अधिकृत"
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setService(null)}
            className={`rounded-full px-3 py-1 text-xs font-medium ${!service ? "bg-ink text-paper" : "border border-border bg-card"}`}
          >
            All
          </button>
          {services.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setService(service === s ? null : s)}
              className={`rounded-full px-3 py-1 text-xs font-medium ${service === s ? "bg-ink text-paper" : "border border-border bg-card"}`}
            >
              {SERVICE_LABELS[s] ?? s}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <Card className="p-5 text-sm text-muted-foreground">No syllabus matches that search.</Card>
        ) : (
          <Card className="divide-y divide-border overflow-hidden p-0">
            {filtered.map((e, i) => (
              <div key={e.text + i} className="space-y-2 p-4">
                <p className="lang-ne text-sm leading-relaxed">{e.text}</p>
                <div className="flex flex-wrap gap-2">
                  {e.papers.map(([label, url]) => (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="lang-ne inline-flex items-center gap-1.5 rounded-lg border border-border bg-flag/5 px-3 py-1.5 text-xs font-medium hover:border-flag/60"
                    >
                      <FileText className="size-3.5" /> {label}
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </Card>
        )}
      </section>
    </div>
  );
}
