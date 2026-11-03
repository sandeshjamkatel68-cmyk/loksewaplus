/** Lets an image sit anywhere within question/option/explanation text,
 *  top, middle, bottom, wherever the admin's cursor was when they
 *  pasted or inserted it, instead of always rendering above the text
 *  the way the legacy image_url column does. A marker right in the
 *  text, same family as the TABLE:/SHAPE: conventions.
 *
 *  Carries the image's real pixel dimensions (|WxH) when known, so the
 *  renderer can reserve exact space for it via CSS aspect-ratio before
 *  it finishes loading — without that, the image pops in at whatever
 *  height it turns out to be and shoves every option/line below it
 *  down, which is exactly the "things move while I'm answering" bug.
 *  Markers from before this existed have no dimensions and just don't
 *  get that reservation (same as |0x0 would, rendering identically to
 *  the old unsized behavior) — they aren't broken, just unreserved. */
const IMAGE_MARKER_RE = /\[\[img:([^\]|]+)(?:\|(\d+)x(\d+))?\]\]/g;

export interface InlineTextSegment {
  type: "text" | "image";
  value: string;
  width?: number;
  height?: number;
}

export function splitInlineImages(text: string): InlineTextSegment[] {
  const segments: InlineTextSegment[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(IMAGE_MARKER_RE)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) segments.push({ type: "text", value: text.slice(lastIndex, idx) });
    const width = match[2] ? Number(match[2]) : undefined;
    const height = match[3] ? Number(match[3]) : undefined;
    segments.push({ type: "image", value: match[1], width, height });
    lastIndex = idx + match[0].length;
  }
  if (lastIndex < text.length) segments.push({ type: "text", value: text.slice(lastIndex) });
  if (segments.length === 0) segments.push({ type: "text", value: "" });
  return segments;
}

/** Inserts an [[img:url|WxH]] marker at a given cursor position, padding
 *  with whitespace/newlines so it doesn't fuse into surrounding words.
 *  Dimensions are optional — omit them to get the old unsized marker. */
export function insertImageMarker(
  text: string,
  cursorPos: number,
  url: string,
  dimensions?: { width: number; height: number },
): { text: string; cursorPos: number } {
  const marker = dimensions ? `[[img:${url}|${dimensions.width}x${dimensions.height}]]` : `[[img:${url}]]`;
  const before = text.slice(0, cursorPos);
  const after = text.slice(cursorPos);
  const leadingPad = before.length > 0 && !/\s$/.test(before) ? "\n" : "";
  const trailingPad = after.length > 0 && !/^\s/.test(after) ? "\n" : "";
  const insertion = leadingPad + marker + trailingPad;
  return { text: before + insertion + after, cursorPos: before.length + insertion.length };
}

/** Reads a File's natural pixel dimensions before upload, so the
 *  marker can carry them. Uses createImageBitmap (decodes the file
 *  directly) rather than a blob: <img> src — the app's CSP img-src
 *  doesn't allow blob: (and shouldn't, that's correct for content
 *  loaded from elsewhere), which silently failed every dimension read
 *  when this used new Image() + URL.createObjectURL. createImageBitmap
 *  isn't governed by img-src at all, so it isn't affected. */
export async function readImageDimensions(file: File): Promise<{ width: number; height: number } | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const dims = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return dims;
  } catch {
    return null;
  }
}
