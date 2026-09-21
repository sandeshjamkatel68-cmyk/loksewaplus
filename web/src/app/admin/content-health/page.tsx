"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  FileWarning,
  Image as ImageIcon,
  Layers,
  Loader2,
  ListX,
} from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useContentHealth, type HealthIssue } from "@/lib/queries/admin/content-health";

const KIND_META: Record<
  HealthIssue["kind"],
  { label: string; icon: typeof AlertTriangle; severity: "danger" | "warning" | "default" }
> = {
  empty_set: { label: "Empty published set", icon: ListX, severity: "danger" },
  title_mismatch: { label: "Title doesn't match topic", icon: FileWarning, severity: "danger" },
  duplicate_set_number: { label: "Duplicate set number", icon: Layers, severity: "warning" },
  empty_subject: { label: "Chapter has no sets", icon: AlertTriangle, severity: "warning" },
  empty_topic: { label: "Topic has no sets", icon: AlertTriangle, severity: "warning" },
  missing_image: { label: "Missing background image", icon: ImageIcon, severity: "default" },
};

const FILTERS: { value: HealthIssue["kind"] | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "empty_set", label: "Empty sets" },
  { value: "title_mismatch", label: "Title mismatches" },
  { value: "duplicate_set_number", label: "Duplicate numbers" },
  { value: "empty_subject", label: "Empty chapters" },
  { value: "empty_topic", label: "Empty topics" },
  { value: "missing_image", label: "Missing images" },
];

export default function ContentHealthPage() {
  const { data: issues, isLoading, isError } = useContentHealth();
  const [filter, setFilter] = useState<HealthIssue["kind"] | "all">("all");

  const filtered = issues?.filter((i) => filter === "all" || i.kind === filter) ?? [];
  const counts = FILTERS.map((f) => ({
    ...f,
    count: f.value === "all" ? (issues?.length ?? 0) : (issues?.filter((i) => i.kind === f.value).length ?? 0),
  }));

  return (
    <AdminShell title="Content Health">
      <p className="mb-4 text-sm text-muted-foreground">
        Proactive checks for the taxonomy-fragmentation class of bug (phantom topics, mismatched titles,
        empty published sets) that catch it before a student does.
      </p>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Scanning taxonomy and sets...
        </div>
      )}

      {isError && (
        <Card className="border-wrong/30 bg-wrong/5 p-5 text-sm text-wrong-fg">Couldn&apos;t run the health scan.</Card>
      )}

      {!isLoading && !isError && (
        <>
          <Tabs value={filter} onValueChange={(v) => setFilter(v as HealthIssue["kind"] | "all")}>
            <TabsList className="mb-4 flex-wrap">
              {counts.map((f) => (
                <TabsTrigger key={f.value} value={f.value}>
                  {f.label} {f.count > 0 && <Badge variant="outline" className="ml-1">{f.count}</Badge>}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          {filtered.length === 0 ? (
            <Card className="flex flex-col items-center gap-2 p-10 text-center text-muted-foreground">
              <CheckCircle2 className="size-8 text-correct-fg" />
              <p className="font-semibold text-foreground">
                {filter === "all" ? "Nothing to flag right now." : "Nothing in this category."}
              </p>
            </Card>
          ) : (
            <div className="space-y-2.5">
              {filtered.map((issue) => {
                const meta = KIND_META[issue.kind];
                const Icon = meta.icon;
                return (
                  <Link key={issue.id} href={issue.href}>
                    <Card className="flex items-start gap-3 p-4 transition-all hover:-translate-y-0.5 hover:shadow-md">
                      <span
                        className={`flex size-9 shrink-0 items-center justify-center rounded-full ${
                          meta.severity === "danger"
                            ? "bg-wrong/10 text-wrong-fg"
                            : meta.severity === "warning"
                              ? "bg-flag/10 text-flag-fg"
                              : "bg-muted text-muted-foreground"
                        }`}
                      >
                        <Icon className="size-4.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium">{issue.label}</p>
                          <Badge variant={meta.severity === "danger" ? "danger" : meta.severity === "warning" ? "warning" : "outline"}>
                            {meta.label}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-sm text-muted-foreground">{issue.detail}</p>
                      </div>
                    </Card>
                  </Link>
                );
              })}
            </div>
          )}
        </>
      )}
    </AdminShell>
  );
}
