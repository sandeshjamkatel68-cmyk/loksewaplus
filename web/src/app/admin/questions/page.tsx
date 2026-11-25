"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Download, Loader2, Plus, Upload } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { useAdminQuestions, useBulkPublishQuestions, usePublishQuestion, useRetireQuestion } from "@/lib/queries/admin/questions";
import { useCurrentProfile } from "@/lib/queries/profile";

const statusVariant: Record<string, "success" | "warning" | "default" | "danger"> = {
  published: "success",
  in_review: "warning",
  draft: "default",
  retired: "danger",
};

export default function AdminQuestionsPage() {
  return (
    <Suspense>
      <AdminQuestionsPageInner />
    </Suspense>
  );
}

function AdminQuestionsPageInner() {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState(() =>
    typeof window === "undefined" ? "" : (new URLSearchParams(window.location.search).get("status") ?? ""),
  );
  const [difficulty, setDifficulty] = useState("");
  const [search, setSearch] = useState(searchParams.get("search") ?? "");

  const { profile } = useCurrentProfile();
  const isAdmin = profile?.role === "admin";
  const { data: questions, isLoading } = useAdminQuestions({ status, difficulty, search });
  const publish = usePublishQuestion();
  const retire = useRetireQuestion();
  const bulkPublish = useBulkPublishQuestions();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkResult, setBulkResult] = useState<string | null>(null);

  const unpublished = (questions ?? []).filter((q) => q.status !== "published");
  function toggleAll() {
    setSelected((prev) => (prev.size === unpublished.length ? new Set() : new Set(unpublished.map((q) => q.id))));
  }
  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <AdminShell title="Questions">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          <Badge variant="outline" className="mr-2">{questions?.length ?? 0} shown</Badge>
          Manage the central repository for all examination questions.
        </p>
        <div className="flex gap-2">
          <Button asChild variant="outlined">
            <a href="/question-import-template.csv" download>
              <Download className="size-4" /> Download CSV template
            </a>
          </Button>
          <Button asChild variant="outlined">
            <Link href="/admin/questions/import">
              <Upload className="size-4" /> Import CSV
            </Link>
          </Button>
          {isAdmin && (
            <Button asChild variant="outlined">
              <Link href="/admin/questions/export">
                <Download className="size-4" /> Export sets CSV
              </Link>
            </Button>
          )}
          <Button asChild>
            <Link href="/admin/questions/new">
              <Plus className="size-4" /> New question
            </Link>
          </Button>
        </div>
      </div>

      <Card className="mb-4 flex flex-wrap gap-3 p-4">
        <Input
          placeholder="Search questions (English)..."
          className="max-w-xs"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {["", "draft", "in_review", "published", "retired"].map((s) => (
          <Button
            key={s || "all"}
            variant={status === s ? "primary" : "outlined"}
            size="sm"
            onClick={() => setStatus(s)}
          >
            {s || "All statuses"}
          </Button>
        ))}
        {["", "easy", "medium", "hard"].map((d) => (
          <Button
            key={d || "all-diff"}
            variant={difficulty === d ? "primary" : "outlined"}
            size="sm"
            onClick={() => setDifficulty(d)}
          >
            {d || "All difficulties"}
          </Button>
        ))}
      </Card>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading questions...
        </div>
      )}

      {!isLoading && questions && questions.length === 0 && (
        <Card className="p-6 text-center text-sm text-muted-foreground">
          No questions match these filters.
        </Card>
      )}

      {(publish.isError || retire.isError) && (
        <Card className="mb-4 border-wrong/30 bg-wrong/5 p-3 text-sm text-wrong-fg">
          {(publish.error as Error)?.message || (retire.error as Error)?.message}
        </Card>
      )}

      {selected.size > 0 && (
        <Card className="mb-4 flex flex-wrap items-center justify-between gap-3 border-secondary/30 bg-secondary/5 p-3">
          <p className="text-sm">{selected.size} selected</p>
          <Button
            size="sm"
            disabled={bulkPublish.isPending}
            onClick={async () => {
              setBulkResult(null);
              const r = await bulkPublish.mutateAsync([...selected]);
              setBulkResult(
                r.failedCount > 0
                  ? `Published ${r.publishedCount}, ${r.failedCount} failed (usually missing Nepali text or options).`
                  : `Published ${r.publishedCount}.`,
              );
              setSelected(new Set());
            }}
          >
            {bulkPublish.isPending && <Loader2 className="size-4 animate-spin" />} Publish selected
          </Button>
        </Card>
      )}
      {bulkResult && <p className="mb-4 -mt-2 text-xs text-muted-foreground">{bulkResult}</p>}

      {!isLoading && questions && questions.length > 0 && (
        <Card className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Checkbox
                    checked={unpublished.length > 0 && selected.size === unpublished.length}
                    onCheckedChange={toggleAll}
                    aria-label="Select all unpublished rows shown"
                  />
                </TableHead>
                <TableHead className="w-14">S.N.</TableHead>
                <TableHead>Question</TableHead>
                <TableHead>Difficulty</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Marks</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {questions.map((q, i) => (
                <TableRow key={q.id}>
                  <TableCell>
                    {q.status !== "published" && (
                      <Checkbox checked={selected.has(q.id)} onCheckedChange={() => toggleOne(q.id)} aria-label="Select row" />
                    )}
                  </TableCell>
                  <TableCell className="font-data text-sm text-muted-foreground">{i + 1}</TableCell>
                  <TableCell>
                    <p className="max-w-sm truncate font-medium">{q.question_en || q.question_ne}</p>
                  </TableCell>
                  <TableCell className="capitalize">{q.difficulty}</TableCell>
                  <TableCell><Badge variant={statusVariant[q.status]}>{q.status}</Badge></TableCell>
                  <TableCell>{q.marks}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button asChild size="sm" variant="outlined">
                        <Link href={`/admin/questions/${q.id}/edit`}>Edit</Link>
                      </Button>
                      {q.status === "published" && isAdmin && (
                        <Button size="sm" variant="outlined" onClick={() => retire.mutate(q.id)} disabled={retire.isPending}>
                          Retire
                        </Button>
                      )}
                      {q.status !== "published" && (
                        <Button size="sm" variant="outlined" onClick={() => publish.mutate(q.id)} disabled={publish.isPending}>
                          Publish
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </AdminShell>
  );
}
