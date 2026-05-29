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
