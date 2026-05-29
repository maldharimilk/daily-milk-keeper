/**
 * Run after pasting keys in .env:
 *   node scripts/verify-supabase.mjs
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

const env = loadEnv();
const url = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_ANON_KEY;

if (!url || url.includes("YOUR") || !key || key.includes("PASTE")) {
  console.error("\n❌ Fix .env first:");
  console.error("   VITE_SUPABASE_URL=https://diecyoipuluervmwbwsx.supabase.co");
  console.error("   VITE_SUPABASE_ANON_KEY=<from Supabase → Settings → API → anon public>\n");
  process.exit(1);
}

console.log("URL:", url);
console.log("Testing connection...\n");

const res = await fetch(`${url}/rest/v1/users?select=mobile&limit=1`, {
  headers: {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "x-user-mobile": "0000000000",
  },
});

if (res.status === 401) {
  console.error("❌ Invalid anon key — copy the correct key from Supabase → Settings → API");
  process.exit(1);
}

if (res.status === 404 || res.status === 406) {
  console.log("✅ API key works, but users table missing.");
  console.log("   → Run NEW_SUPABASE_SETUP.sql in Supabase SQL Editor\n");
  process.exit(0);
}

if (!res.ok) {
  const body = await res.text();
  console.error(`❌ HTTP ${res.status}:`, body.slice(0, 200));
  process.exit(1);
}

const rows = await res.json();
console.log("✅ Connected to Supabase");
console.log("✅ users table exists (sample query ok)");
console.log("   Rows returned:", Array.isArray(rows) ? rows.length : rows);
console.log("\nNext: npm run dev → register → add a customer\n");
