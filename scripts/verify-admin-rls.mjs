/**
 * Verify admin RLS: with admin mobile header, should see ALL users (not just one).
 * Run: node scripts/verify-admin-rls.mjs
 * Requires FIX_ADMIN_PANEL_RLS.sql applied in Supabase.
 */
import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = resolve(__dirname, "../.env");

function loadEnv() {
  const text = readFileSync(envPath, "utf8");
  const env = {};
  for (const line of text.split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i === -1) continue;
    env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
  }
  return env;
}

const ADMIN_MOBILE = "9825963117";
const env = loadEnv();
const url = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_ANON_KEY;

if (!url || !key || key.includes("PASTE")) {
  console.error("Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env");
  process.exit(1);
}

const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  "x-user-mobile": ADMIN_MOBILE,
  "Content-Type": "application/json",
};

console.log("Testing admin RLS with mobile:", ADMIN_MOBILE);

const usersRes = await fetch(`${url}/rest/v1/users?select=mobile,name,subscription_status`, {
  headers: { ...headers, Prefer: "count=exact" },
});
const users = await usersRes.json();
const userCount = usersRes.headers.get("content-range")?.split("/")[1] ?? users.length;

if (!usersRes.ok) {
  console.error("users query failed:", users);
  console.error("\nRun FIX_ADMIN_PANEL_RLS.sql in Supabase SQL Editor.\n");
  process.exit(1);
}

console.log(`users visible to admin: ${userCount}`);
if (Array.isArray(users) && users.length > 0) {
  users.slice(0, 5).forEach((u) => console.log(`  - ${u.mobile} (${u.name || "no name"}) ${u.subscription_status || ""}`));
}

const payRes = await fetch(
  `${url}/rest/v1/subscription_payments?select=id,user_id,payment_status,plan&order=created_at.desc&limit=5`,
  { headers }
);
const payments = await payRes.json();

if (!payRes.ok) {
  console.error("subscription_payments query failed:", payments);
  process.exit(1);
}

console.log(`recent payments visible to admin: ${Array.isArray(payments) ? payments.length : 0}`);
if (Array.isArray(payments)) {
  payments.forEach((p) =>
    console.log(`  - ${p.user_id} ${p.plan} ${p.payment_status}`)
  );
}

if (Number(userCount) <= 1) {
  console.warn(
    "\nOnly 1 user visible. Either only one signup exists, OR FIX_ADMIN_PANEL_RLS.sql was not run yet.\n"
  );
  process.exit(0);
}

console.log("\nAdmin RLS looks OK (multiple users visible).\n");
