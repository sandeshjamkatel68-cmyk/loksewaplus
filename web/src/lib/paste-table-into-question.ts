/** Detects a pasted table (copied from Word, Excel, or Google Sheets —
 *  all of which put tab-separated cells / newline-separated rows on the
 *  plain-text clipboard) and converts it straight into the TABLE:/
 *  QUESTION: convention parse-table-question.ts looks for, so an admin
 *  can paste a table directly into the question textarea instead of
 *  retyping it by hand into the marker syntax. */

export interface PastedTable {
  headers: string[];
  rows: string[][];
}

export function parsePastedTable(text: string): PastedTable | null {
  const lines = text.replace(/\r/g, "").split("\n").filter((l) => l.trim().length > 0);
  if (lines.length < 2) return null;

  const rowsRaw = lines.map((l) => l.split("\t").map((c) => c.trim()));
  const colCount = rowsRaw[0].length;
  if (colCount < 2) return null;
  if (!rowsRaw.every((r) => r.length === colCount)) return null;

  const [headers, ...rows] = rowsRaw;
  return { headers, rows };
}

export function buildTableQuestionText(table: PastedTable, lang: "en" | "ne"): string {
  const tableMarker = lang === "ne" ? "तालिका:" : "TABLE:";
  const questionMarker = lang === "ne" ? "प्रश्न:" : "QUESTION:";
  const questionPlaceholder =
    lang === "ne" ? "तालिकासँग सम्बन्धित प्रश्न यहाँ लेख्नुहोस्।" : "Your question about the table goes here.";

  const headerLine = `| ${table.headers.join(" | ")} |`;
  const sepLine = `|${table.headers.map(() => "------").join("|")}|`;
  const rowLines = table.rows.map((r) => `| ${r.join(" | ")} |`);

  return [tableMarker, headerLine, sepLine, ...rowLines, questionMarker, questionPlaceholder].join("\n");
}
