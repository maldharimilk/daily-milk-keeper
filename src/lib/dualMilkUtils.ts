import { Customer, DailyEntry, DailyEntryForm } from "@/types/milk";
import { getCustomerPriceForDate } from "@/lib/priceUtils";

export type MilkMode = "standard" | "cow_buffalo";

/** Filter daily entry list by customer default morning/evening milk */
export type EntryTimeFilter = "all" | "morning" | "evening" | "morning_only" | "evening_only" | "both";

export const customerDefaultMorningLtr = (customer: Customer): number => {
  if (isDualMilkCustomer(customer)) {
    return (customer.cowDefaultMorningLtr ?? 0) + (customer.buffaloDefaultMorningLtr ?? 0);
  }
  return customer.defaultMorningLtr ?? 0;
};

export const customerDefaultEveningLtr = (customer: Customer): number => {
  if (isDualMilkCustomer(customer)) {
    return (customer.cowDefaultEveningLtr ?? 0) + (customer.buffaloDefaultEveningLtr ?? 0);
  }
  return customer.defaultEveningLtr ?? 0;
};

/** Which part of the day entry save/update applies to */
export type EntrySaveScope = "morning" | "evening" | "full";

export const entrySaveScopeFromFilter = (filter: EntryTimeFilter): EntrySaveScope => {
  if (filter === "morning" || filter === "morning_only") return "morning";
  if (filter === "evening" || filter === "evening_only") return "evening";
  return "full";
};

/** Liters to show in totals for the active filter (morning-only sum when on morning filter, etc.) */
export const entryLitersForFilter = (
  entry: DailyEntryForm,
  filter: EntryTimeFilter
): number => {
  const scope = entrySaveScopeFromFilter(filter);
  const morning = entry.morningLtr ?? 0;
  const evening = entry.eveningLtr ?? 0;
  if (scope === "morning") return morning;
  if (scope === "evening") return evening;
  return morning + evening;
};

export const matchesEntryTimeFilter = (
  customer: Customer,
  filter: EntryTimeFilter
): boolean => {
  const morning = customerDefaultMorningLtr(customer);
  const evening = customerDefaultEveningLtr(customer);
  switch (filter) {
    case "morning":
      return morning > 0;
    case "evening":
      return evening > 0;
    case "morning_only":
      return morning > 0 && evening === 0;
    case "evening_only":
      return evening > 0 && morning === 0;
    case "both":
      return morning > 0 && evening > 0;
    default:
      return true;
  }
};

export const isDualMilkCustomer = (customer: Customer): boolean =>
  customer.milkMode === "cow_buffalo";

export const getCowPrice = (customer: Customer): number =>
  customer.cowPricePerLtr ?? customer.pricePerLtr ?? 60;

export const getBuffaloPrice = (customer: Customer): number =>
  customer.buffaloPricePerLtr ?? 60;

export const entryCowLiters = (
  e: Pick<
    DailyEntry | DailyEntryForm,
    "cowMorningLtr" | "cowEveningLtr" | "morningLtr" | "eveningLtr"
  >
): number => {
  if (e.cowMorningLtr != null || e.cowEveningLtr != null) {
    return (e.cowMorningLtr ?? 0) + (e.cowEveningLtr ?? 0);
  }
  return (e.morningLtr ?? 0) + (e.eveningLtr ?? 0);
};

export const entryBuffaloLiters = (
  e: Pick<DailyEntry | DailyEntryForm, "buffaloMorningLtr" | "buffaloEveningLtr">
): number => (e.buffaloMorningLtr ?? 0) + (e.buffaloEveningLtr ?? 0);

