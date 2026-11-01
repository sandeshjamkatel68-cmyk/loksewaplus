/**
 * Some "which sentence is correct" style questions embed the candidate
 * sentences right inside the question stem, e.g. "Which one of the
 * following is correct? (A) ... (B) ... (C) ... (D) ...", which then
 * renders as one dense bold paragraph, the four candidates running
 * into each other with no visual break. This pulls the (A)/(B)/(C)/(D)
 * (or Devanagari (क)/(ख)/(ग)/(घ)) candidates out into a short list, so
 * they read the same way the actual answer options below them do.
 * Returns null for anything that doesn't match, so normal questions
 * (including the real answer options, which use a different marker
 * shape) are unaffected.
 */

const LETTER_MARKER = /\(([A-Ea-eक-घ])\)\s*/g;

export interface ParsedLetteredQuestion {
  intro: string;
  items: { label: string; text: string }[];
}

export function parseLetteredQuestion(text: string): ParsedLetteredQuestion | null {
  const matches = [...text.matchAll(LETTER_MARKER)];
  if (matches.length < 3) return null;

  const intro = text.slice(0, matches[0].index).trim();
  if (!intro) return null;

  const items: { label: string; text: string }[] = [];
  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index! + matches[i][0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index! : text.length;
    const itemText = text.slice(start, end).trim();
    if (!itemText) return null;
    items.push({ label: matches[i][1].toUpperCase(), text: itemText });
  }

  return { intro, items };
}
