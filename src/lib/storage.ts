import { Customer, DailyEntry, Payment, BillItem, DairyPurchase } from "@/types/milk";
import { computeCustomerLifetimeBalance } from "@/lib/customerBillUtils";
import { getPendingBalancesFastFromServer } from "@/lib/billingAggregateService";
import {
  compactCustomerOrders,
  hasDuplicateOrGappedOrders,
  moveCustomerToOrder,
} from "@/lib/customerOrderUtils";
import { supabaseUserService, supabaseCustomerService, supabaseEntryService, supabasePaymentService, supabaseBillItemService, supabaseDairyPurchaseService } from "./supabaseService";

// Helper to get current user ID (re-export from supabaseService for use in storage.ts)
const getCurrentUserId = (): string | null => {
  const userData = localStorage.getItem('milk_user');
  if (userData) {
    try {
      const user = JSON.parse(userData);
      return user.mobile ? normalizeMobile(user.mobile) : null;
    } catch (e) {
      console.error("Error parsing user data:", e);
      return null;
    }
  }
  return null;
};

const CUSTOMERS_KEY = "milk_customers";
const ENTRIES_KEY = "milk_entries";
const PAYMENTS_KEY = "milk_payments";
const BILL_ITEMS_KEY = "milk_bill_items";
const DAIRY_PURCHASES_KEY = "milk_dairy_purchases";
const USER_KEY = "milk_user";

/**
 * Keep numeric mobile numbers normalized, but preserve email-style/alphanumeric IDs.
 * Some accounts use email prefix as user_id (e.g. "maldhari.in"), which must not become empty.
 */
const normalizeMobile = (mobile: string): string => {
  const raw = String(mobile || "").trim();
  if (!raw) return "";
  if (/[a-z]/i.test(raw)) return raw.toLowerCase();
  const digits = raw.replace(/\D/g, "");
  return digits || raw.toLowerCase();
};

// Check if Supabase is configured
const isSupabaseConfigured = (): boolean => {
  return !!(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);
};

// User/Auth functions
export interface User {
  mobile: string; // Mobile number or email prefix for email users
  email?: string; // Email address for email/Google auth users
  name?: string;
  businessName?: string; // Custom business/farm name for PDF bills
  upiId?: string; // User's UPI ID for payment QR codes in bills
  upiQrImage?: string; // Uploaded UPI QR image (data URL) for PDF bills
  /** Default ₹/L per dairy purchase brand (tabelethi, cow, etc.) */
  dairyBrandDefaultPrices?: Record<string, number>;
  registeredAt: string;
  language?: "en" | "gu";
  subscriptionStatus?: "active" | "inactive" | "expired";
  subscriptionPlan?: "monthly" | "yearly";
  subscriptionExpiry?: string; // ISO date string
  subscriptionStartDate?: string; // ISO date string
  passwordHash?: string; // Hashed password/MPIN (for mobile OTP users only)
  authProvider?: "email" | "google" | "mobile"; // Authentication method
  deliveryAccessToken?: string; // Unique token for delivery boy/helper access
}

// ============================================
// USER FUNCTIONS - SUPABASE FIRST
// ============================================

export const getUser = (): User | null => {
  const data = localStorage.getItem(USER_KEY);
  if (!data) return null;
  const user = JSON.parse(data) as User;
  if (user.mobile) {
    user.mobile = normalizeMobile(user.mobile);
  }
  delete user.passwordHash;
  return user;
};

export const getUserAsync = async (): Promise<User | null> => {
  // SUPABASE FIRST: Always fetch from Supabase if configured
  if (isSupabaseConfigured()) {
    try {
      const user = getUser();
      if (user?.mobile) {
        const supabaseUser = await supabaseUserService.getUser(user.mobile);
        if (supabaseUser) {
          // Cache in localStorage for quick access
          localStorage.setItem(USER_KEY, JSON.stringify(supabaseUser));
          return supabaseUser;
        }
      }
    } catch (error) {
      console.error("Error fetching user from Supabase:", error);
    }
  }
  
  // Fallback to localStorage only if Supabase fails
  return getUser();
};

export const saveUser = async (user: User): Promise<void> => {
  if (user.mobile) {
    user.mobile = normalizeMobile(user.mobile);
  }
  // SUPABASE FIRST: Try to save to Supabase, but don't fail if it doesn't work
  // This ensures the app works even if Supabase is temporarily unavailable
  if (isSupabaseConfigured()) {
    try {
      const success = await supabaseUserService.saveUser(user);
      if (!success) {
        console.warn("Supabase save failed, but continuing with localStorage save");
      }
    } catch (error) {
      // CRITICAL FIX: Don't throw - log and continue
      // This prevents breaking the app when Supabase fails
      console.error("Error saving user to Supabase:", error);
      console.warn("Continuing with localStorage save despite Supabase error");
    }
  }
  
  // ALWAYS save to localStorage (even if Supabase fails)
  // Never store PIN hash on device — login always checks server
  const { passwordHash: _omit, ...safeUser } = user;
  localStorage.setItem(USER_KEY, JSON.stringify(safeUser));
};

export const saveUserAsync = async (user: User): Promise<void> => {
  await saveUser(user);
};

/** Save one or more dairy brand default prices on the logged-in user profile. */
export const saveDairyBrandDefaultPrices = async (
  prices: Record<string, number>
): Promise<User | null> => {
  const user = getUser();
  if (!user) return null;

  const merged: Record<string, number> = {
    ...(user.dairyBrandDefaultPrices || {}),
  };
  for (const [brand, price] of Object.entries(prices)) {
    if (price > 0) merged[brand] = price;
    else delete merged[brand];
  }

  const updated: User = {
    ...user,
    dairyBrandDefaultPrices: merged,
  };
  await saveUser(updated);
  return updated;
};

export const clearUser = (): void => {
  localStorage.removeItem(USER_KEY);
};

export const userExists = async (mobile: string): Promise<boolean> => {
  // SUPABASE FIRST: Check Supabase first
  if (isSupabaseConfigured()) {
    const supabaseUser = await supabaseUserService.getUser(mobile);
    if (supabaseUser) {
      return true;
    }
  }
  
  // Fallback to localStorage
  const data = localStorage.getItem(USER_KEY);
  if (data) {
    const user = JSON.parse(data);
    if (user.mobile === mobile) {
      return true;
    }
  }
  
  return false;
};

export const verifyPassword = async (mobile: string, password: string): Promise<boolean> => {
  try {
    const response = await fetch('/api/login-with-pin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile: mobile.replace(/\D/g, ""), pin: password }),
    });
    const data = await response.json();
    return response.ok && data.success === true;
  } catch {
    return false;
  }
};

// ============================================
// CUSTOMER FUNCTIONS - SUPABASE FIRST
// ============================================

export const getCustomers = (): Customer[] => {
  const data = localStorage.getItem(CUSTOMERS_KEY);
  const customers = data ? JSON.parse(data) : [];
  // CRITICAL: Filter out soft-deleted customers (only return active customers)
  return customers.filter((c: Customer) => !c.deletedAt);
};

/** Push phone-only local customers to Supabase (fixes FK errors on daily entries). */
let customersSyncInFlight: Promise<Customer[]> | null = null;

