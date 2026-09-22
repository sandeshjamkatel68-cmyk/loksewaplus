// A Nepali (or any Devanagari) character on screen is often several
// JS string units — a base consonant plus a combining matra/virama.
// Diffing by raw string index compares half of one visual character
// against half of another, so a correctly-typed word can show as
// wrong, or a real mistake can land on an invisible combining mark and
// not show at all. Intl.Segmenter's grapheme mode gives us the actual
// visual characters instead, so every comparison and every highlighted
// span lines up with what the person can see on screen.
export function graphemes(str: string): string[] {
  const normalized = str.normalize("NFC");
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
    return Array.from(segmenter.segment(normalized), (s) => s.segment);
  }
  // Fallback for older environments: code points, still better than
  // raw UTF-16 units for anything outside the Basic Multilingual Plane.
  return Array.from(normalized);
}
