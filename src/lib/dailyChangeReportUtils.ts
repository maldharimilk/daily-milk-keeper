import { Customer, DailyEntry, DailyEntryForm } from "@/types/milk";
import {
  customerDefaultEveningLtr,
  customerDefaultMorningLtr,
  isDualMilkCustomer,
} from "@/lib/dualMilkUtils";
import { compareCustomersByOrder } from "@/lib/customerOrderUtils";

export type DailyChangeType = "holiday" | "extra" | "less";

export type DailyChangeRow = {
  customerId: string;
  customerName: string;
  order: number;
  session: "morning" | "evening";
  defaultLtr: number;
  actualLtr: number;
  changeType: DailyChangeType;
};

export type DailyChangeReport = {
  date: string;
  morningChanges: DailyChangeRow[];
  eveningChanges: DailyChangeRow[];
  defaultMorningCount: number;
  defaultEveningCount: number;
  totalCustomers: number;
};

const litersEqual = (a: number, b: number): boolean =>
  Math.abs(a - b) < 0.001;

const expectedDefault = (customer: Customer, session: "morning" | "evening"): number => {
  if (customer.isOnVacation) return 0;
  return session === "morning"
    ? customerDefaultMorningLtr(customer)
    : customerDefaultEveningLtr(customer);
};

const classifyChange = (
  defaultLtr: number,
  actualLtr: number
): DailyChangeType => {
  if (actualLtr <= 0 && defaultLtr > 0) return "holiday";
  if (actualLtr > defaultLtr) return "extra";
  return "less";
};

const sessionLiters = (
  entry: Pick<
    DailyEntry | DailyEntryForm,
    | "morningLtr"
    | "eveningLtr"
    | "cowMorningLtr"
    | "cowEveningLtr"
    | "buffaloMorningLtr"
    | "buffaloEveningLtr"
  >,
  customer: Customer,
  session: "morning" | "evening"
): number => {
  if (isDualMilkCustomer(customer)) {
    if (session === "morning") {
      return (entry.cowMorningLtr ?? 0) + (entry.buffaloMorningLtr ?? 0);
    }
    return (entry.cowEveningLtr ?? 0) + (entry.buffaloEveningLtr ?? 0);
  }
  return session === "morning" ? entry.morningLtr ?? 0 : entry.eveningLtr ?? 0;
};

/** Merge saved DB rows with form (form wins when present). */
export const mergeEntrySources = (
  customers: Customer[],
  savedEntries: DailyEntry[],
  formEntries: DailyEntryForm[]
): Map<string, DailyEntry | DailyEntryForm> => {
  const map = new Map<string, DailyEntry | DailyEntryForm>();
  for (const c of customers) {
    const saved = savedEntries.find((e) => e.customerId === c.id);
    const form = formEntries.find((e) => e.customerId === c.id);
    if (form) map.set(c.id, form);
    else if (saved) map.set(c.id, saved);
  }
  return map;
};

export const buildDailyChangeReport = (
  date: string,
  customers: Customer[],
  savedEntries: DailyEntry[],
  formEntries: DailyEntryForm[]
): DailyChangeReport => {
  const sources = mergeEntrySources(customers, savedEntries, formEntries);
  const sorted = [...customers].sort(compareCustomersByOrder);

  const morningChanges: DailyChangeRow[] = [];
  const eveningChanges: DailyChangeRow[] = [];
  let defaultMorningCount = 0;
  let defaultEveningCount = 0;

  for (const customer of sorted) {
    const entry = sources.get(customer.id);
    const order = customer.order ?? 9999;

    const defM = expectedDefault(customer, "morning");
    const defE = expectedDefault(customer, "evening");

    if (!entry) {
      defaultMorningCount += 1;
      defaultEveningCount += 1;
      continue;
    }

    const actM = sessionLiters(entry, customer, "morning");
    const actE = sessionLiters(entry, customer, "evening");

    if (litersEqual(actM, defM)) {
      defaultMorningCount += 1;
    } else {
      morningChanges.push({
        customerId: customer.id,
        customerName: customer.name,
        order,
        session: "morning",
        defaultLtr: defM,
        actualLtr: actM,
        changeType: classifyChange(defM, actM),
      });
    }

    if (litersEqual(actE, defE)) {
      defaultEveningCount += 1;
    } else {
      eveningChanges.push({
        customerId: customer.id,
        customerName: customer.name,
        order,
        session: "evening",
        defaultLtr: defE,
        actualLtr: actE,
        changeType: classifyChange(defE, actE),
      });
    }
  }

  return {
    date,
    morningChanges,
    eveningChanges,
    defaultMorningCount,
    defaultEveningCount,
    totalCustomers: sorted.length,
  };
};
