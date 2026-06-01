import { Customer } from "@/types/milk";

/** Sort active customers by route order, then by created date. */
export const compareCustomersByOrder = (a: Customer, b: Customer): number => {
  const ao = a.order ?? Number.MAX_SAFE_INTEGER;
  const bo = b.order ?? Number.MAX_SAFE_INTEGER;
  if (ao !== bo) return ao - bo;
  return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
};

const activeCustomers = (customers: Customer[]): Customer[] =>
  customers.filter((c) => !c.deletedAt);

/**
 * Move one customer to a 1-based route position and renumber everyone 1..n (no gaps, no duplicates).
 */
export const moveCustomerToOrder = (
  customers: Customer[],
  customerId: string,
  targetOrder: number
): Customer[] => {
  const position = Math.max(1, Math.floor(targetOrder));
  const active = [...activeCustomers(customers)].sort(compareCustomersByOrder);
  const idx = active.findIndex((c) => c.id === customerId);

  if (idx === -1) {
    return customers;
  }

  const [moved] = active.splice(idx, 1);
  const insertAt = Math.min(position - 1, active.length);
  active.splice(insertAt, 0, moved);

  const renumbered = new Map(
    active.map((c, i) => [c.id, { ...c, order: i + 1 } as Customer])
  );

  return customers.map((c) => renumbered.get(c.id) ?? c);
};

/** Renumber active customers 1..n in current sort order (fixes gaps and duplicates). */
export const compactCustomerOrders = (customers: Customer[]): Customer[] => {
  const active = [...activeCustomers(customers)].sort(compareCustomersByOrder);
  const renumbered = new Map(
    active.map((c, i) => [c.id, { ...c, order: i + 1 } as Customer])
  );
  return customers.map((c) => renumbered.get(c.id) ?? c);
};

export const hasDuplicateOrGappedOrders = (customers: Customer[]): boolean => {
  const orders = activeCustomers(customers)
    .map((c) => c.order)
    .filter((o): o is number => o != null && o > 0)
    .sort((a, b) => a - b);

  if (orders.length === 0) return false;

  const unique = new Set(orders);
  if (unique.size !== orders.length) return true;

  for (let i = 0; i < orders.length; i++) {
    if (orders[i] !== i + 1) return true;
  }
  return false;
};
