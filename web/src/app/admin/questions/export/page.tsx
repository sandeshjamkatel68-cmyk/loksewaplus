"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download, FolderTree, Loader2 } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { downloadCsv, exportSetsToCsv } from "@/lib/queries/admin/export";
import { useAdminCategories, useAdminLevels, useAdminSubjects, useAdminTopics } from "@/lib/queries/admin/taxonomy";
import { useAdminSets } from "@/lib/queries/admin/sets";
import { useCurrentProfile } from "@/lib/queries/profile";

const statusVariant: Record<string, "success" | "warning" | "default" | "danger"> = {
  published: "success",
  draft: "default",
  archived: "danger",
};

function todayStamp() {
  return new Date().toISOString().slice(0, 10);
}

type NamedNode = { id: string; name_en: string; name_ne: string };

/** One drill-down column (Categories, Levels, Subjects or Topics),
 *  read-only (no add/delete, unlike the Taxonomy admin page this
 *  mirrors): pick a row to narrow the Sets panel below to it. */
function Column({
  title,
  loading,
  items,
  selectedId,
  onSelect,
  emptyHint,
  header,
  childBadge,
}: {
  title: string;
  loading: boolean;
  items: NamedNode[];
  selectedId: string | undefined;
  onSelect: (id: string) => void;
  emptyHint: string;
  header?: React.ReactNode;
  childBadge?: (id: string) => number;
}) {
  return (
    <Card className="p-3">
      <p className="mb-2 px-1 text-xs font-semibold uppercase text-muted-foreground">{title}</p>
      {header}
      {loading && (
        <div className="flex justify-center py-4">
          <Loader2 className="size-4 animate-spin text-muted-foreground" />
        </div>
      )}
      {!loading && items.length === 0 && (
        <div className="flex flex-col items-center gap-1.5 rounded-lg border border-dashed border-border px-3 py-6 text-center">
          <FolderTree className="size-4 text-muted-foreground/60" />
          <p className="text-xs text-muted-foreground">{emptyHint}</p>
        </div>
      )}
      <div className="space-y-1">
        {items.map((item) => {
          const childCount = childBadge?.(item.id) ?? 0;
          return (
            <button
              key={item.id}
              onClick={() => onSelect(item.id)}
              className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left text-sm ${
                selectedId === item.id ? "border-secondary bg-secondary/5" : "border-border"
              }`}
            >
              <div className="min-w-0">
                <p className="truncate font-medium">{item.name_en}</p>
                <p className="lang-ne truncate text-xs text-muted-foreground">{item.name_ne}</p>
              </div>
              {childCount > 0 && (
                <span className="flex shrink-0 items-center gap-0.5 text-[10px] text-muted-foreground">
                  {childCount} <ChevronRight className="size-3" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </Card>
  );
}

export default function ExportQuestionsPage() {
  const { profile, isLoading: profileLoading } = useCurrentProfile();

  if (!profileLoading && profile && profile.role !== "admin") {
    return (
      <AdminShell title="Export Question Bank">
        <Card className="p-6 text-center text-sm text-muted-foreground">
          Exporting the question bank is restricted to admins. Ask an admin if you need a CSV export.
        </Card>
      </AdminShell>
    );
  }

  return <ExportQuestionsPageInner />;
}

function ExportQuestionsPageInner() {
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [levelId, setLevelId] = useState<string | undefined>();
  const [subjectId, setSubjectId] = useState<string | undefined>();

  const { data: categories, isLoading: catLoading } = useAdminCategories();
  const { data: levels, isLoading: levelLoading } = useAdminLevels(categoryId);
  const { data: subjects, isLoading: subjectLoading } = useAdminSubjects(levelId);
  const { data: topics, isLoading: topicLoading } = useAdminTopics(subjectId);

  // Topics nest arbitrarily deep, same little-file-browser pattern as
  // the Taxonomy admin page: topicStack is the drill-down path, its
  // last entry is the folder currently open.
  type TopicRow = NonNullable<typeof topics>[number];
  const [topicStack, setTopicStack] = useState<TopicRow[]>([]);
  const openTopic = topicStack.at(-1);
  const visibleTopics = topics?.filter((t) => (t.parent_topic_id ?? null) === (openTopic?.id ?? null)) ?? [];
  const childTopicCount = (id: string) => topics?.filter((t) => t.parent_topic_id === id).length ?? 0;

  // Reset deeper selections whenever a shallower one changes, so the
  // Sets panel never shows stale results from an abandoned branch.
  useEffect(() => {
    setLevelId(undefined);
    setSubjectId(undefined);
    setTopicStack([]);
  }, [categoryId]);
  useEffect(() => {
    setSubjectId(undefined);
    setTopicStack([]);
  }, [levelId]);
  useEffect(() => {
    setTopicStack([]);
  }, [subjectId]);

  // Sets panel scope: the deepest level currently selected.
  const setsFilter = openTopic
    ? { topicId: openTopic.id }
    : subjectId
      ? { subjectId }
      : levelId
        ? { levelId }
        : categoryId
          ? { categoryId }
          : undefined;
  const { data: sets, isLoading: setsLoading } = useAdminSets(setsFilter ?? {});
  const scopedSets = setsFilter ? sets : undefined;

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [downloading, setDownloading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visible = useMemo(() => scopedSets ?? [], [scopedSets]);
  const allSelected = visible.length > 0 && visible.every((s) => selected.has(s.id));
  function toggleAll() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allSelected) visible.forEach((s) => next.delete(s.id));
      else visible.forEach((s) => next.add(s.id));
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

  async function handleDownload(scope: "all" | "scope" | "selected" | string) {
    setError(null);
    setDownloading(scope);
    try {
      if (scope === "all") {
        const csv = await exportSetsToCsv();
        downloadCsv(csv, `loksewaplus-all-sets-${todayStamp()}.csv`);
      } else if (scope === "scope") {
        const csv = await exportSetsToCsv(visible.map((s) => s.id));
        downloadCsv(csv, `loksewaplus-sets-${visible.length}-${todayStamp()}.csv`);
      } else if (scope === "selected") {
        const csv = await exportSetsToCsv([...selected]);
        downloadCsv(csv, `loksewaplus-sets-${selected.size}-${todayStamp()}.csv`);
      } else {
        const set = visible.find((s) => s.id === scope);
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
      <Card className="mb-5 flex flex-wrap items-start justify-between gap-4 p-5">
        <div>
          <p className="text-sm font-semibold">Browse the taxonomy, then download its sets as CSV</p>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Same column format as the import template - correct <span className="font-data">correct_options</span>,{" "}
            <span className="font-data">body_en</span>/<span className="font-data">body_ne</span>, or any other
            field, then re-upload from Import CSV. Note: re-uploading only ever <em>adds</em> questions; editing a
            question&apos;s body text creates a new row instead of replacing the old one, since the importer matches
            existing questions by their exact text.
          </p>
        </div>
        <Button disabled={!!downloading} onClick={() => handleDownload("all")}>
          {downloading === "all" ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
          Download entire question bank
        </Button>
      </Card>
      {error && <p className="mb-3 text-xs text-wrong-fg">{error}</p>}

      <div className="grid gap-4 lg:grid-cols-4">
        <Column
          title="Categories"
          loading={catLoading}
          items={categories ?? []}
          selectedId={categoryId}
          onSelect={setCategoryId}
          emptyHint="No categories yet."
        />
        <Column
          title="Levels"
          loading={levelLoading}
          items={levels ?? []}
          selectedId={levelId}
          onSelect={setLevelId}
          emptyHint={categoryId ? "No levels under this category." : "Select a category first."}
        />
        <Column
          title="Subjects"
          loading={subjectLoading}
          items={subjects ?? []}
          selectedId={subjectId}
          onSelect={setSubjectId}
          emptyHint={levelId ? "No subjects under this level." : "Select a level first."}
        />
        <Column
          title="Topics"
          loading={topicLoading}
          items={visibleTopics}
          selectedId={undefined}
          onSelect={(id) => {
            const item = visibleTopics.find((t) => t.id === id);
            if (item) setTopicStack((prev) => [...prev, item]);
          }}
          emptyHint={!subjectId ? "Select a subject first." : openTopic ? "No sub-topics here." : "No topics under this subject."}
          childBadge={childTopicCount}
          header={
            subjectId && (
              <div className="mb-2 flex items-center gap-1 px-1 text-xs text-muted-foreground">
                {topicStack.length > 0 && (
                  <button
                    onClick={() => setTopicStack((prev) => prev.slice(0, -1))}
                    className="flex items-center gap-0.5 rounded px-1 py-0.5 hover:bg-foreground/5 hover:text-foreground"
                  >
                    <ChevronLeft className="size-3.5" /> Back
                  </button>
                )}
                <span className="truncate">{topicStack.length === 0 ? "Root" : topicStack.map((t) => t.name_en).join(" > ")}</span>
              </div>
            )
          }
        />
      </div>

      <Card className="mt-5 p-0">
        <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Sets</p>
            <p className="truncate text-xs text-muted-foreground">
              {setsFilter
                ? [
                    categories?.find((c) => c.id === categoryId)?.name_en,
                    levels?.find((l) => l.id === levelId)?.name_en,
                    subjects?.find((s) => s.id === subjectId)?.name_en,
                    ...topicStack.map((t) => t.name_en),
                  ]
                    .filter(Boolean)
                    .join(" > ")
                : "Select a category, level, subject or topic above to see its sets here."}
            </p>
          </div>
          <Badge variant="outline">{visible.length} shown</Badge>
          {visible.length > 0 && (
            <Button size="sm" variant="outlined" disabled={!!downloading} onClick={() => handleDownload("scope")}>
              {downloading === "scope" ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
              Download all {visible.length} here
            </Button>
          )}
          {selected.size > 0 && (
            <Button size="sm" disabled={!!downloading} onClick={() => handleDownload("selected")}>
              {downloading === "selected" ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
              Download {selected.size} selected
            </Button>
          )}
        </div>

        {setsFilter && setsLoading && (
          <div className="flex items-center justify-center p-10">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        )}
        {setsFilter && !setsLoading && visible.length === 0 && (
          <p className="p-4 text-sm text-muted-foreground">No sets directly here. Drill into a sub-topic, or check a sibling.</p>
        )}
        {visible.length > 0 && (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                <th className="w-10 p-3">
                  <Checkbox checked={allSelected} onCheckedChange={toggleAll} aria-label="Select all" />
                </th>
                <th className="p-3">Set</th>
                <th className="p-3">Questions</th>
                <th className="p-3">Status</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {visible.map((s) => (
                <tr key={s.id} className="border-b border-border last:border-0">
                  <td className="p-3">
                    <Checkbox checked={selected.has(s.id)} onCheckedChange={() => toggleOne(s.id)} aria-label="Select row" />
                  </td>
                  <td className="p-3 font-medium">
                    {s.title_en} {s.set_number && <span className="text-muted-foreground">({s.set_number})</span>}
                  </td>
                  <td className="p-3">{s.set_questions[0]?.count ?? 0}</td>
                  <td className="p-3">
                    <Badge variant={statusVariant[s.status] ?? "default"}>{s.status}</Badge>
                  </td>
                  <td className="p-3">
                    <Button size="sm" variant="outlined" disabled={!!downloading} onClick={() => handleDownload(s.id)}>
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
