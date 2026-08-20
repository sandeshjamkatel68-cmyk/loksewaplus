"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdminCategories, useAdminLevels, useAdminSubjects } from "@/lib/queries/admin/taxonomy";
import { useCreateSet } from "@/lib/queries/admin/sets";

export default function NewSetPage() {
  const router = useRouter();
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [levelId, setLevelId] = useState<string | undefined>();
  const [subjectId, setSubjectId] = useState<string | undefined>();
  const [setNumber, setSetNumber] = useState("1");
  const [titleEn, setTitleEn] = useState("");
  const [titleNe, setTitleNe] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("20");
  const [passPercentage, setPassPercentage] = useState("40");
  const [mode, setMode] = useState<"practice" | "mock" | "daily">("practice");
  const [access, setAccess] = useState<"free" | "premium">("free");
  const [error, setError] = useState<string | null>(null);

  const { data: categories } = useAdminCategories();
  const { data: levels } = useAdminLevels(categoryId);
  const { data: subjects } = useAdminSubjects(levelId);
  const createSet = useCreateSet();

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
        setNumber,
        descriptionEn: "",
        descriptionNe: "",
        durationSeconds: (Number(durationMinutes) || 0) * 60,
        passPercentage: Number(passPercentage) || 40,
        mode,
        access,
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
              onChange={(e) => { setCategoryId(e.target.value || undefined); setLevelId(undefined); setSubjectId(undefined); }}
            >
              <option value="">Category...</option>
              {categories?.map((c) => <option key={c.id} value={c.id}>{c.name_en}</option>)}
            </select>
            <select
              className="rounded-lg border border-input bg-surface px-3 py-2 text-sm disabled:opacity-50"
              value={levelId ?? ""}
              disabled={!categoryId}
              onChange={(e) => { setLevelId(e.target.value || undefined); setSubjectId(undefined); }}
            >
              <option value="">Level...</option>
              {levels?.map((l) => <option key={l.id} value={l.id}>{l.name_en}</option>)}
            </select>
            <select
              className="rounded-lg border border-input bg-surface px-3 py-2 text-sm disabled:opacity-50"
              value={subjectId ?? ""}
              disabled={!levelId}
              onChange={(e) => setSubjectId(e.target.value || undefined)}
            >
              <option value="">Subject...</option>
              {subjects?.map((s) => <option key={s.id} value={s.id}>{s.name_en}</option>)}
            </select>
          </div>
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

        {error && <p className="text-sm text-wrong">{error}</p>}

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
