"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdminCategories, useAdminLevels, useAdminSubjectsByCategory, useAdminTopics, useCreateLevel } from "@/lib/queries/admin/taxonomy";
import { useCreateSet } from "@/lib/queries/admin/sets";

export default function NewSetPage() {
  const router = useRouter();
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [levelId, setLevelId] = useState<string | undefined>();
  const [subjectId, setSubjectId] = useState<string | undefined>();
  const [topicId, setTopicId] = useState<string | undefined>();
  const [setNumber, setSetNumber] = useState("1");
  const [titleEn, setTitleEn] = useState("");
  const [titleNe, setTitleNe] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("20");
  const [passPercentage, setPassPercentage] = useState("40");
  const [mode, setMode] = useState<"practice" | "mock" | "daily">("practice");
  const [access, setAccess] = useState<"free" | "premium">("free");
  const [examYear, setExamYear] = useState("");
  const [examBody, setExamBody] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { data: categories } = useAdminCategories();
  const { data: levels } = useAdminLevels(categoryId);
  const { data: subjects } = useAdminSubjectsByCategory(categoryId);
  const { data: topics } = useAdminTopics(subjectId);
  const createSet = useCreateSet();
  const createLevel = useCreateLevel();

  // No separate "Level" step in this form — a category only ever gets
  // one hidden "General" level, auto-picked (or auto-created the first
  // time a category is used). Same convention as the question forms
  // and the CSV importer.
  useEffect(() => {
    if (!categoryId || levelId) return;
    if (levels === undefined) return; // still loading
    if (levels.length > 0) {
      setLevelId(levels[0].id);
    } else if (!createLevel.isPending) {
      createLevel.mutate(
        { categoryId, nameEn: "General", nameNe: "General", slug: "general" },
        { onSuccess: (level) => setLevelId(level.id) },
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryId, levels, levelId]);

  async function submit() {
    setError(null);
    if (!categoryId || !levelId || !subjectId) {
      setError("Select a category, level, and subject.");
      return;
    }
    if (!titleEn.trim() || !titleNe.trim()) {
      setError("Enter a title in both languages.");
      return;
    }
    try {
      const set = await createSet.mutateAsync({
        titleEn,
        titleNe,
        categoryId,
        levelId,
        subjectId,
        topicId: topicId ?? null,
        setNumber,
        descriptionEn: "",
        descriptionNe: "",
        durationSeconds: (Number(durationMinutes) || 0) * 60,
        passPercentage: Number(passPercentage) || 40,
        mode,
        access,
        examYear: examYear.trim() ? Number(examYear) : null,
        examBody: examBody.trim(),
      });
      router.push(`/admin/sets/${set.id}`);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <AdminShell title="New set">
      <Card className="max-w-xl space-y-4 p-5">
        <div>
          <p className="mb-1.5 text-sm font-semibold">Path</p>
          <div className="grid grid-cols-3 gap-2">
            <select
              className="rounded-lg border border-input bg-surface px-3 py-2 text-sm"
              value={categoryId ?? ""}
              onChange={(e) => { setCategoryId(e.target.value || undefined); setLevelId(undefined); setSubjectId(undefined); setTopicId(undefined); }}
            >
              <option value="">Category...</option>
              {categories?.map((c) => <option key={c.id} value={c.id}>{c.name_en}</option>)}
            </select>
            <select
              className="rounded-lg border border-input bg-surface px-3 py-2 text-sm disabled:opacity-50"
              value={subjectId ?? ""}
              disabled={!categoryId}
              onChange={(e) => { setSubjectId(e.target.value || undefined); setTopicId(undefined); }}
            >
              <option value="">Subject...</option>
              {subjects?.map((s) => <option key={s.id} value={s.id}>{s.name_en}</option>)}
            </select>
            <select
              className="rounded-lg border border-input bg-surface px-3 py-2 text-sm disabled:opacity-50"
              value={topicId ?? ""}
              disabled={!subjectId}
              onChange={(e) => setTopicId(e.target.value || undefined)}
            >
              <option value="">Topic (optional)...</option>
              {topics?.map((t) => (
                <option key={t.id} value={t.id}>
                  {"  ".repeat(t.depth)}
                  {t.depth > 0 ? "↳ " : ""}
                  {t.name_en}
                </option>
              ))}
            </select>
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Topic is optional, set it to group this set with other sets under the same topic (e.g. "Set 1", "Set 2" per topic instead of per subject).
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="mb-1.5 text-sm font-semibold">Title (English)</p>
            <Input placeholder="Set 1" value={titleEn} onChange={(e) => setTitleEn(e.target.value)} />
          </div>
          <div>
            <p className="mb-1.5 text-sm font-semibold">Title (नेपाली)</p>
            <Input placeholder="सेट १" className="lang-ne" value={titleNe} onChange={(e) => setTitleNe(e.target.value)} />
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-sm font-semibold">Set number</p>
          <Input placeholder="1, 1.1, 2..." value={setNumber} onChange={(e) => setSetNumber(e.target.value)} />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <p className="mb-1.5 text-sm font-semibold">Duration (min)</p>
            <Input type="number" min="0" value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} />
          </div>
          <div>
            <p className="mb-1.5 text-sm font-semibold">Pass %</p>
            <Input type="number" min="0" max="100" value={passPercentage} onChange={(e) => setPassPercentage(e.target.value)} />
          </div>
          <div>
            <p className="mb-1.5 text-sm font-semibold">Access</p>
            <div className="flex gap-1 rounded-lg border border-border p-1">
              {(["free", "premium"] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAccess(a)}
                  className={`flex-1 rounded-md py-1.5 text-sm capitalize ${access === a ? "bg-ink text-paper" : "text-muted-foreground"}`}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-sm font-semibold">Mode</p>
          <div className="flex gap-1 rounded-lg border border-border p-1">
            {(["practice", "mock", "daily"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`flex-1 rounded-md py-1.5 text-sm capitalize ${mode === m ? "bg-ink text-paper" : "text-muted-foreground"}`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-sm font-semibold">Past exam paper (optional)</p>
          <div className="grid grid-cols-2 gap-3">
            <Input
              placeholder="Exam body, e.g. Kharidar"
              value={examBody}
              onChange={(e) => setExamBody(e.target.value)}
            />
            <Input
              type="number"
              placeholder="Exam year, e.g. 2079"
              value={examYear}
              onChange={(e) => setExamYear(e.target.value)}
            />
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Fill both to list this set on /app/past-papers as a real past exam paper. Leave blank for a regular practice set.
          </p>
        </div>

        {error && <p className="text-sm text-wrong-fg">{error}</p>}

        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => router.push("/admin/sets")}>Cancel</Button>
          <Button onClick={submit} disabled={createSet.isPending}>
            {createSet.isPending && <Loader2 className="size-4 animate-spin" />} Create set
          </Button>
        </div>
      </Card>
    </AdminShell>
  );
}