const doSyncLocalCustomersToSupabase = async (): Promise<Customer[]> => {
  if (!isSupabaseConfigured()) return getCustomers();

  const currentUser = getUser();
  if (!currentUser?.mobile) return getCustomers();

  await saveUser(currentUser);

  const localCustomers = getCustomers();
  let supabaseCustomers: Customer[];
  try {
    supabaseCustomers = await supabaseCustomerService.getCustomers();
  } catch (error) {
    console.error("syncLocalCustomersToSupabase: fetch failed, using cache", error);
    return localCustomers;
  }

  if (hasDuplicateOrGappedOrders(supabaseCustomers)) {
    supabaseCustomers = compactCustomerOrders(supabaseCustomers);
    await Promise.all(
      supabaseCustomers
        .filter((c) => c.order != null)
        .map((c) => supabaseCustomerService.saveCustomer(c))
    ).catch((err) => console.warn("compactCustomerOrders sync:", err));
  }
  const supabaseIds = new Set(supabaseCustomers.map((c) => c.id));

  const missingOnServer = localCustomers.filter((c) => !supabaseIds.has(c.id));
  if (missingOnServer.length === 0) {
    const merged = mergeCustomerCatalogs(localCustomers, supabaseCustomers);
    if (merged.length > 0) {
      localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(merged));
      return merged;
    }
    return localCustomers;
  }

  console.log(
    `syncLocalCustomersToSupabase: uploading ${missingOnServer.length} customer(s) for ${currentUser.mobile}`
  );

  for (const customer of missingOnServer) {
    const ok = await supabaseCustomerService.saveCustomer(customer);
    if (!ok) {
      console.warn(`Could not sync customer "${customer.name}" — keeping local cache`);
      return localCustomers.length > 0 ? localCustomers : supabaseCustomers;
    }
  }

  try {
    supabaseCustomers = await supabaseCustomerService.getCustomers();
  } catch {
    return mergeCustomerCatalogs(localCustomers, []);
  }
  const merged = mergeCustomerCatalogs(localCustomers, supabaseCustomers);
  if (merged.length > 0) {
    localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(merged));
    return merged;
  }
  return localCustomers;
};

/** Pull customers from server and merge into cache (read path — no upload). */
export const refreshCustomersFromServer = async (): Promise<Customer[]> => {
  const localCustomers = getCustomers();
  if (!isSupabaseConfigured()) return localCustomers;

  try {
    const remote = await supabaseCustomerService.getCustomers();
    const merged = mergeCustomerCatalogs(localCustomers, remote);
    if (merged.length > 0) {
      localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(merged));
      return merged;
    }
    return localCustomers;
  } catch (error) {
    console.error("refreshCustomersFromServer:", error);
    return localCustomers;
  }
};
/** Sync customers with server; dedupes concurrent calls and never returns empty if cache has data. */
export const syncLocalCustomersToSupabase = async (): Promise<Customer[]> => {
  if (customersSyncInFlight) {
    return customersSyncInFlight;
  }
  customersSyncInFlight = doSyncLocalCustomersToSupabase().finally(() => {
    customersSyncInFlight = null;
  });
  return customersSyncInFlight;
};

let syncAllInFlight: Promise<void> | null = null;
let lastSyncAllAt = 0;
const SYNC_ALL_MIN_INTERVAL_MS = 3 * 60 * 1000;

/** Notify UI that background cache was refreshed (optional listen in pages). */
export const notifyDataCacheUpdated = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("maldhari-cache-updated"));
  }
};

const entryDayKey = (customerId: string, date: string) =>
  `${customerId}:${normalizeEntryDateStr(date)}`;

export const normalizeEntryDateStr = (date: string): string =>
  String(date).slice(0, 10);

const parseEntryDate = (date: string): Date =>
  new Date(normalizeEntryDateStr(date) + "T12:00:00");

/** Dev trace: which code path wrote milk entries (check console when totals change unexpectedly). */
const logEntryWrite = (label: string, detail?: string) => {
  const stack = new Error().stack?.split("\n").slice(2, 6).join("\n") ?? "";
  console.warn(`[Maldhari entry write] ${label}${detail ? ` — ${detail}` : ""}`, stack);
};

/** Merge local + server customers (server wins on same id; keeps local-only until synced). */
export const mergeCustomerCatalogs = (local: Customer[], remote: Customer[]): Customer[] => {
  const map = new Map<string, Customer>();
  for (const c of local) {
    if (!c.deletedAt) map.set(c.id, c);
  }
  for (const c of remote) {
    if (!c.deletedAt) map.set(c.id, c);
  }
  return Array.from(map.values());
};

/** One row per customer per day (last wins if duplicates in cache). */
export const dedupeEntriesByCustomerDate = (entries: DailyEntry[]): DailyEntry[] => {
  const map = new Map<string, DailyEntry>();
  for (const e of entries) {
    map.set(entryDayKey(e.customerId, e.date), e);
  }
  return Array.from(map.values());
};

/** Use server row id when the same customer+date already exists. */
export const reconcileEntriesWithCatalog = (
  entries: DailyEntry[],
  catalog: DailyEntry[]
): DailyEntry[] => {
  const byKey = new Map(catalog.map((e) => [entryDayKey(e.customerId, e.date), e]));
  return entries.map((e) => {
    const existing = byKey.get(entryDayKey(e.customerId, e.date));
    if (existing) {
      return { ...e, id: existing.id, createdAt: existing.createdAt ?? e.createdAt };
    }
    return e;
  });
};

/** Compare milk liters (ignores id / createdAt). */
export const dailyEntryValuesEqual = (a: DailyEntry, b: DailyEntry): boolean => {
  const n = (v: number | undefined | null) => Number(v ?? 0);
  return (
    n(a.morningLtr) === n(b.morningLtr) &&
    n(a.eveningLtr) === n(b.eveningLtr) &&
    n(a.totalLtr) === n(b.totalLtr) &&
    n(a.cowMorningLtr) === n(b.cowMorningLtr) &&
    n(a.cowEveningLtr) === n(b.cowEveningLtr) &&
    n(a.buffaloMorningLtr) === n(b.buffaloMorningLtr) &&
    n(a.buffaloEveningLtr) === n(b.buffaloEveningLtr)
  );
};

/** Merge local + server rows; server wins when both exist (avoids stale laptop cache overwriting mobile saves). */
const mergeEntryCatalogs = (local: DailyEntry[], remote: DailyEntry[]): DailyEntry[] => {
  const map = new Map<string, DailyEntry>();
  for (const e of local) {
    map.set(entryDayKey(e.customerId, e.date), e);
  }
  for (const e of remote) {
    map.set(entryDayKey(e.customerId, e.date), e);
  }
  return Array.from(map.values());
};

/** Local rows not yet on server (safe to upload on sync). */
const entriesMissingOnServer = (
  local: DailyEntry[],
  remoteByKey: Map<string, DailyEntry>
): DailyEntry[] =>
  local.filter(
    (entry) => !remoteByKey.has(entryDayKey(entry.customerId, entry.date))
  );

/** Pull server entries; upload only local rows missing on server (never overwrite server on open). */
export const syncLocalEntriesToSupabase = async (): Promise<DailyEntry[]> => {
  if (!isSupabaseConfigured()) return getEntries();

  const currentUser = getUser();
  if (!currentUser?.mobile) return getEntries();

  await syncLocalCustomersToSupabase();

  const localEntries = dedupeEntriesByCustomerDate(getEntries());
  const remoteEntries = await supabaseEntryService.getEntries();
  const remoteByKey = new Map(
    remoteEntries.map((e) => [entryDayKey(e.customerId, e.date), e])
  );

  const reconciledLocal = reconcileEntriesWithCatalog(localEntries, remoteEntries);
  const missingOnServer = entriesMissingOnServer(reconciledLocal, remoteByKey);

  if (missingOnServer.length > 0) {
    logEntryWrite(
      "syncLocalEntriesToSupabase → supabaseEntryService.saveEntries",
      `${missingOnServer.length} new row(s) for ${currentUser.mobile}`
    );
    await supabaseEntryService.saveEntries(missingOnServer);
    const refreshed = await supabaseEntryService.getEntries();
    const merged = mergeEntryCatalogs(reconciledLocal, refreshed);
    localStorage.setItem(ENTRIES_KEY, JSON.stringify(merged));
    return merged;
  }

  // Server wins when local liters differ — avoids phone vs laptop overwriting each other.
  const merged = mergeEntryCatalogs(reconciledLocal, remoteEntries);
  localStorage.setItem(ENTRIES_KEY, JSON.stringify(merged));
  return merged;
};