export const normalizeEntry = (
  entry: DailyEntry,
  customer: Customer
): DailyEntry => {
  if (!isDualMilkCustomer(customer)) {
    const morningLtr = entry.morningLtr ?? 0;
    const eveningLtr = entry.eveningLtr ?? 0;
    return {
      ...entry,
      morningLtr,
      eveningLtr,
      totalLtr: entry.totalLtr ?? morningLtr + eveningLtr,
    };
  }

  const hasSplit =
    entry.cowMorningLtr != null ||
    entry.cowEveningLtr != null ||
    entry.buffaloMorningLtr != null ||
    entry.buffaloEveningLtr != null;

  let cowMorningLtr = entry.cowMorningLtr ?? 0;
  let cowEveningLtr = entry.cowEveningLtr ?? 0;
  let buffaloMorningLtr = entry.buffaloMorningLtr ?? 0;
  let buffaloEveningLtr = entry.buffaloEveningLtr ?? 0;

  if (!hasSplit) {
    cowMorningLtr = entry.morningLtr ?? 0;
    cowEveningLtr = entry.eveningLtr ?? 0;
  }

  const morningLtr = cowMorningLtr + buffaloMorningLtr;
  const eveningLtr = cowEveningLtr + buffaloEveningLtr;

  return {
    ...entry,
    cowMorningLtr,
    cowEveningLtr,
    buffaloMorningLtr,
    buffaloEveningLtr,
    morningLtr,
    eveningLtr,
    totalLtr: morningLtr + eveningLtr,
  };
};

/** Default liters for a new daily entry (no existing row). */
export const buildDefaultDailyEntry = (
  customer: Customer,
  date: string,
  existing?: DailyEntry
): DailyEntry => {
  const base = {
    id: existing?.id ?? crypto.randomUUID(),
    customerId: customer.id,
    date,
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };

  if (existing) {
    return normalizeEntry(existing, customer);
  }

  if (isDualMilkCustomer(customer)) {
    const dual = buildDualFormEntry(customer);
    return formEntryToDailyEntry(
      {
        customerId: customer.id,
        customerName: customer.name,
        isModified: true,
        isOnVacation: customer.isOnVacation,
        milkMode: "cow_buffalo",
        ...dual,
      },
      date
    );
  }

  const morningLtr = customer.isOnVacation ? 0 : customer.defaultMorningLtr ?? 0;
  const eveningLtr = customer.isOnVacation ? 0 : customer.defaultEveningLtr ?? 0;
  return {
    ...base,
    morningLtr,
    eveningLtr,
    totalLtr: morningLtr + eveningLtr,
  };
};

export const buildDualFormEntry = (
  customer: Customer,
  existing?: DailyEntry
): Pick<
  DailyEntryForm,
  | "milkMode"
  | "cowMorningLtr"
  | "cowEveningLtr"
  | "buffaloMorningLtr"
  | "buffaloEveningLtr"
  | "morningLtr"
  | "eveningLtr"
> => {
  const defCowM = customer.isOnVacation ? 0 : customer.cowDefaultMorningLtr ?? 0;
  const defCowE = customer.isOnVacation ? 0 : customer.cowDefaultEveningLtr ?? 0;
  const defBufM = customer.isOnVacation ? 0 : customer.buffaloDefaultMorningLtr ?? 0;
  const defBufE = customer.isOnVacation ? 0 : customer.buffaloDefaultEveningLtr ?? 0;

  if (existing) {
    const n = normalizeEntry(existing, customer);
    return {
      milkMode: "cow_buffalo",
      cowMorningLtr: n.cowMorningLtr ?? 0,
      cowEveningLtr: n.cowEveningLtr ?? 0,
      buffaloMorningLtr: n.buffaloMorningLtr ?? 0,
      buffaloEveningLtr: n.buffaloEveningLtr ?? 0,
      morningLtr: n.morningLtr,
      eveningLtr: n.eveningLtr,
    };
  }

  return {
    milkMode: "cow_buffalo",
    cowMorningLtr: defCowM,
    cowEveningLtr: defCowE,
    buffaloMorningLtr: defBufM,
    buffaloEveningLtr: defBufE,
    morningLtr: defCowM + defBufM,
    eveningLtr: defCowE + defBufE,
  };
};

