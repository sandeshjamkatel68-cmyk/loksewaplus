"use client";

import { useMemo, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { downloadCsv, exportSetsToCsv, useExportableSets } from "@/lib/queries/admin/export";

const statusVariant: Record<string, "success" | "warning" | "default" | "danger"> = {
  published: "success",
  draft: "default",
  archived: "danger",
};

function todayStamp() {
  return new Date().toISOString().slice(0, 10);
}

export default function ExportQuestionsPage() {
  const { data: sets, isLoading } = useExportableSets();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [downloading, setDownloading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!sets) return [];
    const term = search.trim().toLowerCase();
    if (!term) return sets;
    return sets.filter(
      (s) =>
        s.title_en.toLowerCase().includes(term) ||
        s.category_name.toLowerCase().includes(term) ||
        s.subject_name.toLowerCase().includes(term) ||
        s.topic_name.toLowerCase().includes(term),
    );
  }, [sets, search]);

  const allFilteredSelected = filtered.length > 0 && filtered.every((s) => selected.has(s.id));
  function toggleAllFiltered() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) filtered.forEach((s) => next.delete(s.id));
      else filtered.forEach((s) => next.add(s.id));
      return next;
    });
  }
  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleDownload(scope: "all" | "selected" | string) {
    setError(null);
    setDownloading(scope);
    try {
      if (scope === "all") {
        const csv = await exportSetsToCsv();
        downloadCsv(csv, `loksewaplus-all-sets-${todayStamp()}.csv`);
      } else if (scope === "selected") {
        const csv = await exportSetsToCsv([...selected]);
        downloadCsv(csv, `loksewaplus-sets-${selected.size}-${todayStamp()}.csv`);
      } else {
        const set = sets?.find((s) => s.id === scope);
        const csv = await exportSetsToCsv([scope]);
        downloadCsv(csv, `${(set?.title_en ?? "set").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.csv`);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setDownloading(null);
    }
  }

  return (
    <AdminShell title="Export Question Bank">
      <Card className="mb-5 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold">Download every set as one CSV</p>
            <p className="mt-1 max-w-xl text-sm text-muted-foreground">
              Same column format as the import template — correct the <span className="font-data">correct_options</span>,{" "}
              <span className="font-data">body_en</span>/<span className="font-data">body_ne</span>, or any other
              field in the file, then re-upload it from Import CSV. Note: re-uploading only ever <em>adds</em>{" "}
              questions — editing a question&apos;s body text here creates a new row instead of replacing the old
              one on re-import, since the importer matches existing questions by their exact text. Fixing only the
              answer on an otherwise-unchanged question also won&apos;t update the original — ask if you want an
              &quot;update by row&quot; import mode for that.
            </p>
          </div>
          <Button disabled={!!downloading} onClick={() => handleDownload("all")}>
            {downloading === "all" ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
            Download all {sets ? `(${sets.length} sets)` : ""}
          </Button>
        </div>
        {error && <p className="mt-3 text-xs text-wrong-fg">{error}</p>}
      </Card>

      <Card className="mb-4 flex flex-wrap items-center gap-3 p-4">
        <Input
          placeholder="Search sets by title, category, subject or topic..."
          className="max-w-sm"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Badge variant="outline">{filtered.length} shown</Badge>
        {selected.size > 0 && (
          <Button size="sm" variant="outlined" className="ml-auto" disabled={!!downloading} onClick={() => handleDownload("selected")}>
            {downloading === "selected" ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
            Download {selected.size} selected
          </Button>
        )}
      </Card>

      <Card className="overflow-x-auto p-0">
        {isLoading && (
          <div className="flex items-center justify-center p-10">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        )}
        {!isLoading && filtered.length === 0 && <p className="p-4 text-sm text-muted-foreground">No sets match.</p>}
        {!isLoading && filtered.length > 0 && (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                <th className="w-10 p-3">
                  <Checkbox checked={allFilteredSelected} onCheckedChange={toggleAllFiltered} aria-label="Select all" />
                </th>
                <th className="p-3">Set</th>
                <th className="p-3">Category / Subject / Topic</th>
                <th className="p-3">Questions</th>
                <th className="p-3">Status</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id} className="border-b border-border last:border-0">
                  <td className="p-3">
                    <Checkbox checked={selected.has(s.id)} onCheckedChange={() => toggleOne(s.id)} aria-label="Select row" />
                  </td>
                  <td className="p-3 font-medium">
                    {s.title_en} {s.set_number && <span className="text-muted-foreground">({s.set_number})</span>}
                  </td>
                  <td className="p-3 text-xs text-muted-foreground">
                    {[s.category_name, s.subject_name, s.topic_name].filter(Boolean).join(" > ")}
                  </td>
                  <td className="p-3">{s.question_count}</td>
                  <td className="p-3">
                    <Badge variant={statusVariant[s.status] ?? "default"}>{s.status}</Badge>
                  </td>
                  <td className="p-3">
                    <Button
                      size="sm"
                      variant="outlined"
                      disabled={!!downloading}
                      onClick={() => handleDownload(s.id)}
                    >
                      {downloading === s.id ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </AdminShell>
  );
}