/** Upload local payments missing on Supabase. */
export const syncLocalPaymentsToSupabase = async (): Promise<Payment[]> => {
  if (!isSupabaseConfigured()) return getPayments();

  const currentUser = getUser();
  if (!currentUser?.mobile) return getPayments();

  await syncLocalCustomersToSupabase();

  const localPayments = getPayments();
  const remotePayments = await supabasePaymentService.getPayments();
  const remoteIds = new Set(remotePayments.map((p) => p.id));
  const missing = localPayments.filter((p) => !remoteIds.has(p.id));

  if (missing.length === 0) {
    if (remotePayments.length > 0) {
      localStorage.setItem(PAYMENTS_KEY, JSON.stringify(remotePayments));
      return remotePayments;
    }
    return localPayments;
  }

  console.log(
    `syncLocalPaymentsToSupabase: uploading ${missing.length} payment(s) for ${currentUser.mobile}`
  );

  for (const payment of missing) {
    const ok = await supabasePaymentService.savePayment(payment);
    if (!ok) {
      throw new Error("Could not sync payments to server.");
    }
  }

  const refreshed = await supabasePaymentService.getPayments();
  if (refreshed.length > 0) {
    localStorage.setItem(PAYMENTS_KEY, JSON.stringify(refreshed));
    return refreshed;
  }
  return localPayments;
};

/** Upload local bill items missing on Supabase. */
export const syncLocalBillItemsToSupabase = async (): Promise<BillItem[]> => {
  if (!isSupabaseConfigured()) return getBillItems();

  const currentUser = getUser();
  if (!currentUser?.mobile) return getBillItems();

  await syncLocalCustomersToSupabase();

  const localItems = getBillItems();
  const remoteItems = await supabaseBillItemService.getBillItems();
  const remoteIds = new Set(remoteItems.map((i) => i.id));
  const missing = localItems.filter((i) => !remoteIds.has(i.id));

  if (missing.length === 0) {
    if (remoteItems.length > 0) {
      localStorage.setItem(BILL_ITEMS_KEY, JSON.stringify(remoteItems));
      return remoteItems;
    }
    return localItems;
  }

  for (const item of missing) {
    await supabaseBillItemService.saveBillItem(item);
  }

  const refreshed = await supabaseBillItemService.getBillItems();
  if (refreshed.length > 0) {
    localStorage.setItem(BILL_ITEMS_KEY, JSON.stringify(refreshed));
    return refreshed;
  }
  return localItems;
};

/** Sync all user data to Supabase (call on login and before critical saves). */
export const syncAllUserDataToSupabase = async (force = false): Promise<void> => {
  if (!isSupabaseConfigured()) return;
  const currentUser = getUser();
  if (!currentUser?.mobile) return;

  const now = Date.now();
  if (!force && now - lastSyncAllAt < SYNC_ALL_MIN_INTERVAL_MS) {
    if (syncAllInFlight) return syncAllInFlight;
    return;
  }
  if (syncAllInFlight) return syncAllInFlight;

  syncAllInFlight = (async () => {
    try {
      await saveUser(currentUser);
      await syncLocalCustomersToSupabase();
      await syncLocalEntriesToSupabase();
      await syncLocalPaymentsToSupabase();
      await syncLocalBillItemsToSupabase();
      await getDairyPurchasesAsync();
      lastSyncAllAt = Date.now();
      notifyDataCacheUpdated();
    } finally {
      syncAllInFlight = null;
    }
  })();

  return syncAllInFlight;
};

export const getCustomersAsync = async (options?: {
  /** Wait for Supabase before returning (use after add/save customer). */
  waitForServer?: boolean;
}): Promise<Customer[]> => {
  const currentUser = getUser();
  if (!currentUser) {
    console.warn("getCustomersAsync: No user logged in");
    return [];
  }
  const localCustomers = getCustomers();

  if (isSupabaseConfigured()) {
    try {
      if (options?.waitForServer || localCustomers.length === 0) {
        const merged = await refreshCustomersFromServer();
        syncLocalCustomersToSupabase().catch(console.error);
        return merged.length > 0 ? merged : localCustomers;
      }

      // Fast path: return cache now; refresh quietly for other devices / new customers
      refreshCustomersFromServer()
        .then(() => notifyDataCacheUpdated())
        .catch((error) =>
          console.error(`getCustomersAsync background refresh for ${currentUser.mobile}:`, error)
        );
      syncLocalCustomersToSupabase().catch(console.error);
      return localCustomers;
    } catch (error) {
      console.error(`getCustomersAsync: Supabase error for ${currentUser.mobile}:`, error);
      if (localCustomers.length > 0) {
        return localCustomers;
      }
      throw error;
    }
  }

  return localCustomers;
};

export const getDeletedCustomersAsync = async (): Promise<Customer[]> => {
  // SUPABASE FIRST: Always fetch deleted customers from Supabase if configured
  if (isSupabaseConfigured()) {
    try {
      return await supabaseCustomerService.getDeletedCustomers();
    } catch (error) {
      console.error("Error fetching deleted customers from Supabase:", error);
      return [];
    }
  }
  
  // Fallback: Get from localStorage (customers with deletedAt)
  const allCustomers = JSON.parse(localStorage.getItem(CUSTOMERS_KEY) || '[]') as Customer[];
  return allCustomers.filter((c) => c.deletedAt);
};

export const saveCustomers = async (customers: Customer[]): Promise<void> => {
  // SUPABASE FIRST: Save all customers to Supabase first, await completion
  if (isSupabaseConfigured()) {
    try {
      await Promise.all(customers.map(c => supabaseCustomerService.saveCustomer(c)));
    } catch (error) {
      console.error("Error saving customers to Supabase:", error);
      throw error; // Don't continue if Supabase save fails
    }
  }
  
  // Then cache in localStorage
  localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(customers));
};

