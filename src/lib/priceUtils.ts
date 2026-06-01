import { format } from "date-fns";
import { Customer } from "@/types/milk";

/** First day of this calendar month (YYYY-MM-DD). */
export const getFirstDayOfCurrentMonth = (): string => {
  const now = new Date();
  return format(new Date(now.getFullYear(), now.getMonth(), 1), "yyyy-MM-dd");
};

/** First day of next calendar month (YYYY-MM-DD). */
export const getFirstDayOfNextMonth = (): string => {
  const now = new Date();
  return format(new Date(now.getFullYear(), now.getMonth() + 1, 1), "yyyy-MM-dd");
};

/** First day of a calendar month (month 0–11). */
export const getFirstDayOfMonth = (year: number, month: number): string =>
  format(new Date(year, month, 1), "yyyy-MM-dd");

/** Parse `<input type="month">` value `YYYY-MM` to first-day date string. */
export const monthInputToFirstDay = (ym: string): string | null => {
  if (!/^\d{4}-\d{2}$/.test(ym)) return null;
  const [y, m] = ym.split("-").map(Number);
  if (m < 1 || m > 12) return null;
  return getFirstDayOfMonth(y, m - 1);
};

/** Price used for new entries / display today. */
export const getCurrentCustomerPrice = (customer: Customer): number =>
  getCustomerPriceForDate(customer, format(new Date(), "yyyy-MM-dd"));

/**
 * Price per liter for a specific calendar month.
 * - Months before scheduledPriceFrom → pricePerLtr (older rate, e.g. May ₹72)
 * - From scheduled month onward → scheduledPricePerLtr (e.g. June ₹74)
 */
export const getCustomerPriceForMonth = (
  customer: Customer,
  year: number,
  month: number
): number => {
  const base = customer.pricePerLtr || 60;
  if (
    customer.scheduledPricePerLtr == null ||
    !customer.scheduledPriceFrom
  ) {
    return base;
  }

  const eff = new Date(customer.scheduledPriceFrom + "T12:00:00");
  const effY = eff.getFullYear();
  const effM = eff.getMonth();
  const billBeforeSchedule =
    year < effY || (year === effY && month < effM);

  if (billBeforeSchedule) {
    return base;
  }
  return customer.scheduledPricePerLtr;
};

/** Price for a single day (entry date). */
export const getCustomerPriceForDate = (
  customer: Customer,
  dateStr: string
): number => {
  const d = new Date(dateStr + "T12:00:00");
  return getCustomerPriceForMonth(
    customer,
    d.getFullYear(),
    d.getMonth()
  );
};

/**
 * Optional: promote scheduled price into pricePerLtr (clears schedule).
 * Not run automatically — auto-apply breaks past-month bills (e.g. May at ₹70 when June went to ₹72).
 */
export const applyDueScheduledPrice = (customer: Customer): Customer => {
  if (
    customer.scheduledPricePerLtr == null ||
    !customer.scheduledPriceFrom
  ) {
    return customer;
  }
  const today = format(new Date(), "yyyy-MM-dd");
  if (customer.scheduledPriceFrom <= today) {
    return {
      ...customer,
      pricePerLtr: customer.scheduledPricePerLtr,
      scheduledPricePerLtr: undefined,
      scheduledPriceFrom: undefined,
    };
  }
  return customer;
};

export const hasUpcomingPriceChange = (customer: Customer): boolean => {
  if (
    customer.scheduledPricePerLtr == null ||
    !customer.scheduledPriceFrom
  ) {
    return false;
  }
  const today = format(new Date(), "yyyy-MM-dd");
  return customer.scheduledPriceFrom > today;
};
