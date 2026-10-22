"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { uploadQuestionImage } from "@/lib/upload-question-image";

/** Attach a photo to a question — for anything that can't be
 *  meaningfully described as text or a SHAPE: diagram (an IQ
 *  pattern-grid puzzle, a scanned figure, a diagram from a textbook).
 *  Takes a file via the browse button, or a screenshot/image pasted
 *  straight from the clipboard (Ctrl+V) — the same way Slack or GitHub
 *  accept a pasted screenshot — so an admin can just copy an image out
 *  of a Word doc or any other source and paste it in directly. */
export function QuestionImageField({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (url: string | null) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    if (!file.type.startsWith("image/")) {
      setError("That file isn't an image.");
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const url = await uploadQuestionImage(file);
      onChange(url);
    } catch {
      setError("Upload failed. Try again.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <p className="mb-2 text-sm font-semibold">Image (optional)</p>
      {value ? (
        <div className="flex items-start gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="Question attachment" className="h-28 w-28 rounded-lg border border-border object-cover" />
          <Button type="button" variant="outlined" size="sm" onClick={() => onChange(null)}>
            <X className="size-3.5" /> Remove image
          </Button>
        </div>
      ) : (
        <div
          tabIndex={0}
          onPaste={(e) => {
            const item = Array.from(e.clipboardData.items).find((i) => i.type.startsWith("image/"));
            const file = item?.getAsFile();
            if (file) upload(file);
          }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files?.[0];
            if (file) upload(file);
          }}
          className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border p-5 text-center outline-none focus:border-secondary"
        >
          {uploading ? (
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          ) : (
            <ImagePlus className="size-6 text-muted-foreground" />
          )}
          <p className="text-xs text-muted-foreground">
            Click here and paste (Ctrl+V) a copied image, drop a file, or browse
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) upload(file);
            }}
          />
          <Button type="button" variant="outlined" size="sm" disabled={uploading} onClick={() => fileInputRef.current?.click()}>
            Browse
          </Button>
          {error && <p className="text-xs text-wrong-fg">{error}</p>}
        </div>
      )}
    </div>
  );
}
