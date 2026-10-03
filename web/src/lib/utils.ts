import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Orders strings the way a person would, not the way a DB does: "2.
 *  Tense" sorts before "10. Prepositions" instead of after it. Plain
 *  alphabetical sort reads numbered topic/subject names ("1. X", "2.
 *  Y", ..., "10. Z") as strings, so "10." < "2." lexicographically —
 *  this compares each run of digits numerically and everything else
 *  character-by-character, the same rule file explorers use. */
export function naturalCompare(a: string, b: string): number {
  const re = /(\d+)|(\D+)/g;
  const aParts = a.match(re) ?? [];
  const bParts = b.match(re) ?? [];
  const len = Math.max(aParts.length, bParts.length);
  for (let i = 0; i < len; i++) {
    const x = aParts[i] ?? "";
    const y = bParts[i] ?? "";
    if (x === y) continue;
    const xNum = /^\d+$/.test(x) ? Number(x) : null;
    const yNum = /^\d+$/.test(y) ? Number(y) : null;
    if (xNum !== null && yNum !== null) {
      if (xNum !== yNum) return xNum - yNum;
      continue;
    }
    return x < y ? -1 : 1;
  }
  return 0;
}
