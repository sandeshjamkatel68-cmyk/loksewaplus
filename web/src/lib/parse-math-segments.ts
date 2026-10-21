/**
 * Splits question/option/explanation text into plain-text and
 * LaTeX-math segments, so MathText can render the math parts with
 * KaTeX and leave everything else as plain text. Same role as
 * parse-passage-question.ts etc. for their own special shapes, except
 * this one applies everywhere (any text can contain inline math), not
 * just to one dedicated question type.
 *
 * Convention: $$...$$ for display (own centered line, bigger), $...$
 * for inline math — the same delimiters used by Overleaf, GitHub, and
 * most quiz-authoring tools, so it's what anyone pasting in exam
 * content already expects. A block is only treated as math if its
 * content doesn't start/end with whitespace and doesn't span a blank
 * line — keeps a stray "$20 and $30" in normal prose from accidentally
 * being swallowed as one bogus expression.
 */

export type MathSegment = { type: "text"; value: string } | { type: "math"; value: string; display: boolean };

const BLOCK_RE = /\$\$([^\s][\s\S]*?[^\s]|\S)\$\$/g;
const INLINE_RE = /\$([^\s$\n][^$\n]*?[^\s$]|[^\s$])\$/g;

export function parseMathSegments(text: string): MathSegment[] {
  if (!text.includes("$")) return [{ type: "text", value: text }];

  const segments: MathSegment[] = [];
  let lastIndex = 0;
  BLOCK_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = BLOCK_RE.exec(text))) {
    if (match.index > lastIndex) {
      segments.push(...splitInline(text.slice(lastIndex, match.index)));
    }
    segments.push({ type: "math", value: match[1], display: true });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    segments.push(...splitInline(text.slice(lastIndex)));
  }
  return segments;
}

function splitInline(text: string): MathSegment[] {
  if (!text.includes("$")) return text ? [{ type: "text", value: text }] : [];

  const segments: MathSegment[] = [];
  let lastIndex = 0;
  INLINE_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = INLINE_RE.exec(text))) {
    if (match.index > lastIndex) {
      segments.push({ type: "text", value: text.slice(lastIndex, match.index) });
    }
    segments.push({ type: "math", value: match[1], display: false });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    segments.push({ type: "text", value: text.slice(lastIndex) });
  }
  return segments;
}
