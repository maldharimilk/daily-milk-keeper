import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";
import {
  buildSubscriptionUpdate,
  computeSubscriptionPeriod,
  planAmountInr,
  type SubscriptionUserState,
} from "../src/lib/subscriptionActivation";

type StoreChannel = "google_play" | "apple";
type Plan = "monthly" | "yearly";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

async function loadUserSubscription(
  supabase: ReturnType<typeof createClient>,
  cleanedMobile: string,
  email?: string
): Promise<SubscriptionUserState | null> {
  if (email) {
    const { data } = await supabase
      .from("users")
      .select(
        "subscription_status, subscription_expiry, subscription_plan, subscription_start_date, subscription_source"
      )
      .eq("email", email)
      .maybeSingle();
    if (data) return data as SubscriptionUserState;
  }

  const { data } = await supabase
    .from("users")
    .select(
      "subscription_status, subscription_expiry, subscription_plan, subscription_start_date, subscription_source"
    )
    .eq("mobile", cleanedMobile)
    .maybeSingle();

  return (data as SubscriptionUserState) ?? null;
}

async function patchUserSubscription(
  supabase: ReturnType<typeof createClient>,
  cleanedMobile: string,
  email: string | undefined,
  patch: Record<string, string>
): Promise<boolean> {
  if (email) {
    const { error, data } = await supabase
      .from("users")
      .update(patch)
      .eq("email", email)
      .select("mobile");
    if (!error && data && data.length > 0) return true;
  }

  const { error, data } = await supabase
    .from("users")
    .update(patch)
    .eq("mobile", cleanedMobile)
    .select("mobile");

  return !error && !!data && data.length > 0;
}

async function verifyGooglePlayPurchase(
  packageName: string,
  productId: string,
  purchaseToken: string
): Promise<boolean> {
  const serviceAccountJson = process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON;
  if (!serviceAccountJson) {
    return process.env.STORE_BILLING_DEV_MODE === "true";
  }

  try {
    const credentials = JSON.parse(serviceAccountJson) as {
      client_email: string;
      private_key: string;
    };

    const { GoogleAuth } = await import("google-auth-library");
    const auth = new GoogleAuth({
      credentials,
      scopes: ["https://www.googleapis.com/auth/androidpublisher"],
    });
    const client = await auth.getClient();
    const accessToken = await client.getAccessToken();
    if (!accessToken.token) return false;

    const url =
      `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/` +
      `${encodeURIComponent(packageName)}/purchases/subscriptions/` +
      `${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}`;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken.token}` },
    });

    if (!res.ok) {
      console.error("Google Play verify failed:", res.status, await res.text());
      return false;
    }

    const body = (await res.json()) as { paymentState?: number };
    // paymentState 1 = received, 2 = free trial
    return body.paymentState === 1 || body.paymentState === 2;
  } catch (err) {
    console.error("Google Play verification error:", err);
    return false;
  }
}

async function verifyAppleReceipt(receiptData: string): Promise<boolean> {
  const sharedSecret = process.env.APPLE_SHARED_SECRET;
  if (!sharedSecret) {
    return process.env.STORE_BILLING_DEV_MODE === "true";
  }

  const endpoints = [
    "https://buy.itunes.apple.com/verifyReceipt",
    "https://sandbox.itunes.apple.com/verifyReceipt",
  ];

  for (const endpoint of endpoints) {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        "receipt-data": receiptData,
        password: sharedSecret,
        "exclude-old-transactions": true,
      }),
    });

    if (!res.ok) continue;
    const body = (await res.json()) as { status?: number };
    if (body.status === 0) return true;
    if (body.status === 21007) continue; // sandbox receipt on production — try sandbox
  }

  return false;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const {
    mobile,
    email,
    plan,
    channel,
    transactionId,
    receiptData,
    productId,
  } = req.body as {
    mobile?: string;
    email?: string;
    plan?: Plan;
    channel?: StoreChannel;
    transactionId?: string;
    receiptData?: string;
    productId?: string;
  };

  if (!mobile || !plan || !channel || !transactionId) {
    return res.status(400).json({
      error: "mobile, plan, channel, and transactionId are required",
    });
  }

  if (plan !== "monthly" && plan !== "yearly") {
    return res.status(400).json({ error: "Invalid plan" });
  }

  if (channel !== "google_play" && channel !== "apple") {
    return res.status(400).json({ error: "Invalid channel" });
  }

  if (!supabaseUrl || !supabaseServiceKey) {
    return res.status(500).json({ error: "Supabase not configured" });
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey);
  const cleanedMobile = mobile.replace(/\D/g, "");

  try {
    const { data: existing } = await supabase
      .from("subscription_payments")
      .select("id, user_id, payment_status")
      .eq("transaction_id", transactionId)
      .maybeSingle();

    if (existing) {
      if (existing.user_id === cleanedMobile) {
        const current = await loadUserSubscription(supabase, cleanedMobile, email);
        return res.status(200).json({
          success: true,
          active: current?.subscription_status === "active",
          message: "Purchase already recorded",
          expiry: current?.subscription_expiry ?? null,
        });
      }
      return res.status(409).json({ error: "Transaction already used" });
    }

    let verified = false;

    if (channel === "google_play") {
      const packageName = process.env.GOOGLE_PLAY_PACKAGE_NAME || "in.maldhari.app";
      if (!productId) {
        return res.status(400).json({ error: "productId required for Google Play" });
      }
      verified = await verifyGooglePlayPurchase(packageName, productId, transactionId);
    } else {
      if (!receiptData) {
        return res.status(400).json({ error: "receiptData required for Apple" });
      }
      verified = await verifyAppleReceipt(receiptData);
    }

    if (!verified) {
      return res.status(402).json({
        error:
          "Could not verify store purchase. Check Play Console / App Store Connect setup.",
      });
    }

    const amount = planAmountInr(plan);
    const period = computeSubscriptionPeriod(plan);
    const now = new Date().toISOString();

    const paymentRow: Record<string, unknown> = {
      user_id: cleanedMobile,
      user_email: email || null,
      plan,
      amount,
      transaction_id: transactionId,
      upi_id: null,
      payment_status: "verified",
      verified_at: now,
      verified_by: channel,
      payment_date: now,
      period_start: period.start,
      period_end: period.expiry,
    };

    // Optional column — ignored if migration not run yet
    paymentRow.payment_channel = channel;
    if (productId) paymentRow.store_product_id = productId;

    const { error: paymentError } = await supabase
      .from("subscription_payments")
      .insert(paymentRow);

    if (paymentError) {
      console.error("subscription_payments insert:", paymentError);
      return res.status(500).json({ error: "Failed to save payment" });
    }

    const current = (await loadUserSubscription(supabase, cleanedMobile, email)) ?? {};
    const source = channel === "google_play" ? "google_play" : "apple";
    const { applied, patch } = buildSubscriptionUpdate(current, plan, source, period);

    if (applied) {
      const userUpdated = await patchUserSubscription(
        supabase,
        cleanedMobile,
        email,
        patch
      );
      if (!userUpdated) {
        console.error("users subscription update failed");
        return res.status(500).json({ error: "Payment saved but subscription update failed" });
      }
    }

    const effectiveExpiry = applied
      ? period.expiry
      : current.subscription_expiry ?? period.expiry;

    return res.status(200).json({
      success: true,
      active: true,
      extended: applied,
      message: applied
        ? "Subscription activated"
        : "Payment recorded; existing subscription already valid longer",
      expiry: effectiveExpiry,
    });
  } catch (err) {
    console.error("verify-store-subscription:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}
