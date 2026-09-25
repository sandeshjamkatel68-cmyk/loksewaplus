/**
 * Public entry point for the date-conversion feature: Gregorian <-> Bikram
 * Sambat, both routed through a shared Julian Day Number, with weekday and
 * verified/extrapolated status attached to every result.
 */
import { gregorianToJdn, jdnToGregorian, weekdayFromJdn, isValidGregorianDate, WEEKDAY_NAMES_EN, WEEKDAY_NAMES_NE, type Weekday } from "./julian-day";
import { bsToJdn, jdnToBs, isValidBsDate, BS_VERIFIED_MIN_YEAR, BS_VERIFIED_MAX_YEAR, type ConversionStatus, type BsDate } from "./bikram-sambat";
import { BS_MONTH_NAMES_EN, BS_MONTH_NAMES_NE } from "./bikram-sambat-data";

export type { ConversionStatus, BsDate, Weekday };
export { BS_VERIFIED_MIN_YEAR, BS_VERIFIED_MAX_YEAR, BS_MONTH_NAMES_EN, BS_MONTH_NAMES_NE };

export type ConversionResult = {
  gregorian: { year: number; month: number; day: number };
  bs: BsDate;
  weekday: Weekday;
  status: ConversionStatus;
};

export function convertBsToGregorian(year: number, month: number, day: number): ConversionResult {
  const { jdn, status } = bsToJdn(year, month, day);
  const gregorian = jdnToGregorian(jdn);
  return { gregorian, bs: { year, month, day }, weekday: weekdayFromJdn(jdn), status };
}

export function convertGregorianToBs(year: number, month: number, day: number): ConversionResult {
  if (!isValidGregorianDate(year, month, day)) {
    throw new Error(`Invalid Gregorian date: ${year}-${month}-${day}`);
  }
  const jdn = gregorianToJdn(year, month, day);
  const { date, status } = jdnToBs(jdn);
  return { gregorian: { year, month, day }, bs: date, weekday: weekdayFromJdn(jdn), status };
}

export function validateBsInput(year: number, month: number, day: number): string | null {
  if (!isValidBsDate(year, month, day)) return "Invalid Bikram Sambat date";
  return null;
}

export function validateGregorianInput(year: number, month: number, day: number): string | null {
  if (!isValidGregorianDate(year, month, day)) return "Invalid Gregorian date";
  return null;
}

const GREGORIAN_MONTH_NAMES_EN = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function formatGregorian(g: { year: number; month: number; day: number }): string {
  return `${g.day} ${GREGORIAN_MONTH_NAMES_EN[g.month - 1]} ${g.year}`;
}

export function toNepaliDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => "०१२३४५६७८९"[Number(d)]);
}

export function formatBs(b: BsDate, language: "en" | "ne" = "en"): string {
  const names = language === "ne" ? BS_MONTH_NAMES_NE : BS_MONTH_NAMES_EN;
  const text = `${b.day} ${names[b.month - 1]} ${b.year}`;
  return language === "ne" ? toNepaliDigits(text) : text;
}

export function formatWeekday(weekday: Weekday, language: "en" | "ne" = "en"): string {
  return (language === "ne" ? WEEKDAY_NAMES_NE : WEEKDAY_NAMES_EN)[weekday];
}
