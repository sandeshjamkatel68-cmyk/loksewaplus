"use client";

import { useState } from "react";
import { CalendarClock, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCategories } from "@/lib/queries/taxonomy";
import { useUpdateExamTarget } from "@/lib/queries/exam-target";
import { cn } from "@/lib/utils";

export function ExamTargetDialog({
  userId,
  initialDate,
  initialCategoryId,
  onClose,
}: {
  userId: string;
  initialDate: string | null;
  initialCategoryId: string | null;
  onClose: () => void;
}) {
  const { data: categories } = useCategories();
  const updateExamTarget = useUpdateExamTarget();
  const [date, setDate] = useState(initialDate ?? "");
  const [categoryId, setCategoryId] = useState<string | null>(initialCategoryId);

  const canSave = date.length > 0 && !!categoryId;

  function save() {
    if (!canSave) return;
    updateExamTarget.mutate({ userId, examDate: date, categoryId }, { onSuccess: onClose });
  }

  function clear() {
    updateExamTarget.mutate({ userId, examDate: null, categoryId: null }, { onSuccess: onClose });
  }

  return (
    <Dialog open onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarClock className="size-5 text-secondary-fg" /> Set your exam date
          </DialogTitle>
          <DialogDescription>
            Your dashboard will show a countdown and how many sets you need to finish per day to be ready in time.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5">
          <label htmlFor="exam-date" className="text-sm font-medium">Exam date</label>
          <Input id="exam-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>

        <div className="space-y-1.5">
          <p className="text-sm font-medium">Which exam?</p>
          <div className="max-h-56 space-y-1 overflow-y-auto">
            {categories?.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryId(cat.id)}
                className={cn(
                  "flex w-full items-center rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors",
                  categoryId === cat.id ? "bg-secondary text-secondary-foreground" : "hover:bg-muted",
                )}
              >
                {cat.name_en}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2">
          {initialDate ? (
            <Button variant="ghost" size="sm" onClick={clear} disabled={updateExamTarget.isPending}>
              Remove
            </Button>
          ) : (
            <Button variant="ghost" size="sm" onClick={onClose} disabled={updateExamTarget.isPending}>
              Cancel
            </Button>
          )}
          <Button size="sm" disabled={!canSave || updateExamTarget.isPending} onClick={save}>
            {updateExamTarget.isPending && <Loader2 className="size-3.5 animate-spin" />}
            Save
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
