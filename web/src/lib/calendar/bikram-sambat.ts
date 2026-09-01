/**
 * Bikram Sambat <-> Julian Day Number engine.
 *
 * Architecture: BS date -> JDN (universal day count) -> Gregorian date (or
 * vice versa), matching the brief's "Input Calendar -> Universal Day Number
 * -> Target Calendar" model. Weekday is derived from the same JDN, so it's
 * always consistent with whichever calendar produced it.
 *
 * Two result tiers, always labeled explicitly — never silently blended:
 *  - "verified": year falls in BS_VERIFIED_MIN_YEAR..BS_VERIFIED_MAX_YEAR
 *    (1978-2099 BS / ~1921-2043 AD), using Nepal's officially published
 *    per-year month lengths (bikram-sambat-data.ts).
 *  - "extrapolated": outside that range. Bikram Sambat month lengths are
 *    fixed by an annual government calendar committee, not a closed-form
 *    rule, so no algorithm can reproduce them exactly for years that
 *    haven't been officially published yet (or predate the digitized
 *    table). We approximate using the mean year length measured from the
 *    verified table and a typical (modal) month-length pattern, anchored
 *    at the nearest verified year boundary so the approximation doesn't
 *    drift year over year. This is clearly flagged in the UI/API rather
 *    than presented as exact.
 */
import { gregorianToJdn } from "./julian-day";
import {
  BS_EPOCH_GREGORIAN,
  BS_EPOCH_YEAR,
  BS_MONTH_DATA,
  BS_TYPICAL_MONTH_PATTERN,
  BS_VERIFIED_MAX_YEAR,
  BS_VERIFIED_MIN_YEAR,
} from "./bikram-sambat-data";

export type ConversionStatus = "verified" | "extrapolated";

export type BsDate = { year: number; month: number; day: number };

const EPOCH_JDN = gregorianToJdn(
  BS_EPOCH_GREGORIAN.year,
  BS_EPOCH_GREGORIAN.month,
  BS_EPOCH_GREGORIAN.day
);

function yearLength(year: number): number {
  return BS_MONTH_DATA[year].reduce((a, b) => a + b, 0);
}

// JDN of 1 Baishakh for every verified year, precomputed once.
const VERIFIED_YEAR_START_JDN: Record<number, number> = {};
{
  let jdn = EPOCH_JDN;
  for (let y = BS_EPOCH_YEAR; y <= BS_VERIFIED_MAX_YEAR; y++) {
    VERIFIED_YEAR_START_JDN[y] = jdn;
    jdn += yearLength(y);
  }
}
// JDN of 1 Baishakh, one year past the last verified year (i.e. BS_VERIFIED_MAX_YEAR + 1).
const FUTURE_BOUNDARY_JDN =
  VERIFIED_YEAR_START_JDN[BS_VERIFIED_MAX_YEAR] + yearLength(BS_VERIFIED_MAX_YEAR);
const FUTURE_BOUNDARY_YEAR = BS_VERIFIED_MAX_YEAR + 1;
const PAST_BOUNDARY_JDN = VERIFIED_YEAR_START_JDN[BS_VERIFIED_MIN_YEAR];
const PAST_BOUNDARY_YEAR = BS_VERIFIED_MIN_YEAR;

// Mean year length measured directly from the verified table (not assumed).
const MEAN_YEAR_LENGTH =
  (FUTURE_BOUNDARY_JDN - PAST_BOUNDARY_JDN) / (FUTURE_BOUNDARY_YEAR - PAST_BOUNDARY_YEAR);

function isVerifiedYear(year: number): boolean {
  return year >= BS_VERIFIED_MIN_YEAR && year <= BS_VERIFIED_MAX_YEAR;
}

/** JDN of 1 Baishakh for any year, verified or extrapolated, plus that year's total length. */
function yearStartJdn(year: number): { startJdn: number; status: ConversionStatus } {
  if (isVerifiedYear(year)) {
    return { startJdn: VERIFIED_YEAR_START_JDN[year], status: "verified" };
  }
  if (year > BS_VERIFIED_MAX_YEAR) {
    const offset = Math.round((year - FUTURE_BOUNDARY_YEAR) * MEAN_YEAR_LENGTH);
    return { startJdn: FUTURE_BOUNDARY_JDN + offset, status: "extrapolated" };
  }
  const offset = Math.round((PAST_BOUNDARY_YEAR - year) * MEAN_YEAR_LENGTH);
  return { startJdn: PAST_BOUNDARY_JDN - offset, status: "extrapolated" };
}

/** Month lengths for a given (possibly extrapolated) year, summing exactly to that year's real length. */
function monthLengthsForYear(year: number): number[] {
  if (isVerifiedYear(year)) return BS_MONTH_DATA[year];
  const { startJdn } = yearStartJdn(year);
  const { startJdn: nextStartJdn } = yearStartJdn(year + 1);
  const actualLength = nextStartJdn - startJdn;
  const typicalTotal = BS_TYPICAL_MONTH_PATTERN.reduce((a, b) => a + b, 0);
  const diff = actualLength - typicalTotal;
  // Typical pattern already sums to 365; absorb any +/-1 day drift into Chaitra (the last month).
  const pattern = [...BS_TYPICAL_MONTH_PATTERN];
  pattern[11] += diff;
  return pattern;
}

export function isValidBsDate(year: number, month: number, day: number): boolean {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (month < 1 || month > 12) return false;
  const lengths = monthLengthsForYear(year);
  return day >= 1 && day <= lengths[month - 1];
}

export function bsToJdn(
  year: number,
  month: number,
  day: number
): { jdn: number; status: ConversionStatus } {
  if (!isValidBsDate(year, month, day)) {
    throw new Error(`Invalid Bikram Sambat date: ${year}-${month}-${day}`);
  }
  const { startJdn, status } = yearStartJdn(year);
  const lengths = monthLengthsForYear(year);
  let jdn = startJdn;
  for (let m = 0; m < month - 1; m++) jdn += lengths[m];
  jdn += day - 1;
  return { jdn, status };
}

export function jdnToBs(jdn: number): { date: BsDate; status: ConversionStatus } {
  // Estimate the year via the mean year length, then walk forward/back to the exact boundary.
  let year =
    jdn >= PAST_BOUNDARY_JDN
      ? PAST_BOUNDARY_YEAR + Math.floor((jdn - PAST_BOUNDARY_JDN) / MEAN_YEAR_LENGTH)
      : PAST_BOUNDARY_YEAR - Math.ceil((PAST_BOUNDARY_JDN - jdn) / MEAN_YEAR_LENGTH);

  let { startJdn, status } = yearStartJdn(year);
  while (jdn < startJdn) {
    year -= 1;
    ({ startJdn, status } = yearStartJdn(year));
  }
  let next = yearStartJdn(year + 1);
  while (jdn >= next.startJdn) {
    year += 1;
    startJdn = next.startJdn;
    status = next.status;
    next = yearStartJdn(year + 1);
  }

  const lengths = monthLengthsForYear(year);
  let remaining = jdn - startJdn;
  let month = 1;
  for (const len of lengths) {
    if (remaining < len) break;
    remaining -= len;
    month += 1;
  }
  const day = remaining + 1;
  return { date: { year, month, day }, status };
}

export { BS_VERIFIED_MIN_YEAR, BS_VERIFIED_MAX_YEAR };
