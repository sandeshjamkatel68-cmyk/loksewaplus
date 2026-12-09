"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, Plus } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAdminCategories, useAdminSubjectsByCategory } from "@/lib/queries/admin/taxonomy";
import { useAdminSets } from "@/lib/queries/admin/sets";
import { CascadingTopicSelect } from "@/components/admin/cascading-topic-select";

const statusVariant: Record<string, "success" | "warning" | "default" | "danger"> = {
  published: "success",
  pending_review: "warning",
  draft: "default",
  archived: "danger",
};

export default function AdminSetsPage() {
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [subjectId, setSubjectId] = useState<string | undefined>();
  const [topicId, setTopicId] = useState<string | undefined>();
  const [status, setStatus] = useState("");

  const { data: categories } = useAdminCategories();
  const { data: subjects } = useAdminSubjectsByCategory(categoryId);
  const { data: sets, isLoading } = useAdminSets({ categoryId, subjectId, topicId, status: status || undefined });

  return (
    <AdminShell title="Question Sets">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          <Badge variant="outline" className="mr-2">{sets?.length ?? 0} shown</Badge>
          Group published questions into playable sets under a category → subject, optionally scoped to a topic.
        </p>
        <Button asChild>
          <Link href="/admin/sets/new">
            <Plus className="size-4" /> New set
          </Link>
        </Button>
      </div>

      <Card className="mb-4 flex flex-wrap gap-3 p-4">
        <select
          className="rounded-lg border border-input bg-surface px-3 py-2 text-sm"
          value={categoryId ?? ""}
          onChange={(e) => { setCategoryId(e.target.value || undefined); setSubjectId(undefined); setTopicId(undefined); }}
        >
          <option value="">All categories</option>
          {categories?.map((c) => <option key={c.id} value={c.id}>{c.name_en}</option>)}
        </select>
        <select
          className="rounded-lg border border-input bg-surface px-3 py-2 text-sm disabled:opacity-50"
          value={subjectId ?? ""}
          disabled={!categoryId}
          onChange={(e) => { setSubjectId(e.target.value || undefined); setTopicId(undefined); }}
        >
          <option value="">All subjects</option>
          {subjects?.map((s) => <option key={s.id} value={s.id}>{s.name_en}</option>)}
        </select>
        <CascadingTopicSelect
          subjectId={subjectId}
          value={topicId}
          onChange={setTopicId}
          disabled={!subjectId}
          firstPlaceholder="All topics"
          className="rounded-lg border border-input bg-surface px-3 py-2 text-sm disabled:opacity-50"
          wrapClassName="flex flex-wrap gap-2"
        />
        {["", "draft", "pending_review", "published", "archived"].map((s) => (
          <Button key={s || "all"} variant={status === s ? "primary" : "outlined"} size="sm" onClick={() => setStatus(s)}>
            {s ? s.replace("_", " ") : "All statuses"}
          </Button>
        ))}
      </Card>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading sets...
        </div>
      )}

      {!isLoading && sets && sets.length === 0 && (
        <Card className="p-6 text-center text-sm text-muted-foreground">
          No sets match these filters. Create one, or import a CSV with a set_number column to generate sets automatically.
        </Card>
      )}

      {!isLoading && sets && sets.length > 0 && (
        <Card className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Set</TableHead>
                <TableHead>Path</TableHead>
                <TableHead>Questions</TableHead>
                <TableHead>Marks</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sets.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>
                    <p className="font-medium">{s.title_en}</p>
                    {s.set_number && <p className="font-data text-xs text-muted-foreground">Set {s.set_number}</p>}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {[s.categories?.name_en, s.subjects?.name_en, s.topics?.name_en].filter(Boolean).join(" → ")}
                  </TableCell>
                  <TableCell>{s.set_questions[0]?.count ?? 0}</TableCell>
                  <TableCell>{s.total_marks}</TableCell>
                  <TableCell><Badge variant={statusVariant[s.status]}>{s.status}</Badge></TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button asChild size="sm" variant="outlined">
                        <Link href={`/admin/sets/${s.id}`}>Manage</Link>
                      </Button>
                      <Button asChild size="sm" variant="outlined">
                        <Link href={`/admin/sets/${s.id}/play`}>Play</Link>
                      </Button>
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
