import type { AppDistribution } from "./subscriptionPlatform";

export type SubscriptionPlanId = "monthly" | "yearly";

export interface SubscriptionPlan {
  id: SubscriptionPlanId;
  priceInr: number;
  period: "month" | "year";
  googlePlayProductId: string;
  appleProductId: string;
  popular?: boolean;
  savingsLabel?: string;
}

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: "monthly",
    priceInr: 299,
    period: "month",
    googlePlayProductId:
      import.meta.env.VITE_GOOGLE_PLAY_MONTHLY_SKU || "maldhari_monthly",
    appleProductId: import.meta.env.VITE_APPLE_MONTHLY_SKU || "maldhari_monthly",
  },
  {
    id: "yearly",
    priceInr: 2999,
    period: "year",
    googlePlayProductId:
      import.meta.env.VITE_GOOGLE_PLAY_YEARLY_SKU || "maldhari_yearly",
    appleProductId: import.meta.env.VITE_APPLE_YEARLY_SKU || "maldhari_yearly",
    popular: true,
    savingsLabel: "Save 17%",
  },
];

export function getSubscriptionPlan(planId: SubscriptionPlanId): SubscriptionPlan | undefined {
  return SUBSCRIPTION_PLANS.find((p) => p.id === planId);
}

export function getStoreProductId(
  planId: SubscriptionPlanId,
  distribution: AppDistribution
): string {
  const plan = getSubscriptionPlan(planId);
  if (!plan) return planId;
  if (distribution === "google-play") return plan.googlePlayProductId;
  if (distribution === "apple") return plan.appleProductId;
  return planId;
}
