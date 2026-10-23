/** Lets an image sit anywhere within question/option/explanation text —
 *  top, middle, bottom, wherever the admin's cursor was when they
 *  pasted or inserted it — instead of always rendering above the text
 *  the way the legacy image_url column does. A marker right in the
 *  text, same family as the TABLE:/SHAPE: conventions. */
const IMAGE_MARKER_RE = /\[\[img:([^\]]+)\]\]/g;

export interface InlineTextSegment {
  type: "text" | "image";
  value: string;
}

export function splitInlineImages(text: string): InlineTextSegment[] {
  const segments: InlineTextSegment[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(IMAGE_MARKER_RE)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) segments.push({ type: "text", value: text.slice(lastIndex, idx) });
    segments.push({ type: "image", value: match[1] });
    lastIndex = idx + match[0].length;
  }
  if (lastIndex < text.length) segments.push({ type: "text", value: text.slice(lastIndex) });
  if (segments.length === 0) segments.push({ type: "text", value: "" });
  return segments;
}

/** Inserts an [[img:url]] marker at a given cursor position, padding
 *  with whitespace/newlines so it doesn't fuse into surrounding words. */
export function insertImageMarker(text: string, cursorPos: number, url: string): { text: string; cursorPos: number } {
  const marker = `[[img:${url}]]`;
  const before = text.slice(0, cursorPos);
  const after = text.slice(cursorPos);
  const leadingPad = before.length > 0 && !/\s$/.test(before) ? "\n" : "";
  const trailingPad = after.length > 0 && !/^\s/.test(after) ? "\n" : "";
  const insertion = leadingPad + marker + trailingPad;
  return { text: before + insertion + after, cursorPos: before.length + insertion.length };
}
