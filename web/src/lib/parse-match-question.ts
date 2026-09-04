/**
 * Question banks store "match the pairs" questions as free text, and
 * different CSV batches wrote that text in different shapes — some one
 * pair per line ("a) X — 1. Y", "क) X -- अ. Y"), some as comma-separated
 * "Group 1: a) ..., b) ..." lists, some without any dash separator at
 * all. Trying to force every shape into a table risks mangling the ones
 * we can't confidently parse, so this only recognizes the clean
 * one-pair-per-line shape (English or Devanagari markers) and returns
 * null for everything else — callers fall back to plain text.
 */

const DASH_SPLIT = /\s(?:—|–|-{2,3})\s/;
const MATCH_HINT = /match|जोडा/i;

export interface ParsedMatchQuestion {
  intro: string[];
  pairs: { left: string; right: string }[];
}

export function parseMatchQuestion(text: string): ParsedMatchQuestion | null {
  if (!MATCH_HINT.test(text)) return null;

  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines.length < 3) return null;

  const intro: string[] = [];
  const pairs: { left: string; right: string }[] = [];
  for (const line of lines) {
    const parts = line.split(DASH_SPLIT);
    if (parts.length === 2 && parts[0].trim() && parts[1].trim()) {
      pairs.push({ left: parts[0].trim(), right: parts[1].trim() });
    } else if (pairs.length === 0) {
      // Only collect as intro before the pairs start — a non-matching
      // line once pairs are underway means this text doesn't fit the
      // clean per-line shape, so bail out to plain-text rendering.
      intro.push(line);
    } else {
      return null;
    }
  }

  if (pairs.length < 2) return null;
  return { intro, pairs };
}