export const addCustomer = async (customer: Customer, position?: number): Promise<void> => {
  // Check if user is logged in
  const currentUser = getUser();
  if (!currentUser) {
    const error = new Error("User not logged in. Please log in and try again.");
    console.error("addCustomer: No user logged in", error);
    throw error;
  }

  // Ensure users row exists (customers.user_id FK → users.mobile)
  if (isSupabaseConfigured()) {
    await saveUser(currentUser);
  }
  
  // Validate customer data
  if (!customer.name || !customer.name.trim()) {
    throw new Error("Customer name is required.");
  }
  
  // Validate decimal values (prevent NaN)
  if (isNaN(customer.defaultMorningLtr) || customer.defaultMorningLtr < 0) {
    customer.defaultMorningLtr = 0;
  }
  if (isNaN(customer.defaultEveningLtr) || customer.defaultEveningLtr < 0) {
    customer.defaultEveningLtr = 0;
  }
  if (isNaN(customer.pricePerLtr) || customer.pricePerLtr <= 0) {
    customer.pricePerLtr = 70; // Default price
  }
  if (customer.openingBalance !== undefined && (isNaN(customer.openingBalance) || customer.openingBalance < 0)) {
    customer.openingBalance = 0;
  }
  
  if (position !== undefined && position > 0) {
    const allCustomers = getCustomers();
    const updatedCustomers = moveCustomerToOrder(
      [...allCustomers, customer],
      customer.id,
      position
    );
    await saveCustomers(updatedCustomers);
    notifyDataCacheUpdated();
    return;
  } else {
    // No position specified - add at end (highest order + 1, or no order)
    const allCustomers = getCustomers();
    const maxOrder = allCustomers.reduce((max, c) => Math.max(max, c.order || 0), 0);
    customer.order = maxOrder > 0 ? maxOrder + 1 : undefined;
    
    // SUPABASE FIRST: Save to Supabase first
    if (isSupabaseConfigured()) {
      try {
        console.log(`💾 addCustomer: Attempting to save customer "${customer.name}" to Supabase`);
        const success = await supabaseCustomerService.saveCustomer(customer);
        if (!success) {
          console.error(`❌ addCustomer: saveCustomer returned false for customer "${customer.name}"`);
          // Check if it's an RLS issue
          const userId = getCurrentUserId();
          if (!userId) {
            throw new Error("Unable to verify user identity. Please log out and log back in.");
          }
          throw new Error("Failed to add customer. You may not have permission. Please log out and log back in.");
        }
        console.log(`✅ addCustomer: Successfully saved customer "${customer.name}" to Supabase`);
      } catch (error: any) {
        console.error(`❌ addCustomer: Error adding customer "${customer.name}" to Supabase:`, error);
        // Provide more helpful error message
        if (error?.message?.includes('permission') || error?.message?.includes('RLS') || error?.code === '42501') {
          throw new Error("Permission denied. Please log out and log back in.");
        }
        if (error?.message?.includes('decimal') || error?.message?.includes('numeric')) {
          throw new Error("Invalid number format. Please check price and liter values.");
        }
        throw error;
      }
    } else {
      console.warn('⚠️ addCustomer: Supabase not configured, saving to localStorage only');
    }
    
    // Merge into local cache (never drop a just-added customer if server list lags)
    if (isSupabaseConfigured()) {
      await syncLocalCustomersToSupabase();
      const customers = getCustomers();
      if (!customers.some((c) => c.id === customer.id)) {
        localStorage.setItem(
          CUSTOMERS_KEY,
          JSON.stringify(mergeCustomerCatalogs(customers, [customer]))
        );
      }
    } else {
      const customers = getCustomers();
      customers.push(customer);
      localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(customers));
    }
    notifyDataCacheUpdated();
  }
};

export const updateCustomer = async (customer: Customer): Promise<void> => {
  const allCustomers = await getCustomersAsync();
  const previous = allCustomers.find((c) => c.id === customer.id);
  const newOrder = customer.order;
  const oldOrder = previous?.order;

  const orderChanged =
    newOrder != null &&
    newOrder > 0 &&
    newOrder !== oldOrder;

  if (orderChanged) {
    const withFields = allCustomers.map((c) =>
      c.id === customer.id ? { ...customer } : c
    );
    const reordered = moveCustomerToOrder(withFields, customer.id, newOrder);
    await saveCustomers(reordered);
    return;
  }

  if (isSupabaseConfigured()) {
    try {
      await supabaseCustomerService.saveCustomer(customer);
    } catch (error) {
      console.error("Error updating customer in Supabase:", error);
      throw error;
    }
  }

  const customers = getCustomers();
  const index = customers.findIndex((c) => c.id === customer.id);
  if (index !== -1) {
    customers[index] = customer;
    localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(customers));
  }
};

export const deleteCustomer = async (id: string): Promise<void> => {
  // Check if user is logged in
  const currentUser = getUser();
  if (!currentUser) {
    const error = new Error("User not logged in. Please log in and try again.");
    console.error("deleteCustomer: No user logged in", error);
    throw error;
  }
  
  // SUPABASE FIRST: Soft delete in Supabase (sets deleted_at, doesn't remove data)
  if (isSupabaseConfigured()) {
    try {
      const success = await supabaseCustomerService.deleteCustomer(id);
      if (!success) {
        // Check if it's an RLS issue
        const userId = getCurrentUserId();
        if (!userId) {
          throw new Error("Unable to verify user identity. Please log out and log back in.");
        }
        throw new Error("Failed to delete customer. You may not have permission to delete this customer.");
      }
    } catch (error: any) {
      console.error("Error soft-deleting customer from Supabase:", error);
      // Provide more helpful error message
      if (error?.message?.includes('permission') || error?.message?.includes('RLS') || error?.code === '42501') {
        throw new Error("Permission denied. You can only delete your own customers. Please log out and log back in.");
      }
      throw error;
    }
  }
  
  const customers = getCustomers();
  const markedDeleted = customers.map((c) =>
    c.id === id ? { ...c, deletedAt: new Date().toISOString() } : c
  );
  const compacted = compactCustomerOrders(markedDeleted);
  if (isSupabaseConfigured()) {
    const toSave = compacted.filter(
      (c) => !c.deletedAt && c.order != null
    );
    await Promise.all(toSave.map((c) => supabaseCustomerService.saveCustomer(c))).catch(
      console.error
    );
  }
  localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(compacted));
  
  // CRITICAL: DO NOT delete related entries - soft delete preserves all data
  // Entries remain linked to customer (they're just hidden because customer is soft-deleted)
  // This allows full recovery of customer data, entries, and payments
};

export const restoreCustomer = async (id: string): Promise<void> => {
  // SUPABASE FIRST: Restore in Supabase (set deleted_at to NULL)
  if (isSupabaseConfigured()) {
    try {
      await supabaseCustomerService.restoreCustomer(id);
    } catch (error) {
      console.error("Error restoring customer from Supabase:", error);
      throw error;
    }
  }
  
  // Then update local cache (remove deletedAt)
  const customers = getCustomers();
  const allCustomersData = localStorage.getItem(CUSTOMERS_KEY);
  const allCustomers = allCustomersData ? JSON.parse(allCustomersData) : [];
  const updatedCustomers = allCustomers.map((c: Customer) => 
    c.id === id ? { ...c, deletedAt: undefined } : c
  );
  localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(updatedCustomers));
};

// ============================================
// ENTRY FUNCTIONS - SUPABASE FIRST
// ============================================

export const getEntries = (): DailyEntry[] => {
  const data = localStorage.getItem(ENTRIES_KEY);
  return data ? JSON.parse(data) : [];
};

export const getEntriesAsync = async (): Promise<DailyEntry[]> => {
  const localEntries = getEntries();

  if (isSupabaseConfigured()) {
    try {
      return await syncLocalEntriesToSupabase();
    } catch (error) {
      console.error("Error fetching/syncing entries from Supabase:", error);
      return localEntries;
    }
  }

  return localEntries;
};

export const saveEntries = async (entries: DailyEntry[]): Promise<void> => {
  logEntryWrite("saveEntries", `${entries.length} row(s)`);
  let toSave = dedupeEntriesByCustomerDate(entries);

  if (isSupabaseConfigured()) {
    try {
      const remote = await supabaseEntryService.getEntries();
      toSave = reconcileEntriesWithCatalog(toSave, remote);
      await supabaseEntryService.saveEntries(toSave);
      const refreshed = await supabaseEntryService.getEntries();
      const catalog =
        refreshed.length > 0
          ? mergeEntryCatalogs(getEntries(), refreshed)
          : mergeEntryCatalogs(getEntries(), toSave);
      localStorage.setItem(ENTRIES_KEY, JSON.stringify(catalog));
      return;
    } catch (error) {
      console.error("Error saving entries to Supabase:", error);
      throw error;
    }
  }

  localStorage.setItem(
    ENTRIES_KEY,
    JSON.stringify(mergeEntryCatalogs(getEntries(), toSave))
  );
};

const mergeDayIntoEntryCache = (date: string, dayEntries: DailyEntry[]): void => {
  const dateNorm = normalizeEntryDateStr(date);
  const all = getEntries();
  const kept = all.filter((e) => normalizeEntryDateStr(e.date) !== dateNorm);
  const merged = dedupeEntriesByCustomerDate([...kept, ...dayEntries]);
  localStorage.setItem(ENTRIES_KEY, JSON.stringify(merged));
};

