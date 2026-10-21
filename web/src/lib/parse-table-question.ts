/**
 * Data-interpretation questions (a table of numbers, then one or more
 * questions about it — the Loksewa/UPSC-style "study the table and
 * answer" format) get authored as plain text in the existing
 * body_en/body_ne CSV columns, same trick as passages: a TABLE:/
 * QUESTION: marker pair (or Devanagari तालिका:/प्रश्न:), with a
 * standard GFM pipe-table in between. No new import field, no DB
 * change — admin pastes the table straight into the cell.
 *
 * Example:
 *   TABLE:
 *   | Year | Imports | Exports |
 *   |------|---------|---------|
 *   | 1995 | 0.65    | 1.0     |
 *   | 1996 | 0.85    | 1.0     |
 *   QUESTION:
 *   In which year were imports minimum proportionate to exports?
 */

const MARKERS = [
  { table: "TABLE:", question: "QUESTION:" },
  { table: "तालिका:", question: "प्रश्न:" },
];

// A pipe-table separator row, e.g. "|------|:---:|---|" or "---|---".
const SEPARATOR_RE = /^\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?$/;

export interface ParsedTableQuestion {
  intro: string;
  headers: string[];
  rows: string[][];
  question: string;
}

function splitRow(line: string): string[] {
  // Strip one optional leading/trailing pipe, then split on the rest —
  // tolerates both "| a | b |" and "a | b" shapes.
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((cell) => cell.trim());
}

export function parseTableQuestion(text: string): ParsedTableQuestion | null {
  for (const { table: tMarker, question: qMarker } of MARKERS) {
    const tIdx = text.indexOf(tMarker);
    const qIdx = text.indexOf(qMarker, tIdx + tMarker.length);
    if (tIdx === -1 || qIdx === -1) continue;

    const intro = text.slice(0, tIdx).trim();
    const tableBlock = text.slice(tIdx + tMarker.length, qIdx).trim();
    const question = text.slice(qIdx + qMarker.length).trim();
    if (!tableBlock || !question) continue;

    const lines = tableBlock.split("\n").map((l) => l.trim()).filter(Boolean);
    // Needs at least a header row, a separator row, and one data row.
    if (lines.length < 3) continue;
    if (!lines[0].includes("|") || !SEPARATOR_RE.test(lines[1])) continue;

    const headers = splitRow(lines[0]);
    const rows = lines.slice(2).map(splitRow);
    if (headers.length < 2 || rows.some((r) => r.length !== headers.length)) continue;

    return { intro, headers, rows, question };
  }
  return null;
}
