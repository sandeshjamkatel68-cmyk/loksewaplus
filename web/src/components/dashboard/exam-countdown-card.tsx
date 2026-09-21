"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarClock, Pencil } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useCurrentProfile } from "@/lib/queries/profile";
import { useStudyPlan } from "@/lib/queries/exam-target";
import { useT } from "@/lib/i18n/language-context";
import { ExamTargetDialog } from "./exam-target-dialog";

export function ExamCountdownCard() {
  const { user, profile } = useCurrentProfile();
  const { language } = useT();
  const { data: plan } = useStudyPlan();
  const [open, setOpen] = useState(false);

  if (!user || !profile) return null;

  if (!profile.target_exam_date || !profile.target_exam_category_id) {
    return (
      <>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex w-full items-center gap-3 rounded-xl border border-dashed border-border bg-card p-4 text-left transition-colors hover:border-secondary/40 hover:bg-muted/40"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary/10 text-secondary-fg">
            <CalendarClock className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Set your exam date</p>
            <p className="text-xs text-muted-foreground">Get a countdown and a daily target to stay on pace.</p>
          </div>
        </button>
        {open && <ExamTargetDialog userId={user.id} initialDate={null} initialCategoryId={null} onClose={() => setOpen(false)} />}
      </>
    );
  }

  const daysLeft = plan?.daysLeft ?? null;
  const categoryName = language === "ne" && plan?.categoryNameNe ? plan.categoryNameNe : plan?.categoryNameEn;
  const overdue = daysLeft !== null && daysLeft < 0;

  return (
    <>
      <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-ink to-[#1b2b47] p-5 text-paper">
        <div className="pointer-events-none absolute -right-8 -top-8 size-32 rounded-full bg-secondary/20 blur-2xl" aria-hidden="true" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-white/10">
              <span className="font-stat text-2xl font-bold leading-none">
                {overdue ? "0" : daysLeft ?? "…"}
              </span>
              <span className="text-[9px] uppercase tracking-wide text-paper/60">days</span>
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{categoryName || "Your exam"}</p>
              <p className="text-xs text-paper/70">
                {overdue
                  ? "Exam date has passed"
                  : plan
                    ? `${plan.remainingSets} of ${plan.totalSets} sets left`
                    : "Loading your plan..."}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Edit exam date"
            onClick={() => setOpen(true)}
            className="shrink-0 rounded-full border border-white/20 p-2 text-paper/80 hover:bg-white/10 hover:text-paper"
          >
            <Pencil className="size-3.5" />
          </button>
        </div>
        {!overdue && plan && plan.remainingSets > 0 && (
          <p className="relative mt-3 rounded-lg bg-white/10 px-3 py-2 text-xs font-medium">
            Finish about <span className="font-stat font-bold">{plan.setsPerDay}</span> set{plan.setsPerDay === 1 ? "" : "s"} a
            day to cover everything before your exam.{" "}
            <Link href="/app/categories" className="underline hover:no-underline">Start now →</Link>
          </p>
        )}
      </Card>
      {open && (
        <ExamTargetDialog
          userId={user.id}
          initialDate={profile.target_exam_date}
          initialCategoryId={profile.target_exam_category_id}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