export const getEntriesByDate = async (date: string): Promise<DailyEntry[]> => {
  const dateNorm = normalizeEntryDateStr(date);
  const localForDate = getEntries().filter(
    (e) => normalizeEntryDateStr(e.date) === dateNorm
  );

  if (!isSupabaseConfigured()) {
    return localForDate;
  }

  try {
    const remoteForDate = await supabaseEntryService.getEntriesForDate(dateNorm);
    const merged = mergeEntryCatalogs(localForDate, remoteForDate);
    mergeDayIntoEntryCache(dateNorm, merged);
    return merged;
  } catch (error) {
    console.error("getEntriesByDate error:", error);
    return localForDate;
  }
};

export const getEntriesByCustomer = async (customerId: string): Promise<DailyEntry[]> => {
  const entries = await getEntriesAsync();
  return entries.filter((e) => e.customerId === customerId);
};

/** Load entries for a date range from server (avoids missing older months in summaries). */
export const getEntriesByDateRangeAsync = async (
  startDate: string,
  endDate: string
): Promise<DailyEntry[]> => {
  const start = normalizeEntryDateStr(startDate);
  const end = normalizeEntryDateStr(endDate);
  const localInRange = getEntries().filter((e) => {
    const d = normalizeEntryDateStr(e.date);
    return d >= start && d <= end;
  });

  if (!isSupabaseConfigured()) {
    return localInRange;
  }

  try {
    const remoteInRange = await supabaseEntryService.getEntriesByDateRange(start, end);
    return mergeEntryCatalogs(localInRange, remoteInRange);
  } catch (error) {
    console.error("getEntriesByDateRangeAsync error:", error);
    return localInRange;
  }
};

const filterEntriesByCustomerAndMonth = (
  entries: DailyEntry[],
  customerId: string,
  year: number,
  month: number
): DailyEntry[] =>
  entries.filter((e) => {
    const entryDate = parseEntryDate(e.date);
    return (
      e.customerId === customerId &&
      entryDate.getFullYear() === year &&
      entryDate.getMonth() === month
    );
  });

const mergeCustomerMonthIntoCache = (
  customerId: string,
  year: number,
  month: number,
  monthEntries: DailyEntry[]
): void => {
  const all = getEntries();
  const kept = all.filter((e) => {
    if (e.customerId !== customerId) return true;
    const d = parseEntryDate(e.date);
    return d.getFullYear() !== year || d.getMonth() !== month;
  });
  const merged = dedupeEntriesByCustomerDate([...kept, ...monthEntries]);
  localStorage.setItem(ENTRIES_KEY, JSON.stringify(merged));
};

/** Fetch/sync one customer's month from server (fixes missing early days when total rows > 1000). */
export const getEntriesByCustomerAndMonth = async (
  customerId: string,
  year: number,
  month: number
): Promise<DailyEntry[]> => {
  const localMonth = filterEntriesByCustomerAndMonth(getEntries(), customerId, year, month);

  if (!isSupabaseConfigured()) {
    return localMonth;
  }

  try {
    await refreshCustomersFromServer();

    const remoteMonth = await supabaseEntryService.getEntriesByCustomerAndMonth(
      customerId,
      year,
      month
    );
    const remoteByKey = new Map(
      remoteMonth.map((e) => [entryDayKey(e.customerId, e.date), e])
    );

    const reconciledLocal = reconcileEntriesWithCatalog(localMonth, remoteMonth);
    const toUpload = entriesMissingOnServer(reconciledLocal, remoteByKey);

    if (toUpload.length > 0) {
      logEntryWrite(
        "getEntriesByCustomerAndMonth → supabaseEntryService.saveEntries",
        `${toUpload.length} new row(s) customer ${customerId}`
      );
      await supabaseEntryService.saveEntries(toUpload);
      const refreshed = await supabaseEntryService.getEntriesByCustomerAndMonth(
        customerId,
        year,
        month
      );
      const merged = mergeEntryCatalogs(reconciledLocal, refreshed);
      mergeCustomerMonthIntoCache(customerId, year, month, merged);
      return merged;
    }

    const merged = mergeEntryCatalogs(reconciledLocal, remoteMonth);
    mergeCustomerMonthIntoCache(customerId, year, month, merged);
    return merged;
  } catch (error) {
    console.error("getEntriesByCustomerAndMonth sync error:", error);
    if (localMonth.length > 0) return localMonth;
    return filterEntriesByCustomerAndMonth(await getEntriesAsync(), customerId, year, month);
  }
};

/** Replace one customer's entries for a calendar month (bulk fill from customer page). */
export const saveCustomerMonthEntries = async (
  customerId: string,
  year: number,
  month: number,
  monthEntries: DailyEntry[]
): Promise<void> => {
  logEntryWrite(
    "saveCustomerMonthEntries",
    `customer ${customerId} ${year}-${month + 1} (${monthEntries.length} row(s))`
  );
  if (isSupabaseConfigured()) {
    await syncLocalCustomersToSupabase();
  }

  let resolvedMonth = dedupeEntriesByCustomerDate(
    monthEntries.map((e) => ({ ...e, date: normalizeEntryDateStr(e.date) }))
  );

  if (isSupabaseConfigured()) {
    const remoteMonth = await supabaseEntryService.getEntriesByCustomerAndMonth(
      customerId,
      year,
      month
    );
    resolvedMonth = reconcileEntriesWithCatalog(resolvedMonth, remoteMonth);
    await supabaseEntryService.saveEntries(resolvedMonth);
    const refreshed = await supabaseEntryService.getEntriesByCustomerAndMonth(
      customerId,
      year,
      month
    );
    resolvedMonth =
      refreshed.length > 0
        ? dedupeEntriesByCustomerDate(
            reconcileEntriesWithCatalog(resolvedMonth, refreshed)
          )
        : resolvedMonth;
  }

  mergeCustomerMonthIntoCache(customerId, year, month, resolvedMonth);
};

const normalizeCustomerName = (name: string): string =>
  name.trim().toLowerCase().replace(/\s+/g, " ");

/** Other customer rows with the same name or phone (duplicate profile). */
export const findDuplicateCustomerCandidates = (
  customer: Customer,
  allCustomers: Customer[]
): Customer[] => {
  const nameKey = normalizeCustomerName(customer.name);
  const phone = customer.phone?.replace(/\D/g, "") || "";
  return allCustomers.filter((c) => {
    if (c.id === customer.id || c.deletedAt) return false;
    if (phone.length >= 8 && c.phone?.replace(/\D/g, "") === phone) return true;
    return normalizeCustomerName(c.name) === nameKey;
  });
};

/** If this customer has no month entries, check duplicate profiles for saved milk. */
export const findEntriesOnDuplicateProfile = async (
  customer: Customer,
  year: number,
  month: number
): Promise<{ duplicateCustomer: Customer; entryCount: number } | null> => {
  const allCustomers = await getCustomersAsync();
  const duplicates = findDuplicateCustomerCandidates(customer, allCustomers);
  if (duplicates.length === 0) return null;

  for (const dup of duplicates) {
    const remote = isSupabaseConfigured()
      ? await supabaseEntryService.getEntriesByCustomerAndMonth(dup.id, year, month)
      : [];
    const local = filterEntriesByCustomerAndMonth(getEntries(), dup.id, year, month);
    const count = mergeEntryCatalogs(local, remote).length;
    if (count > 0) {
      return { duplicateCustomer: dup, entryCount: count };
    }
  }
  return null;
};

/** Link milk entries from a duplicate/old profile onto the current customer. */
export const reassignCustomerMilkEntries = async (
  fromCustomerId: string,
  toCustomerId: string
): Promise<number> => {
  let moved = 0;

  if (isSupabaseConfigured()) {
    const { error, count } = await supabaseEntryService.reassignEntriesCustomerId(
      fromCustomerId,
      toCustomerId
    );
    if (error) {
      throw error instanceof Error ? error : new Error("Failed to link milk entries");
    }
    moved = count ?? 0;
  }

  const all = getEntries();
  let localMoved = 0;
  const updated = all.map((e) => {
    if (e.customerId !== fromCustomerId) return e;
    localMoved++;
    return { ...e, customerId: toCustomerId };
  });
  if (localMoved > 0) {
    localStorage.setItem(ENTRIES_KEY, JSON.stringify(updated));
    moved = Math.max(moved, localMoved);
  }

  return moved;
};

