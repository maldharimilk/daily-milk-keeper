/**
 * Single subscription state on users table — source-agnostic.
 * Rule: only extend subscription when new period end > current expiry.
 */

export type SubscriptionPlan = "monthly" | "yearly";
export type SubscriptionSource = "upi" | "google_play" | "apple";

export interface SubscriptionPeriod {
  start: string;
  expiry: string;
}

export interface SubscriptionUserState {
  subscription_status?: string | null;
  subscription_expiry?: string | null;
  subscription_plan?: string | null;
  subscription_start_date?: string | null;
  subscription_source?: string | null;
}

export function planAmountInr(plan: SubscriptionPlan): number {
  return plan === "monthly" ? 299 : 2999;
}

/** Period from a reference date (default: now). */
export function computeSubscriptionPeriod(
  plan: SubscriptionPlan,
  from: Date = new Date()
): SubscriptionPeriod {
  const start = new Date(from);
  const expiry = new Date(start);
  if (plan === "monthly") {
    expiry.setMonth(expiry.getMonth() + 1);
  } else {
    expiry.setFullYear(expiry.getFullYear() + 1);
  }
  return { start: start.toISOString(), expiry: expiry.toISOString() };
}

/**
 * Latest payment wins: update users row only when new expiry extends access.
 * App access check uses subscription_expiry only — not payment source.
 */
export function buildSubscriptionUpdate(
  current: SubscriptionUserState,
  plan: SubscriptionPlan,
  source: SubscriptionSource,
  period: SubscriptionPeriod = computeSubscriptionPeriod(plan)
): { applied: boolean; patch: Record<string, string> } {
  const newExpiry = new Date(period.expiry);
  const currentExpiry = current.subscription_expiry
    ? new Date(current.subscription_expiry)
    : null;

  if (currentExpiry && !Number.isNaN(currentExpiry.getTime()) && currentExpiry >= newExpiry) {
    return { applied: false, patch: {} };
  }

  return {
    applied: true,
    patch: {
      subscription_status: "active",
      subscription_plan: plan,
      subscription_expiry: period.expiry,
      subscription_start_date: period.start,
      subscription_source: source,
      updated_at: new Date().toISOString(),
    },
  };
}

export function isSubscriptionValid(
  status: string | null | undefined,
  expiry: string | null | undefined,
  now: Date = new Date()
): boolean {
  if (status !== "active" || !expiry) return false;
  const expiryDate = new Date(expiry);
  return !Number.isNaN(expiryDate.getTime()) && expiryDate >= now;
}
