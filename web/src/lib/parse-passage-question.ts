/**
 * Reading-comprehension questions get imported as one run-on string —
 * "Read the passage... PASSAGE: <text> QUESTION: <text>" — which then
 * rendered as one solid bold paragraph, burying the actual question
 * inside the passage. This splits that shape out so the passage can be
 * shown as reading material and the question kept short and prominent.
 * Returns null for anything that doesn't match, so normal questions are
 * unaffected.
 */

const MARKERS = [
  { passage: "PASSAGE:", question: "QUESTION:" },
  { passage: "अनुच्छेद:", question: "प्रश्न:" },
];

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
  return null;
}
