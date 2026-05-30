import { Language } from "./translations";
import { getTranslation } from "./translations";

/**
 * Converts day abbreviation to translated day name
 */
export const translateDayName = (dayAbbr: string, language: Language): string => {
  const dayMap: { [key: string]: string } = {
    "Mon": "day.mon",
    "Tue": "day.tue",
    "Wed": "day.wed",
    "Thu": "day.thu",
    "Fri": "day.fri",
    "Sat": "day.sat",
    "Sun": "day.sun",
  };

  const translationKey = dayMap[dayAbbr];
  if (translationKey) {
    return getTranslation(translationKey, language);
  }

  return dayAbbr;
};

/**
 * Converts month name to translated month name
 */
export const translateMonthName = (monthName: string, language: Language, full: boolean = true): string => {
  if (language === "en") {
    return monthName;
  }

  const monthMap: { [key: string]: string } = {
    "January": full ? "month.january" : "month.jan",
    "February": full ? "month.february" : "month.feb",
    "March": full ? "month.march" : "month.mar",
    "April": full ? "month.april" : "month.apr",
    "May": full ? "month.may" : "month.may",
    "June": full ? "month.june" : "month.jun",
    "July": full ? "month.july" : "month.jul",
    "August": full ? "month.august" : "month.aug",
    "September": full ? "month.september" : "month.sep",
    "October": full ? "month.october" : "month.oct",
    "November": full ? "month.november" : "month.nov",
    "December": full ? "month.december" : "month.dec",
    "Jan": "month.jan",
    "Feb": "month.feb",
    "Mar": "month.mar",
    "Apr": "month.apr",
    "Jun": "month.jun",
    "Jul": "month.jul",
    "Aug": "month.aug",
    "Sep": "month.sep",
    "Oct": "month.oct",
    "Nov": "month.nov",
    "Dec": "month.dec",
  };

  const translationKey = monthMap[monthName];
  if (translationKey) {
    return getTranslation(translationKey, language);
  }

  return monthName;
};

/** yyyy-MM-dd bounds for a calendar month (local, not UTC — avoids May 31 in June for IST). */
export const monthDateRange = (year: number, month: number): { start: string; end: string } => {
  const m = String(month + 1).padStart(2, "0");
  const lastDay = new Date(year, month + 1, 0).getDate();
  return {
    start: `${year}-${m}-01`,
    end: `${year}-${m}-${String(lastDay).padStart(2, "0")}`,
  };
};

export const normalizeDateStr = (date: string): string => String(date).slice(0, 10);

export const parseDateLocal = (date: string): Date =>
  new Date(normalizeDateStr(date) + "T12:00:00");

export const dateBelongsToMonth = (date: string, year: number, month: number): boolean => {
  const d = parseDateLocal(date);
  return d.getFullYear() === year && d.getMonth() === month;
};

/** URL query for public bill: ?m=2026-06 */
export const monthToQueryParam = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
};

export const monthFromQueryParam = (param: string | null): Date | null => {
  if (!param || !/^\d{4}-\d{2}$/.test(param)) return null;
  const [y, m] = param.split("-").map(Number);
  if (m < 1 || m > 12) return null;
  return new Date(y, m - 1, 1);
};
