/**
 * Reading-comprehension questions get imported as one run-on string,
 * which then rendered as one solid bold paragraph, burying the actual
 * question inside the passage. Two shapes show up across different
 * import batches:
 *  - Explicit markers: "Read the passage... PASSAGE: <text> QUESTION: <text>"
 *  - No markers, just structure: "Read the following passage and
 *    answer the question(s)...\n<passage paragraph(s)>\n\n<question>"
 *    — an instruction line, the passage, a blank line, then the
 *    question on its own.
 * This splits either shape out so the passage can be shown as reading
 * material and the question kept short and prominent. Returns null
 * for anything that doesn't match, so normal questions are unaffected.
 */

const MARKERS = [
  { passage: "PASSAGE:", question: "QUESTION:" },
  { passage: "अनुच्छेद:", question: "प्रश्न:" },
];

const INSTRUCTION_HINT = /^(read (the )?(following )?passage|अनुच्छेद)/i;

export interface ParsedPassageQuestion {
  intro: string;
  passage: string;
  question: string;
}

export function parsePassageQuestion(text: string): ParsedPassageQuestion | null {
  for (const { passage: pMarker, question: qMarker } of MARKERS) {
    const pIdx = text.indexOf(pMarker);
    const qIdx = text.indexOf(qMarker);
    if (pIdx === -1 || qIdx === -1 || qIdx <= pIdx) continue;

    const intro = text.slice(0, pIdx).trim();
    const passage = text.slice(pIdx + pMarker.length, qIdx).trim();
    const question = text.slice(qIdx + qMarker.length).trim();
    if (!passage || !question) continue;

    return { intro, passage, question };
  }

  // No explicit markers — fall back to the blank-line shape: everything
  // before the last blank line is instruction+passage, the question is
  // the final line(s) on their own after it.
  const parts = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (parts.length !== 2) return null;

  const [block, question] = parts;
  if (!question) return null;

  const newlineIdx = block.indexOf("\n");
  if (newlineIdx === -1) return null;
  const firstLine = block.slice(0, newlineIdx).trim();
  const rest = block.slice(newlineIdx + 1).trim();
  if (!rest) return null;

  if (INSTRUCTION_HINT.test(firstLine)) {
    return { intro: firstLine, passage: rest, question };
  }
  return { intro: "", passage: block, question };
}
