/** How the app is distributed — drives which subscription payment UI to show. */
export type AppDistribution = "web" | "google-play" | "apple";

export type StoreBillingChannel = "google_play" | "apple";

export interface MaldhariNativeBridge {
  platform: AppDistribution;
  /** Flutter / Capacitor calls this when user taps Subscribe in store builds. */
  purchaseSubscription?: (
    plan: "monthly" | "yearly",
    productId: string
  ) => Promise<StorePurchaseResult>;
  /** Optional: restore previous Play / App Store purchases. */
  restorePurchases?: () => Promise<StorePurchaseResult[]>;
}

export interface StorePurchaseResult {
  success: boolean;
  plan?: "monthly" | "yearly";
  productId?: string;
  /** Google Play purchase token or Apple transaction / receipt id */
  transactionId?: string;
  /** Raw receipt for Apple server verification (base64) */
  receiptData?: string;
  error?: string;
}

declare global {
  interface Window {
    MaldhariNative?: MaldhariNativeBridge;
  }
}

const VALID_DISTRIBUTIONS: AppDistribution[] = ["web", "google-play", "apple"];

function normalizeDistribution(value: string | undefined | null): AppDistribution | null {
  if (!value) return null;
  const v = value.trim().toLowerCase() as AppDistribution;
  return VALID_DISTRIBUTIONS.includes(v) ? v : null;
}

/**
 * Detect distribution channel:
 * 1. Native bridge (Flutter WebView / Capacitor)
 * 2. VITE_APP_DISTRIBUTION build flag
 * 3. ?distribution= query param (testing)
 * 4. Default: web (UPI on maldhari.in)
 */
export function getAppDistribution(): AppDistribution {
  if (typeof window !== "undefined") {
    const fromBridge = normalizeDistribution(window.MaldhariNative?.platform);
    if (fromBridge && fromBridge !== "web") {
      return fromBridge;
    }

    const fromQuery = normalizeDistribution(
      new URLSearchParams(window.location.search).get("distribution")
    );
    if (fromQuery) {
      return fromQuery;
    }
  }

  const fromEnv = normalizeDistribution(import.meta.env.VITE_APP_DISTRIBUTION);
  if (fromEnv) {
    return fromEnv;
  }

  return "web";
}

export function usesUpiSubscription(): boolean {
  return getAppDistribution() === "web";
}

export function usesStoreBilling(): boolean {
  const d = getAppDistribution();
  return d === "google-play" || d === "apple";
}

export function getStoreBillingChannel(): StoreBillingChannel | null {
  const d = getAppDistribution();
  if (d === "google-play") return "google_play";
  if (d === "apple") return "apple";
  return null;
}

export function getStoreDisplayName(): string {
  const d = getAppDistribution();
  if (d === "google-play") return "Google Play";
  if (d === "apple") return "App Store";
  return "Web";
}
