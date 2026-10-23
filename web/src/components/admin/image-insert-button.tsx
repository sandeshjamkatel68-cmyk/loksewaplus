"use client";

import { ImagePlus, Loader2 } from "lucide-react";

/** Small "Insert image" control next to a question-text textarea label.
 *  Browsing a file here uploads it and hands the File back to the
 *  caller, which inserts it as an [[img:url]] marker at that
 *  textarea's last-known cursor position — same destination paste
 *  reaches, just via a button for admins who'd rather browse. */
export function ImageInsertButton({ uploading, onInsert }: { uploading: boolean; onInsert: (file: File) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-1 text-xs font-medium text-secondary-fg hover:underline">
      {uploading ? <Loader2 className="size-3.5 animate-spin" /> : <ImagePlus className="size-3.5" />}
      {uploading ? "Uploading..." : "Insert image"}
      <input
        type="file"
        accept="image/*"
        className="hidden"
        disabled={uploading}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onInsert(file);
          e.target.value = "";
        }}
      />
    </label>
  );
}
