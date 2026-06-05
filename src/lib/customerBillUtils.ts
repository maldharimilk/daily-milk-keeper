import { BillItem, Customer, DailyEntry, Payment } from "@/types/milk";
import { computeMonthMilkAmount } from "@/lib/dualMilkUtils";

const normalizeDate = (date: string): string => String(date).slice(0, 10);

const parseEntryDate = (date: string): Date =>
  new Date(normalizeDate(date) + "T12:00:00");

const monthOrd = (year: number, month: number): number => year * 12 + month;

export const toMonthKey = (year: number, month: number): string => `${year}-${month}`;

const parseMonthKey = (key: string): { year: number; month: number } => {
  const [year, month] = key.split("-").map(Number);
  return { year, month };
};

/** Chronological month keys that have milk entries or bill items. */
export function collectSortedMonthKeys(
  entries: DailyEntry[],
  billItems: BillItem[] = []
): string[] {
  const keys = new Set<string>();
  entries.forEach((e) => {
    const d = parseEntryDate(e.date);
    keys.add(toMonthKey(d.getFullYear(), d.getMonth()));
  });
  billItems.forEach((item) => {
    const d = parseEntryDate(item.date);
    keys.add(toMonthKey(d.getFullYear(), d.getMonth()));
  });
  return [...keys].sort((a, b) => {
    const ka = parseMonthKey(a);
    const kb = parseMonthKey(b);
    return monthOrd(ka.year, ka.month) - monthOrd(kb.year, kb.month);
  });
}

/** True only for the customer's earliest month with data (opening baki applies once). */
export function isFirstMonthWithData(
  year: number,
  month: number,
  allEntries: DailyEntry[],
  allBillItems: BillItem[] = []
): boolean {
  const sorted = collectSortedMonthKeys(allEntries, allBillItems);
  if (sorted.length === 0) return false;
  return sorted[0] === toMonthKey(year, month);
}

function groupEntriesByMonth(entries: DailyEntry[]): Map<string, DailyEntry[]> {
  const map = new Map<string, DailyEntry[]>();
  entries.forEach((entry) => {
    const d = parseEntryDate(entry.date);
    const key = toMonthKey(d.getFullYear(), d.getMonth());
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(entry);
  });
  return map;
}

function groupBillItemsByMonth(billItems: BillItem[]): Map<string, BillItem[]> {
  const map = new Map<string, BillItem[]>();
  billItems.forEach((item) => {
    const d = parseEntryDate(item.date);
    const key = toMonthKey(d.getFullYear(), d.getMonth());
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(item);
  });
  return map;
}

/** Carry-forward baki/jama from all months strictly before the target month. */
export function computeCarryForwardBeforeMonth(
  customer: Customer,
  targetYear: number,
  targetMonth: number,
  allEntries: DailyEntry[],
  allBillItems: BillItem[],
  allPayments: Payment[]
): { previousBalance: number; previousJama: number } {
  const targetOrd = monthOrd(targetYear, targetMonth);
  const entriesByMonth = groupEntriesByMonth(allEntries);
  const billItemsByMonth = groupBillItemsByMonth(allBillItems);
  const sortedKeys = collectSortedMonthKeys(allEntries, allBillItems);

  let previousBalance = 0;
  let previousJama = 0;
  let openingApplied = false;

  for (const key of sortedKeys) {
    const { year, month } = parseMonthKey(key);
    if (monthOrd(year, month) >= targetOrd) break;

    const monthEntries = entriesByMonth.get(key) || [];
    const monthBillItems = billItemsByMonth.get(key) || [];
    const monthPayments = allPayments.filter((p) => {
      const d = parseEntryDate(p.date);
      return d.getFullYear() === year && d.getMonth() === month;
    });

    const milkAmount = computeMonthMilkAmount(monthEntries, customer, year, month);
    const billItemsTotal = monthBillItems.reduce((sum, item) => sum + item.totalAmount, 0);
    const opening = !openingApplied ? customer.openingBalance || 0 : 0;
    if (!openingApplied) openingApplied = true;

    const monthBill = Math.max(
      0,
      previousBalance + milkAmount + billItemsTotal + opening - previousJama
    );
    const monthPaid = monthPayments.reduce((sum, p) => sum + p.amount, 0);
    const net = monthBill - monthPaid;
    previousBalance = Math.max(0, net);
    previousJama = Math.max(0, -net);
  }

  return { previousBalance, previousJama };
}

export interface CustomerLifetimeBalance {
  totalBill: number;
  totalPaid: number;
  remainingAmount: number;
}

/**
 * Lifetime bill vs payments for pending-payment list.
 * Opening baki is included once on the first month only.
 */
export function computeCustomerLifetimeBalance(
  customer: Customer,
  allEntries: DailyEntry[],
  allBillItems: BillItem[],
  allPayments: Payment[]
): CustomerLifetimeBalance {
  const entriesByMonth = groupEntriesByMonth(allEntries);
  const billItemsByMonth = groupBillItemsByMonth(allBillItems);
  const sortedKeys = collectSortedMonthKeys(allEntries, allBillItems);

  let previousBalance = 0;
  let previousJama = 0;
  let openingApplied = false;
  let totalPaid = 0;

  for (const key of sortedKeys) {
    const { year, month } = parseMonthKey(key);
    const monthEntries = entriesByMonth.get(key) || [];
    const monthBillItems = billItemsByMonth.get(key) || [];
    const monthPayments = allPayments.filter((p) => {
      const d = parseEntryDate(p.date);
      return d.getFullYear() === year && d.getMonth() === month;
    });

    const milkAmount = computeMonthMilkAmount(monthEntries, customer, year, month);
    const billItemsTotal = monthBillItems.reduce((sum, item) => sum + item.totalAmount, 0);
    const opening = !openingApplied ? customer.openingBalance || 0 : 0;
    if (!openingApplied) openingApplied = true;

    const monthBill = Math.max(
      0,
      previousBalance + milkAmount + billItemsTotal + opening - previousJama
    );
    const monthPaid = monthPayments.reduce((sum, p) => sum + p.amount, 0);
    totalPaid += monthPaid;

    const net = monthBill - monthPaid;
    previousBalance = Math.max(0, net);
    previousJama = Math.max(0, -net);
  }

  const remainingAmount = Math.max(0, previousBalance);
  const totalBill = totalPaid + remainingAmount - previousJama;

  return { totalBill, totalPaid, remainingAmount };
}