/** Load customers and recover any missing ids referenced by entries (fixes new-customer orphan rows). */
export const getCustomersForEntryLookup = async (
  entryCustomerIds?: string[]
): Promise<Customer[]> => {
  const customers = await getCustomersAsync();
  if (!entryCustomerIds?.length) return customers;

  const byId = new Map(customers.map((c) => [c.id, c]));
  const missing = [...new Set(entryCustomerIds.filter((id) => id && !byId.has(id)))];
  if (missing.length === 0) return customers;

  if (isSupabaseConfigured()) {
    const extra = await supabaseCustomerService.getCustomersByIds(missing);
    if (extra.length > 0) {
      const merged = mergeCustomerCatalogs(customers, extra);
      localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(merged));
      return merged;
    }
  }
  return customers;
};

export const saveDailyEntries = async (date: string, entries: DailyEntry[]): Promise<void> => {
  logEntryWrite("saveDailyEntries", `date ${date} (${entries.length} row(s))`);
  const dateNorm = normalizeEntryDateStr(date);
  const existingEntries = await getEntriesByDate(dateNorm);
  let resolvedEntries = dedupeEntriesByCustomerDate(
    entries.map((e) => ({ ...e, date: normalizeEntryDateStr(e.date) }))
  );

  // Keep entries for customers not in this save batch (avoids wiping new/partial saves)
  const savedCustomerIds = new Set(resolvedEntries.map((e) => e.customerId));
  const preserved = existingEntries.filter((e) => !savedCustomerIds.has(e.customerId));
  resolvedEntries = dedupeEntriesByCustomerDate([...preserved, ...resolvedEntries]);

  if (isSupabaseConfigured()) {
    try {
      const userId = getCurrentUserId();
      if (!userId) {
        throw new Error("User not found");
      }

      await syncLocalCustomersToSupabase();

      const remoteForDate = await supabaseEntryService.getEntriesForDate(dateNorm);
      const catalogForDate = dedupeEntriesByCustomerDate([
        ...remoteForDate,
        ...existingEntries,
      ]);
      resolvedEntries = reconcileEntriesWithCatalog(resolvedEntries, catalogForDate);

      const changedBatch = dedupeEntriesByCustomerDate(
        entries.map((e) => ({ ...e, date: dateNorm }))
      );
      const reconciledChanged = reconcileEntriesWithCatalog(changedBatch, catalogForDate);

      const entriesToUpsert = reconciledChanged.map((entry) => {
        const existing = catalogForDate.find((e) => e.customerId === entry.customerId);
        return {
          id: existing?.id || entry.id || crypto.randomUUID(),
          user_id: userId,
          customer_id: entry.customerId,
          date: dateNorm,
          morning_ltr: entry.morningLtr,
          evening_ltr: entry.eveningLtr,
          total_ltr: entry.totalLtr,
          cow_morning_ltr: entry.cowMorningLtr ?? null,
          cow_evening_ltr: entry.cowEveningLtr ?? null,
          buffalo_morning_ltr: entry.buffaloMorningLtr ?? null,
          buffalo_evening_ltr: entry.buffaloEveningLtr ?? null,
          created_at: existing?.createdAt || entry.createdAt || new Date().toISOString(),
        };
      });

      const { error } = await supabaseEntryService.saveEntriesForDate(
        dateNorm,
        entriesToUpsert,
        userId
      );
      if (error) {
        const err = error as { message?: string; code?: string; details?: string };
        const msg = err.message || err.details || "Failed to save entries to server";
        const wrapped = new Error(msg) as Error & { code?: string };
        wrapped.code = err.code;
        throw wrapped;
      }

      const serverDay = await supabaseEntryService.getEntriesForDate(dateNorm);
      resolvedEntries = dedupeEntriesByCustomerDate([
        ...preserved,
        ...reconciledChanged.map((entry) => {
          const fromServer = serverDay.find((e) => e.customerId === entry.customerId);
          return fromServer ? { ...entry, ...fromServer } : entry;
        }),
      ]);
      mergeDayIntoEntryCache(dateNorm, resolvedEntries);
      notifyDataCacheUpdated();
    } catch (error) {
      console.error("Error saving entries to Supabase:", error);
      const allEntries = getEntries();
      const dateEntries = allEntries.filter((e) => normalizeEntryDateStr(e.date) !== dateNorm);
      const updatedEntries = dedupeEntriesByCustomerDate([...dateEntries, ...resolvedEntries]);
      localStorage.setItem(ENTRIES_KEY, JSON.stringify(updatedEntries));

      const err = error as { message?: string; code?: string };
      if (err?.code === "42501" || err?.message?.includes("permission") || err?.message?.includes("RLS")) {
        throw new Error("Permission denied. Please log out and log in again.");
      }
      if (err?.message?.includes("foreign key") || err?.code === "23503") {
        throw new Error(
          "Customers were not on the server yet. Open Customers page once, then save entries again."
        );
      }
      if (
        err?.code === "23505" ||
        err?.message?.includes("duplicate key") ||
        err?.message?.includes("daily_entries_user_id_customer_id_date")
      ) {
        throw new Error(
          "This day already has a saved entry on the server. Refresh the page and try again."
        );
      }
      throw error instanceof Error
        ? error
        : new Error("Could not sync to server. Entries saved on this device only.");
    }
  }
  
  const allEntries = getEntries();
  const dateEntries = allEntries.filter((e) => normalizeEntryDateStr(e.date) !== dateNorm);
  const updatedEntries = dedupeEntriesByCustomerDate([...dateEntries, ...resolvedEntries]);
  localStorage.setItem(ENTRIES_KEY, JSON.stringify(updatedEntries));
};

// ============================================
// PAYMENT FUNCTIONS - SUPABASE FIRST
// ============================================

