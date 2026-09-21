"use client";

import { Mail, MessageCircleQuestion, ShieldAlert, UploadCloud } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";

const FAQ = [
  {
    icon: UploadCloud,
    q: "How do I bulk-import questions?",
    a: "Go to Questions → Import CSV. Download the template for the exact column format, map your file's columns on step 2, fix any rows flagged in the validation step, then commit. Imported rows land with whichever status your CSV specifies.",
  },
  {
    icon: ShieldAlert,
    q: "Who can publish a question?",
    a: "Staff can create and edit drafts, but only a reviewer or admin can move a question to Published. Every question also needs both English and Nepali text (and every option) filled in before it's eligible.",
  },
  {
    icon: MessageCircleQuestion,
    q: "A student reported a wrong answer or typo. What do I do?",
    a: "Open the question from Questions, correct it, and re-submit for review if it was already published. Every edit and status change is recorded in Audit Logs so you can always see who changed what.",
  },
];

export default function AdminHelpPage() {
  return (
    <AdminShell title="Help Center">
      <div className="grid min-w-0 gap-5 lg:grid-cols-[1fr_280px]">
        <div className="min-w-0 space-y-3">
          {FAQ.map(({ icon: Icon, q, a }) => (
            <Card key={q} className="p-5">
              <div className="mb-2 flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary/10 text-secondary-fg">
                  <Icon className="size-4.5" />
                </span>
                <p className="pt-1.5 text-sm font-semibold">{q}</p>
              </div>
              <p className="ml-12 text-sm text-muted-foreground">{a}</p>
            </Card>
          ))}
        </div>

        <Card className="h-fit p-5">
          <div className="mb-2 flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-lg bg-flag/10 text-flag-fg">
              <Mail className="size-4.5" />
            </span>
            <p className="text-sm font-semibold">Still need help?</p>
          </div>
          <p className="text-sm text-muted-foreground">
            For technical issues or access requests, reach out to the platform administrator directly.
          </p>
          <a href="mailto:support@loksewaplus.app" className="mt-3 inline-block text-sm font-medium text-secondary-fg">
            support@loksewaplus.app
          </a>
        </Card>
      </div>
    </AdminShell>
  );
}
