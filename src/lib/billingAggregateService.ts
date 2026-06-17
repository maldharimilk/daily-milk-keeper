import { isSupabaseConfigured } from "./supabaseService";
import { supabase } from "./supabase";

export interface BillingPeriodTotals {
  totalLiters: number;
  totalAmount: number;
}

/** One precomputed month row — primary accounting read for customer billing UI. */
export interface CustomerPeriodSummary {
  userId: string;
  customerId: string;
  year: number;
  month: number;
  totalMilkLiters: number;
  milkAmount: number;
  billItemsAmount: number;
  paymentsAmount: number;
  openingBaki: number;
  openingJama: number;
  firstMonthOpening: number;
  monthDue: number;
  closingBaki: number;
  closingJama: number;
  updatedAt: string;
}

export interface PendingBalanceRow {
  customerId: string;
  customerName: string;
  totalBill: number;
  totalPaid: number;
  remainingAmount: number;
}

function parseRpcRow(data: unknown): BillingPeriodTotals | null {
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") return null;
  const r = row as Record<string, unknown>;
  return {
    totalLiters: Number(r.total_liters ?? 0),
    totalAmount: Number(r.total_amount ?? 0),
  };
}

function parsePeriodSummaryRow(row: Record<string, unknown>): CustomerPeriodSummary {
  return {
    userId: String(row.user_id ?? ""),
    customerId: String(row.customer_id ?? ""),
    year: Number(row.year ?? 0),
    month: Number(row.month ?? 0),
    totalMilkLiters: Number(row.total_milk_liters ?? 0),
    milkAmount: Number(row.milk_amount ?? 0),
    billItemsAmount: Number(row.bill_items_amount ?? 0),
    paymentsAmount: Number(row.payments_amount ?? 0),
    openingBaki: Number(row.opening_baki ?? 0),
    openingJama: Number(row.opening_jama ?? 0),
    firstMonthOpening: Number(row.first_month_opening ?? 0),
    monthDue: Number(row.month_due ?? 0),
    closingBaki: Number(row.closing_baki ?? 0),
    closingJama: Number(row.closing_jama ?? 0),
    updatedAt: String(row.updated_at ?? ""),
  };
}

function isMissingRpc(error: { message?: string } | null): boolean {
  const msg = error?.message ?? "";
  return msg.includes("Could not find the function") || msg.includes("does not exist");
}

/** SQL aggregation — returns 2 numbers instead of fetching every daily entry row. */
export async function getBillingPeriodTotalsFromServer(
  startDate: string,
  endDate: string
): Promise<BillingPeriodTotals | null> {
  if (!isSupabaseConfigured()) return null;

  const { data, error } = await supabase.rpc("get_billing_period_totals", {
    p_start_date: startDate,
    p_end_date: endDate,
  });

  if (error) {
    if (isMissingRpc(error)) {
      console.warn("get_billing_period_totals RPC not deployed yet — using app fallback");
      return null;
    }
    console.error("get_billing_period_totals:", error);
    return null;
  }

  return parseRpcRow(data) ?? { totalLiters: 0, totalAmount: 0 };
}

export async function getPaymentsPeriodTotalFromServer(
  startDate: string,
  endDate: string
): Promise<number | null> {
  if (!isSupabaseConfigured()) return null;

  const { data, error } = await supabase.rpc("get_payments_period_total", {
    p_start_date: startDate,
    p_end_date: endDate,
  });

  if (error) {
    if (isMissingRpc(error)) return null;
    console.error("get_payments_period_total:", error);
    return null;
  }

  return Number(data ?? 0);
}

/** Single row read for customer month bill — preferred over client-side calculation. */
export async function getCustomerPeriodSummaryFromServer(
  customerId: string,
  year: number,
  month: number
): Promise<CustomerPeriodSummary | null> {
  if (!isSupabaseConfigured()) return null;

  const { data, error } = await supabase.rpc("get_customer_period_summary", {
    p_customer_id: customerId,
    p_year: year,
    p_month: month,
  });

  if (error) {
    if (isMissingRpc(error)) {
      console.warn("get_customer_period_summary RPC not deployed yet — using app fallback");
      return null;
    }
    console.error("get_customer_period_summary:", error);
    return null;
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") return null;
  return parsePeriodSummaryRow(row as Record<string, unknown>);
}

/** Fast pending list — latest period closing_baki per customer (includes current month unpaid). */
export async function getPendingBalancesFastFromServer(): Promise<PendingBalanceRow[] | null> {
  if (!isSupabaseConfigured()) return null;

  const { data, error } = await supabase.rpc("get_pending_balances_fast");

  if (error) {
    if (isMissingRpc(error)) {
      console.warn("get_pending_balances_fast RPC not deployed yet — using app fallback");
      return null;
    }
    console.error("get_pending_balances_fast:", error);
    return null;
  }

  if (!Array.isArray(data)) return [];

  return data.map((row) => {
    const r = row as Record<string, unknown>;
    return {
      customerId: String(r.customer_id ?? ""),
      customerName: String(r.customer_name ?? ""),
      totalBill: Number(r.total_bill ?? 0),
      totalPaid: Number(r.total_paid ?? 0),
      remainingAmount: Number(r.remaining_amount ?? 0),
    };
  });
}

/** Sum precomputed period rows for billing dashboard month card. */
export async function getBillingMonthTotalsFromPeriodSummaries(
  year: number,
  month: number
): Promise<BillingPeriodTotals | null> {
  if (!isSupabaseConfigured()) return null;

  const { data, error } = await supabase
    .from("customer_period_summary")
    .select("total_milk_liters, milk_amount")
    .eq("year", year)
    .eq("month", month);

  if (error) {
    if (error.message?.includes("does not exist") || error.code === "42P01") {
      return null;
    }
    console.error("customer_period_summary month totals:", error);
    return null;
  }

  if (!data?.length) return { totalLiters: 0, totalAmount: 0 };

  let totalLiters = 0;
  let totalAmount = 0;
  for (const row of data) {
    totalLiters += Number(row.total_milk_liters ?? 0);
    totalAmount += Number(row.milk_amount ?? 0);
  }
  return { totalLiters, totalAmount };
}

/** Sum precomputed period rows for billing dashboard year card. */
export async function getBillingYearTotalsFromPeriodSummaries(
  year: number
): Promise<{ liters: number; amount: number; payments: number } | null> {
  if (!isSupabaseConfigured()) return null;

  const { data, error } = await supabase
    .from("customer_period_summary")
    .select("total_milk_liters, milk_amount, payments_amount")
    .eq("year", year);

  if (error) {
    if (error.message?.includes("does not exist") || error.code === "42P01") {
      return null;
    }
    console.error("customer_period_summary year totals:", error);
    return null;
  }

  if (!data?.length) return { liters: 0, amount: 0, payments: 0 };

  let liters = 0;
  let amount = 0;
  let payments = 0;
  for (const row of data) {
    liters += Number(row.total_milk_liters ?? 0);
    amount += Number(row.milk_amount ?? 0);
    payments += Number(row.payments_amount ?? 0);
  }
  return { liters, amount, payments };
}
