import { describe, expect, it } from "vitest";
import { gregorianToJdn, jdnToGregorian, weekdayFromJdn, isGregorianLeapYear, isValidGregorianDate } from "../julian-day";
import { convertBsToGregorian, convertGregorianToBs, formatWeekday } from "../convert";
import { BS_VERIFIED_MAX_YEAR, BS_VERIFIED_MIN_YEAR } from "../bikram-sambat";

describe("Julian Day core", () => {
  it("round-trips known Gregorian dates through JDN", () => {
    const cases = [
      [2000, 1, 1],
      [1969, 7, 20],
      [1, 1, 1],
      [-100, 6, 15],
      [3000, 12, 31],
    ] as const;
    for (const [y, m, d] of cases) {
      const jdn = gregorianToJdn(y, m, d);
      expect(jdnToGregorian(jdn)).toEqual({ year: y, month: m, day: d });
    }
  });

  it("computes correct weekday for a known anchor date (2000-01-01 was a Saturday)", () => {
    expect(weekdayFromJdn(gregorianToJdn(2000, 1, 1))).toBe(6);
  });

  it("computes correct weekday for another known date (2024-07-24 was a Wednesday)", () => {
    expect(weekdayFromJdn(gregorianToJdn(2024, 7, 24))).toBe(3);
  });

  it("handles Gregorian leap years correctly", () => {
    expect(isGregorianLeapYear(2000)).toBe(true); // divisible by 400
    expect(isGregorianLeapYear(1900)).toBe(false); // divisible by 100, not 400
    expect(isGregorianLeapYear(2024)).toBe(true); // divisible by 4
    expect(isGregorianLeapYear(2023)).toBe(false);
  });

  it("rejects invalid Gregorian dates at month boundaries", () => {
    expect(isValidGregorianDate(2023, 2, 29)).toBe(false); // not a leap year
    expect(isValidGregorianDate(2024, 2, 29)).toBe(true); // leap year
    expect(isValidGregorianDate(2024, 4, 31)).toBe(false); // April has 30 days
    expect(isValidGregorianDate(2024, 13, 1)).toBe(false); // invalid month
  });
});

describe("Bikram Sambat conversion (verified range)", () => {
  it("matches a well-known reference pair: 2081-04-09 BS <-> 2024-07-24 AD", () => {
    const result = convertBsToGregorian(2081, 4, 9);
    expect(result.gregorian).toEqual({ year: 2024, month: 7, day: 24 });
    expect(result.status).toBe("verified");
  });

  it("is a true inverse: AD -> BS -> AD round-trips", () => {
    const toBs = convertGregorianToBs(2024, 7, 24);
    expect(toBs.status).toBe("verified");
    const back = convertBsToGregorian(toBs.bs.year, toBs.bs.month, toBs.bs.day);
    expect(back.gregorian).toEqual({ year: 2024, month: 7, day: 24 });
  });

  it("handles a BS month-boundary date (last day of a 32-day month)", () => {
    // BS 2081 month 1 (Baishakh) has 31 days per the verified table.
    const result = convertBsToGregorian(2081, 1, 31);
    expect(result.status).toBe("verified");
    expect(() => convertBsToGregorian(2081, 1, 32)).toThrow();
  });

  it("agrees on weekday between BS and Gregorian representations of the same day", () => {
    const bs = convertBsToGregorian(2081, 4, 9);
    const ad = convertGregorianToBs(2024, 7, 24);
    expect(bs.weekday).toBe(ad.weekday);
  });

  it("flags results at the verified range boundary correctly", () => {
    expect(convertBsToGregorian(BS_VERIFIED_MIN_YEAR, 1, 1).status).toBe("verified");
    expect(convertBsToGregorian(BS_VERIFIED_MAX_YEAR, 1, 1).status).toBe("verified");
  });
});

describe("Bikram Sambat conversion (extrapolated range)", () => {
  it("labels a historical date before 1978 BS as extrapolated", () => {
    const result = convertBsToGregorian(1799, 1, 15);
    expect(result.status).toBe("extrapolated");
    expect(result.gregorian.year).toBeGreaterThan(1700);
    expect(result.gregorian.year).toBeLessThan(1800);
  });

  it("labels a far-future date beyond 2099 BS as extrapolated", () => {
    const result = convertBsToGregorian(2200, 1, 1);
    expect(result.status).toBe("extrapolated");
  });

  it("still round-trips consistently in the extrapolated range", () => {
    const toGreg = convertBsToGregorian(1799, 1, 15);
    const back = convertGregorianToBs(toGreg.gregorian.year, toGreg.gregorian.month, toGreg.gregorian.day);
    expect(back.bs).toEqual({ year: 1799, month: 1, day: 15 });
    expect(back.status).toBe("extrapolated");
  });

  it("does not drift discontinuously across the verified/extrapolated boundary", () => {
    const justInside = convertBsToGregorian(BS_VERIFIED_MIN_YEAR, 1, 1).gregorian;
    const justOutside = convertBsToGregorian(BS_VERIFIED_MIN_YEAR - 1, 1, 1).gregorian;
    const jdnInside = gregorianToJdn(justInside.year, justInside.month, justInside.day);
    const jdnOutside = gregorianToJdn(justOutside.year, justOutside.month, justOutside.day);
    // Consecutive BS years' New Year days should be roughly a year apart (350-380 days), not wildly off.
    expect(jdnInside - jdnOutside).toBeGreaterThan(350);
    expect(jdnInside - jdnOutside).toBeLessThan(380);
  });
});

describe("Weekday formatting", () => {
  it("formats English and Nepali weekday names", () => {
    expect(formatWeekday(0, "en")).toBe("Sunday");
    expect(formatWeekday(0, "ne")).toBe("आइतबार");
    expect(formatWeekday(6, "en")).toBe("Saturday");
  });
});