/** Save only the active shift; keep the other shift from the server (or 0 if not saved yet). */
export const formEntryToDailyEntryForScope = (
  form: DailyEntryForm,
  date: string,
  existing: DailyEntry | undefined,
  scope: EntrySaveScope,
  customer?: Customer
): DailyEntry | null => {
  if (customer) {
    if (scope === "morning" && !matchesEntryTimeFilter(customer, "morning")) {
      return existing ?? null;
    }
    if (scope === "evening" && !matchesEntryTimeFilter(customer, "evening")) {
      return existing ?? null;
    }
  }

  const fromForm = formEntryToDailyEntry(form, date, existing);

  if (scope === "full") {
    return fromForm;
  }

  const prev =
    existing && customer ? normalizeEntry(existing, customer) : existing;

  if (scope === "morning") {
    const morningLtr = fromForm.morningLtr ?? 0;
    const eveningLtr = prev?.eveningLtr ?? 0;
    if (form.milkMode === "cow_buffalo") {
      return {
        ...fromForm,
        cowEveningLtr: prev?.cowEveningLtr ?? 0,
        buffaloEveningLtr: prev?.buffaloEveningLtr ?? 0,
        eveningLtr,
        totalLtr: morningLtr + eveningLtr,
      };
    }
    return { ...fromForm, eveningLtr, totalLtr: morningLtr + eveningLtr };
  }

  const eveningLtr = fromForm.eveningLtr ?? 0;
  const morningLtr = prev?.morningLtr ?? 0;
  if (form.milkMode === "cow_buffalo") {
    return {
      ...fromForm,
      cowMorningLtr: prev?.cowMorningLtr ?? 0,
      buffaloMorningLtr: prev?.buffaloMorningLtr ?? 0,
      morningLtr,
      totalLtr: morningLtr + eveningLtr,
    };
  }
  return { ...fromForm, morningLtr, totalLtr: morningLtr + eveningLtr };
};

export const formEntryToDailyEntry = (
  form: DailyEntryForm,
  date: string,
  existing?: DailyEntry
): DailyEntry => {
  const base = {
    id: existing?.id || crypto.randomUUID(),
    customerId: form.customerId,
    date,
    createdAt: existing?.createdAt || new Date().toISOString(),
  };

  if (form.milkMode !== "cow_buffalo") {
    const morningLtr = form.morningLtr ?? 0;
    const eveningLtr = form.eveningLtr ?? 0;
    return {
      ...base,
      morningLtr,
      eveningLtr,
      totalLtr: morningLtr + eveningLtr,
    };
  }

  const cowMorningLtr = form.cowMorningLtr ?? 0;
  const cowEveningLtr = form.cowEveningLtr ?? 0;
  const buffaloMorningLtr = form.buffaloMorningLtr ?? 0;
  const buffaloEveningLtr = form.buffaloEveningLtr ?? 0;
  const morningLtr = cowMorningLtr + buffaloMorningLtr;
  const eveningLtr = cowEveningLtr + buffaloEveningLtr;

  return {
    ...base,
    cowMorningLtr,
    cowEveningLtr,
    buffaloMorningLtr,
    buffaloEveningLtr,
    morningLtr,
    eveningLtr,
    totalLtr: morningLtr + eveningLtr,
  };
};

export const computeEntryDayAmount = (
  entry: DailyEntry,
  customer: Customer
): number => {
  if (!isDualMilkCustomer(customer)) {
    const liters = (entry.morningLtr ?? 0) + (entry.eveningLtr ?? 0);
    return liters * getCustomerPriceForDate(customer, entry.date);
  }
  const n = normalizeEntry(entry, customer);
  return (
    entryCowLiters(n) * getCowPrice(customer) +
    entryBuffaloLiters(n) * getBuffaloPrice(customer)
  );
};

export const computeMonthMilkAmount = (
  entries: DailyEntry[],
  customer: Customer,
  year: number,
  month: number
): number =>
  entries
    .filter((e) => {
      const d = new Date(e.date + "T12:00:00");
      return d.getFullYear() === year && d.getMonth() === month;
    })
    .reduce((sum, e) => sum + computeEntryDayAmount(normalizeEntry(e, customer), customer), 0);

export type DailyEntryField =
  | "morningLtr"
  | "eveningLtr"
  | "cowMorningLtr"
  | "cowEveningLtr"
  | "buffaloMorningLtr"
  | "buffaloEveningLtr";

export const syncFormEntryTotals = (entry: DailyEntryForm): DailyEntryForm => {
  if (entry.milkMode !== "cow_buffalo") {
    return entry;
  }
  const cowMorningLtr = entry.cowMorningLtr ?? 0;
  const cowEveningLtr = entry.cowEveningLtr ?? 0;
  const buffaloMorningLtr = entry.buffaloMorningLtr ?? 0;
  const buffaloEveningLtr = entry.buffaloEveningLtr ?? 0;
  return {
    ...entry,
    morningLtr: cowMorningLtr + buffaloMorningLtr,
    eveningLtr: cowEveningLtr + buffaloEveningLtr,
  };
};