export const getPayments = (): Payment[] => {
  const data = localStorage.getItem(PAYMENTS_KEY);
  const raw = data ? (JSON.parse(data) as Payment[]) : [];
  // Guard against accidental duplicate cache rows (same payment id).
  const seen = new Set<string>();
  return raw.filter((p) => {
    if (!p?.id || seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  });
};

export const getPaymentsAsync = async (): Promise<Payment[]> => {
  const localPayments = getPayments();

  if (isSupabaseConfigured()) {
    try {
      return await syncLocalPaymentsToSupabase();
    } catch (error) {
      console.error("Error fetching/syncing payments from Supabase:", error);
      return localPayments;
    }
  }

  return localPayments;
};

export const savePayments = async (payments: Payment[]): Promise<void> => {
  const deduped = (() => {
    const seen = new Set<string>();
    return payments.filter((p) => {
      if (!p?.id || seen.has(p.id)) return false;
      seen.add(p.id);
      return true;
    });
  })();

  // SUPABASE FIRST: Save to Supabase first, await completion
  if (isSupabaseConfigured()) {
    try {
      await Promise.all(deduped.map(p => supabasePaymentService.savePayment(p)));
    } catch (error) {
      console.error("Error saving payments to Supabase:", error);
      throw error; // Don't continue if Supabase save fails
    }
  }
  
  // Then cache in localStorage
  localStorage.setItem(PAYMENTS_KEY, JSON.stringify(deduped));
};

export const addPayment = async (payment: Payment): Promise<void> => {
  // SUPABASE FIRST: Save to Supabase first
  if (isSupabaseConfigured()) {
    try {
      await syncLocalCustomersToSupabase();
      await supabasePaymentService.savePayment(payment);
    } catch (error) {
      console.error("Error adding payment to Supabase:", error);
      throw error;
    }
  }
  
  // Then update local cache (avoid duplicate push if it already exists after sync)
  const payments = await getPaymentsAsync();
  if (!payments.some((p) => p.id === payment.id)) {
    payments.push(payment);
  }
  await savePayments(payments);
};

export const getPaymentsByCustomer = async (customerId: string): Promise<Payment[]> => {
  const payments = await getPaymentsAsync();
  return payments.filter((p) => p.customerId === customerId);
};

export const getPaymentsByCustomerAndMonth = async (
  customerId: string,
  year: number,
  month: number
): Promise<Payment[]> => {
  const payments = await getPaymentsAsync();
  return payments.filter((p) => {
    const paymentDate = new Date(p.date);
    return (
      p.customerId === customerId &&
      paymentDate.getFullYear() === year &&
      paymentDate.getMonth() === month
    );
  });
};

export const deletePayment = async (id: string): Promise<void> => {
  // SUPABASE FIRST: Delete from Supabase first
  if (isSupabaseConfigured()) {
    try {
      const ok = await supabasePaymentService.deletePayment(id);
      if (!ok) {
        throw new Error("Server delete failed");
      }
    } catch (error) {
      console.error("Error deleting payment from Supabase:", error);
      throw error;
    }
  }
  
  // Then update local cache.
  // IMPORTANT: use local cache directly (not getPaymentsAsync), otherwise sync may
  // immediately re-upload the just-deleted payment back to Supabase.
  const payments = getPayments();
  const filtered = payments.filter((p) => p.id !== id);
  await savePayments(filtered);
};

// ============================================
// BILL ITEM FUNCTIONS - SUPABASE FIRST
// ============================================

export const getBillItems = (): BillItem[] => {
  const data = localStorage.getItem(BILL_ITEMS_KEY);
  return data ? JSON.parse(data) : [];
};

export const getBillItemsAsync = async (): Promise<BillItem[]> => {
  const localItems = getBillItems();

  if (isSupabaseConfigured()) {
    try {
      return await syncLocalBillItemsToSupabase();
    } catch (error) {
      console.error("Error fetching/syncing bill items from Supabase:", error);
      return localItems;
    }
  }

  return localItems;
};

export const saveBillItems = async (items: BillItem[]): Promise<void> => {
  // SUPABASE FIRST: Save to Supabase first, await completion
  if (isSupabaseConfigured()) {
    try {
      await Promise.all(items.map(i => supabaseBillItemService.saveBillItem(i)));
    } catch (error) {
      console.error("Error saving bill items to Supabase:", error);
      throw error; // Don't continue if Supabase save fails
    }
  }
  
  // Then cache in localStorage
  localStorage.setItem(BILL_ITEMS_KEY, JSON.stringify(items));
};

export const addBillItem = async (item: BillItem): Promise<void> => {
  // SUPABASE FIRST: Save to Supabase first
  if (isSupabaseConfigured()) {
    try {
      await supabaseBillItemService.saveBillItem(item);
    } catch (error) {
      console.error("Error adding bill item to Supabase:", error);
      throw error;
    }
  }
  
  // Then update local cache
  const items = await getBillItemsAsync();
  items.push(item);
  await saveBillItems(items);
};

export const getBillItemsByCustomer = async (customerId: string): Promise<BillItem[]> => {
  const items = await getBillItemsAsync();
  return items.filter((item) => item.customerId === customerId);
};

export const getBillItemsByCustomerAndMonth = async (
  customerId: string,
  year: number,
  month: number
): Promise<BillItem[]> => {
  const items = await getBillItemsAsync();
  return items.filter((item) => {
    const itemDate = new Date(item.date);
    return (
      item.customerId === customerId &&
      itemDate.getFullYear() === year &&
      itemDate.getMonth() === month
    );
  });
};

export const deleteBillItem = async (id: string): Promise<void> => {
  // SUPABASE FIRST: Delete from Supabase first
  if (isSupabaseConfigured()) {
    try {
      const deleted = await supabaseBillItemService.deleteBillItem(id);
      if (!deleted) {
        throw new Error("Failed to delete item on server.");
      }
    } catch (error) {
      console.error("Error deleting bill item from Supabase:", error);
      throw error;
    }
  }
  
  // Then update local cache (use local snapshot directly; async sync can re-upload deleted item)
  const items = getBillItems();
  const filtered = items.filter((item) => item.id !== id);
  localStorage.setItem(BILL_ITEMS_KEY, JSON.stringify(filtered));
};

// ============================================
// SUBSCRIPTION FUNCTIONS
// ============================================

export const updateUserSubscription = async (
  status: "active" | "inactive" | "expired",
  plan?: "monthly" | "yearly"
): Promise<void> => {
  const user = await getUserAsync();
  if (!user) return;

  const updatedUser: User = {
    ...user,
    subscriptionStatus: status,
    subscriptionPlan: plan || user.subscriptionPlan,
    subscriptionStartDate: status === "active" && !user.subscriptionStartDate 
      ? new Date().toISOString() 
      : user.subscriptionStartDate,
    subscriptionExpiry: status === "active" && plan
      ? (() => {
          const expiryDate = new Date();
          if (plan === "monthly") {
            expiryDate.setMonth(expiryDate.getMonth() + 1);
          } else if (plan === "yearly") {
            expiryDate.setFullYear(expiryDate.getFullYear() + 1);
          }
          return expiryDate.toISOString();
        })()
      : user.subscriptionExpiry,
  };
  
  await saveUser(updatedUser);
  
  // Also update in Supabase (pass email for email users)
  if (isSupabaseConfigured()) {
    await supabaseUserService.updateUserSubscription(user.mobile, status, plan, user.email);
  }
};

export const updateUserSubscriptionAsync = async (
  status: "active" | "inactive" | "expired",
  plan?: "monthly" | "yearly"
): Promise<void> => {
  await updateUserSubscription(status, plan);
};

export const isSubscriptionActive = (): boolean => {
  const user = getUser();
  if (!user || !user.subscriptionStatus || user.subscriptionStatus !== "active") {
    return false;
  }

  if (user.subscriptionExpiry) {
    const expiryDate = new Date(user.subscriptionExpiry);
    const now = new Date();
    if (now > expiryDate) {
      updateUserSubscription("expired");
      return false;
    }
  }

  return true;
};

// ============================================
// PENDING PAYMENTS FUNCTIONS
// ============================================

export interface PendingPayment {
  customer: Customer;
  totalBill: number;
  totalPaid: number;
  remainingAmount: number;
}

/**
 * Calculate pending payments for all customers.
 * Correctly handles carry-forward (previous balance) to avoid double-counting.
 * Returns customers sorted by remaining amount (highest first).
 */
export const getPendingPayments = async (): Promise<PendingPayment[]> => {
  const customers = await getCustomersAsync();
  const allEntries = await getEntriesAsync();
  const allBillItems = await getBillItemsAsync();
  const allPayments = await getPaymentsAsync();

  const pendingByCustomerId = new Map<string, PendingPayment>();

  for (const customer of customers) {
    const customerEntries = allEntries.filter((e) => e.customerId === customer.id);
    const customerBillItems = allBillItems.filter((item) => item.customerId === customer.id);
    const customerPayments = allPayments.filter((p) => p.customerId === customer.id);

    const { totalBill, totalPaid, remainingAmount } = computeCustomerLifetimeBalance(
      customer,
      customerEntries,
      customerBillItems,
      customerPayments
    );

    if (remainingAmount > 0) {
      pendingByCustomerId.set(customer.id, {
        customer,
        totalBill,
        totalPaid,
        remainingAmount,
      });
    }
  }

  const fromServer = await getPendingBalancesFastFromServer();

  if (fromServer?.length) {
    for (const row of fromServer) {
      const customer =
        customers.find((c) => c.id === row.customerId) ??
        ({
          id: row.customerId,
          name: row.customerName,
          phone: "",
          address: "",
          defaultMorningLtr: 0,
          defaultEveningLtr: 0,
          pricePerLtr: 60,
          createdAt: "",
        } as Customer);

      const serverPending: PendingPayment = {
        customer,
        totalBill: row.totalBill,
        totalPaid: row.totalPaid,
        remainingAmount: row.remainingAmount,
      };

      const clientPending = pendingByCustomerId.get(row.customerId);
      if (!clientPending || serverPending.remainingAmount > clientPending.remainingAmount) {
        pendingByCustomerId.set(row.customerId, serverPending);
      }
    }
  }

  return [...pendingByCustomerId.values()].sort(
    (a, b) => b.remainingAmount - a.remainingAmount
  );
};

// ============================================
// DAIRY PURCHASE FUNCTIONS - SUPABASE FIRST
// ============================================

export const getDairyPurchases = (): DairyPurchase[] => {
  const data = localStorage.getItem(DAIRY_PURCHASES_KEY);
  return data ? JSON.parse(data) : [];
};

export const getDairyPurchasesAsync = async (): Promise<DairyPurchase[]> => {
  // Get local data first (as backup - never lose this)
  const localPurchases = getDairyPurchases();
  
  // SUPABASE FIRST: Fetch from Supabase if configured
  if (isSupabaseConfigured()) {
    try {
      const supabasePurchases = await supabaseDairyPurchaseService.getDairyPurchases();
      
      // CRITICAL: If Supabase returns data, use it as source of truth
      // Only merge if Supabase returns empty (might be RLS blocking or error)
      if (supabasePurchases && supabasePurchases.length > 0) {
        // Supabase has data - use it as authoritative source
        // Update localStorage with Supabase data (removes deleted items)
        localStorage.setItem(DAIRY_PURCHASES_KEY, JSON.stringify(supabasePurchases));
        return supabasePurchases;
      } else {
        // Supabase returned empty - might be RLS blocking or error
        // Preserve local data - NEVER overwrite with empty array
        console.warn("Supabase returned empty dairy purchases array - preserving local data");
        return localPurchases;
      }
    } catch (error) {
      console.error("Error fetching dairy purchases from Supabase:", error);
      // On error, return local data - never lose data
      return localPurchases;
    }
  }
  
  // Always return local data (never lose data)
  return localPurchases;
};

export const saveDairyPurchases = async (purchases: DairyPurchase[]): Promise<void> => {
  // SUPABASE FIRST: Save to Supabase first
  if (isSupabaseConfigured()) {
    try {
      await supabaseDairyPurchaseService.saveDairyPurchases(purchases);
    } catch (error) {
      console.error("Error saving dairy purchases to Supabase:", error);
      // Don't throw - continue with local save so data isn't lost
    }
  }
  
  // Always cache in localStorage (even if Supabase fails)
  localStorage.setItem(DAIRY_PURCHASES_KEY, JSON.stringify(purchases));
};

export const addDairyPurchase = async (purchase: DairyPurchase): Promise<void> => {
  // SUPABASE FIRST: Save to Supabase first
  if (isSupabaseConfigured()) {
    try {
      const saved = await supabaseDairyPurchaseService.saveDairyPurchase(purchase);
      if (!saved) {
        console.warn("Supabase save returned false, but continuing with local save");
      }
    } catch (error) {
      console.error("Error adding dairy purchase to Supabase:", error);
      // Don't throw - continue with local save so data isn't lost
    }
  }
  
  // Then update local cache (always save locally even if Supabase fails)
  const purchases = await getDairyPurchasesAsync();
  purchases.push(purchase);
  await saveDairyPurchases(purchases);
};

export const updateDairyPurchase = async (purchase: DairyPurchase): Promise<void> => {
  // SUPABASE FIRST: Update in Supabase first
  if (isSupabaseConfigured()) {
    try {
      const updated = await supabaseDairyPurchaseService.updateDairyPurchase(purchase);
      if (!updated) {
        console.warn("Supabase update returned false, but continuing with local update");
      }
    } catch (error) {
      console.error("Error updating dairy purchase in Supabase:", error);
      // Don't throw - continue with local update so data isn't lost
    }
  }
  
  // Always update local cache (even if Supabase fails)
  const purchases = await getDairyPurchasesAsync();
  const index = purchases.findIndex((p) => p.id === purchase.id);
  if (index !== -1) {
    purchases[index] = purchase;
    await saveDairyPurchases(purchases);
  } else {
    // If not found, add it (shouldn't happen, but protect against data loss)
    console.warn("Dairy purchase not found for update, adding as new entry");
    purchases.push(purchase);
    await saveDairyPurchases(purchases);
  }
};

export const deleteDairyPurchase = async (id: string): Promise<void> => {
  // CRITICAL: Get current user to verify ownership before delete
  const user = getUser();
  if (!user) {
    throw new Error("User not found. Cannot delete dairy purchase.");
  }
  
  // CRITICAL: Verify the purchase belongs to current user before deleting
  const allPurchases = await getDairyPurchasesAsync();
  const purchaseToDelete = allPurchases.find(p => p.id === id);
  
  if (!purchaseToDelete) {
    console.warn("Dairy purchase not found for deletion:", id);
    return; // Already deleted or doesn't exist
  }
  
  // SUPABASE FIRST: Delete from Supabase first
  if (isSupabaseConfigured()) {
    try {
      const deleted = await supabaseDairyPurchaseService.deleteDairyPurchase(id);
      if (!deleted) {
        console.warn("Supabase delete returned false - purchase may not exist or RLS blocked");
        // Don't continue with local delete if Supabase delete failed - might be security issue
        throw new Error("Failed to delete from Supabase. Delete operation cancelled for security.");
      }
    } catch (error) {
      console.error("Error deleting dairy purchase from Supabase:", error);
      throw error; // Re-throw to prevent local delete if Supabase fails
    }
  }
  
  // CRITICAL: After successful Supabase delete, refresh from Supabase (not merge with old localStorage)
  // This ensures we get the latest state from Supabase, not stale localStorage data
  if (isSupabaseConfigured()) {
    try {
      // Fetch fresh data from Supabase (this will be empty for deleted item)
      const freshPurchases = await supabaseDairyPurchaseService.getDairyPurchases();
      // Update localStorage with fresh Supabase data (removes deleted item)
      localStorage.setItem(DAIRY_PURCHASES_KEY, JSON.stringify(freshPurchases));
    } catch (error) {
      console.error("Error refreshing dairy purchases after delete:", error);
      // Fallback: Remove from local cache manually
      const localPurchases = getDairyPurchases();
      const filtered = localPurchases.filter((p) => p.id !== id);
      localStorage.setItem(DAIRY_PURCHASES_KEY, JSON.stringify(filtered));
    }
  } else {
    // If Supabase not configured, just remove from local cache
    const localPurchases = getDairyPurchases();
    const filtered = localPurchases.filter((p) => p.id !== id);
    localStorage.setItem(DAIRY_PURCHASES_KEY, JSON.stringify(filtered));
  }
};

export const getDairyPurchasesByMonth = async (
  year: number,
  month: number
): Promise<DairyPurchase[]> => {
  const purchases = await getDairyPurchasesAsync();
  return purchases.filter((p) => {
    const purchaseDate = new Date(p.date);
    return (
      purchaseDate.getFullYear() === year &&
      purchaseDate.getMonth() === month
    );
  });
};

export const getDairyPurchasesByYear = async (
  year: number
): Promise<DairyPurchase[]> => {
  const purchases = await getDairyPurchasesAsync();
  return purchases.filter((p) => {
    const purchaseDate = new Date(p.date);
    return purchaseDate.getFullYear() === year;
  });
};
