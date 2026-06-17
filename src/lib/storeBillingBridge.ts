import type { SubscriptionPlanId } from "./subscriptionPlans";
import { getStoreProductId } from "./subscriptionPlans";
import {
  getAppDistribution,
  getStoreBillingChannel,
  type StorePurchaseResult,
} from "./subscriptionPlatform";

export interface VerifyStoreSubscriptionResponse {
  success: boolean;
  active?: boolean;
  message?: string;
  error?: string;
}

export async function requestStorePurchase(
  plan: SubscriptionPlanId
): Promise<StorePurchaseResult> {
  const distribution = getAppDistribution();
  const productId = getStoreProductId(plan, distribution);
  const bridge = window.MaldhariNative;

  if (!bridge?.purchaseSubscription) {
    return {
      success: false,
      error:
        "In-app billing is not available. Update the app from Google Play or App Store.",
    };
  }

  try {
    return await bridge.purchaseSubscription(plan, productId);
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Purchase failed",
    };
  }
}

export async function verifyStorePurchaseOnServer(params: {
  mobile: string;
  email?: string;
  plan: SubscriptionPlanId;
  transactionId: string;
  receiptData?: string;
  productId?: string;
}): Promise<VerifyStoreSubscriptionResponse> {
  const channel = getStoreBillingChannel();
  if (!channel) {
    return { success: false, error: "Not a store build" };
  }

  const response = await fetch("/api/verify-store-subscription", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...params,
      channel,
    }),
  });

  const data = (await response.json()) as VerifyStoreSubscriptionResponse & {
    error?: string;
  };

  if (!response.ok) {
    return {
      success: false,
      error: data.error || data.message || "Verification failed",
    };
  }

  return data;
}

export async function purchaseAndVerifyStoreSubscription(
  plan: SubscriptionPlanId,
  user: { mobile: string; email?: string }
): Promise<VerifyStoreSubscriptionResponse> {
  const purchase = await requestStorePurchase(plan);

  if (!purchase.success || !purchase.transactionId) {
    return {
      success: false,
      error: purchase.error || "Purchase was cancelled",
    };
  }

  return verifyStorePurchaseOnServer({
    mobile: user.mobile,
    email: user.email,
    plan: purchase.plan || plan,
    transactionId: purchase.transactionId,
    receiptData: purchase.receiptData,
    productId: purchase.productId,
  });
}
