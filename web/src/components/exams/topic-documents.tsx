"use client";

import { useState } from "react";
import { FileText, KeyRound, Loader2, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { PdfViewer } from "@/components/exams/pdf-viewer";
import { useTopicDocuments, useUnlockTopicDocument, type TopicDocument } from "@/lib/queries/taxonomy";

function DocumentViewer({ title, url, onClose }: { title: string; url: string; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        showClose={false}
        className="!inset-0 !top-0 !left-0 !h-dvh !w-screen !max-w-none !max-h-none !translate-x-0 !translate-y-0 !rounded-none !p-0 flex flex-col"
      >
        <div className="flex items-center justify-between border-b border-border bg-card p-3">
          <p className="truncate pr-2 text-sm font-semibold">{title}</p>
          <button
            onClick={onClose}
            className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-background text-foreground hover:bg-muted"
          >
            <X className="size-5" strokeWidth={2.5} />
          </button>
        </div>
        <PdfViewer url={url} />
      </DialogContent>
    </Dialog>
  );
}

function PinPrompt({ doc, onUnlocked, onClose }: { doc: TopicDocument; onUnlocked: (url: string) => void; onClose: () => void }) {
  const unlock = useUnlockTopicDocument();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    try {
      const url = await unlock.mutateAsync({ documentId: doc.id, pin: doc.has_pin ? pin : null });
      onUnlocked(url);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{doc.title_en}</DialogTitle>
          <DialogDescription>Enter the 4-digit PIN to open this document.</DialogDescription>
        </DialogHeader>
        <Input
          placeholder="••••"
          inputMode="numeric"
          maxLength={4}
          autoFocus
          className="text-center font-data text-lg tracking-[0.5em]"
          value={pin}
          onChange={(e) => {
            setPin(e.target.value.replace(/\D/g, "").slice(0, 4));
            setError(null);
          }}
          onKeyDown={(e) => e.key === "Enter" && pin.length === 4 && submit()}
        />
        {error && <p className="text-xs text-wrong-fg">{error}</p>}
        <Button className="w-full" disabled={pin.length !== 4 || unlock.isPending} onClick={submit}>
          {unlock.isPending && <Loader2 className="size-4 animate-spin" />} Unlock
        </Button>
      </DialogContent>
    </Dialog>
  );
}

/** A topic's own PDF documents — syllabus-style reading material, not
 *  question sets. Shown alongside sets/sub-topics, never replacing
 *  them. A document with a PIN prompts for it before ever requesting a
 *  signed URL; one without opens straight into the viewer. */
export function TopicDocuments({ topicId }: { topicId: string | undefined }) {
  const { data: docs } = useTopicDocuments(topicId);
  const unlock = useUnlockTopicDocument();
  const [pinDoc, setPinDoc] = useState<TopicDocument | null>(null);
  const [viewer, setViewer] = useState<{ title: string; url: string } | null>(null);
  const [opening, setOpeningId] = useState<string | null>(null);

  async function openDoc(doc: TopicDocument) {
    if (doc.has_pin) {
      setPinDoc(doc);
      return;
    }
    setOpeningId(doc.id);
    try {
      const url = await unlock.mutateAsync({ documentId: doc.id, pin: null });
      setViewer({ title: doc.title_en, url });
    } finally {
      setOpeningId(null);
    }
  }

  if (!docs || docs.length === 0) return null;

  return (
    <div>
      <p className="mb-3 text-sm font-semibold text-muted-foreground">Documents</p>
      <div className="stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {docs.map((d) => (
          <Card
            key={d.id}
            onClick={() => openDoc(d)}
            className="group flex cursor-pointer items-center gap-3 p-4 transition-all hover:-translate-y-0.5 hover:border-secondary/30 hover:shadow-md"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary/10 text-secondary-fg">
              {opening === d.id ? <Loader2 className="size-4 animate-spin" /> : <FileText className="size-4" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{d.title_en}</p>
              <p className="lang-ne truncate text-xs text-muted-foreground">{d.title_ne}</p>
            </div>
            {d.has_pin && <KeyRound className="size-3.5 shrink-0 text-muted-foreground" />}
          </Card>
        ))}
      </div>

      {pinDoc && (
        <PinPrompt
          doc={pinDoc}
          onClose={() => setPinDoc(null)}
          onUnlocked={(url) => {
            setViewer({ title: pinDoc.title_en, url });
            setPinDoc(null);
          }}
        />
      )}
      {viewer && <DocumentViewer title={viewer.title} url={viewer.url} onClose={() => setViewer(null)} />}
    </div>
  );
}
