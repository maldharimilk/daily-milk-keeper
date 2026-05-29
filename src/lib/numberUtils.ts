import { Language } from "./translations";

// Gujarati numerals mapping
const gujaratiNumerals: { [key: string]: string } = {
  "0": "૦",
  "1": "૧",
  "2": "૨",
  "3": "૩",
  "4": "૪",
  "5": "૫",
  "6": "૬",
  "7": "૭",
  "8": "૮",
  "9": "૯",
};

/**
 * Converts a number to Gujarati numerals if language is Gujarati
 */
export const formatNumber = (num: number | string, language: Language): string => {
  if (language !== "gu") {
    return String(num);
  }

  const numStr = String(num);
  return numStr
    .split("")
    .map((char) => gujaratiNumerals[char] || char)
    .join("");
};

/**
 * Formats a number with decimal support for Gujarati
 */
export const formatDecimal = (num: number, language: Language, decimals: number = 1): string => {
  if (language !== "gu") {
    return num.toFixed(decimals);
  }

  const parts = num.toFixed(decimals).split(".");
  const integerPart = formatNumber(parts[0], language);
  const decimalPart = parts[1] ? formatNumber(parts[1], language) : "";
  
  return decimalPart ? `${integerPart}.${decimalPart}` : integerPart;
};
