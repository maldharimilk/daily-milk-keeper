import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";

type StoreChannel = "google_play" | "apple";
type Plan = "monthly" | "yearly";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

function addPlanExpiry(plan: Plan): { start: string; expiry: string } {
  const start = new Date();
  const expiry = new Date(start);
  if (plan === "monthly") {
    expiry.setMonth(expiry.getMonth() + 1);
  } else {
    expiry.setFullYear(expiry.getFullYear() + 1);
  }
  return { start: start.toISOString(), expiry: expiry.toISOString() };
}

function planAmount(plan: Plan): number {
  return plan === "monthly" ? 299 : 2999;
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
        return res.status(200).json({
          success: true,
          active: existing.payment_status === "verified",
          message: "Purchase already recorded",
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

    const amount = planAmount(plan);
    const { start, expiry } = addPlanExpiry(plan);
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

    const userUpdate = {
      subscription_status: "active",
      subscription_plan: plan,
      subscription_expiry: expiry,
      subscription_start_date: start,
      updated_at: now,
    };

    let userUpdated = false;
    if (email) {
      const { error } = await supabase.from("users").update(userUpdate).eq("email", email);
      userUpdated = !error;
    }
    if (!userUpdated) {
      const { error } = await supabase
        .from("users")
        .update(userUpdate)
        .eq("mobile", cleanedMobile);
      if (error) {
        console.error("users subscription update:", error);
        return res.status(500).json({ error: "Payment saved but subscription update failed" });
      }
    }

    return res.status(200).json({
      success: true,
      active: true,
      message: "Subscription activated",
      expiry,
    });
  } catch (err) {
    console.error("verify-store-subscription:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}
