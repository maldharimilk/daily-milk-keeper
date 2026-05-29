import { format } from "date-fns";
import { Customer } from "@/types/milk";

/** First day of next calendar month (YYYY-MM-DD). */
export const getFirstDayOfNextMonth = (): string => {
  const now = new Date();
  return format(new Date(now.getFullYear(), now.getMonth() + 1, 1), "yyyy-MM-dd");
};

/** Price per liter for a specific calendar month (respects scheduled price from date). */
export const getCustomerPriceForMonth = (
  customer: Customer,
  year: number,
  month: number
): number => {
  const base = customer.pricePerLtr || 60;
  if (
    customer.scheduledPricePerLtr != null &&
    customer.scheduledPriceFrom
  ) {
    const eff = new Date(customer.scheduledPriceFrom + "T12:00:00");
    const effY = eff.getFullYear();
    const effM = eff.getMonth();
    if (year > effY || (year === effY && month >= effM)) {
      return customer.scheduledPricePerLtr;
    }
  }
  return base;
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

/** If scheduled date has passed, move scheduled price to current (returns updated customer). */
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
