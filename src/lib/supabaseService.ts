import { supabase } from './supabase';
import { User } from './storage';
import { Customer, DailyEntry, Payment, IncomeExpense, DairyPurchase } from '@/types/milk';
import { monthDateRange } from '@/lib/dayUtils';

// Helper to get current user ID from localStorage (fallback)
// For email users, mobile is email prefix (e.g., "maldhari.in" from "maldhari.in@gmail.com")
// For mobile users, mobile is the actual phone number
const normalizeUserId = (value: string): string => {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (/[a-z]/i.test(raw)) return raw.toLowerCase();
  const digits = raw.replace(/\D/g, "");
  return digits || raw.toLowerCase();
};

const getCurrentUserId = (): string | null => {
  const userData = localStorage.getItem('milk_user');
  if (userData) {
    try {
      const user = JSON.parse(userData);
      const userId = normalizeUserId(user.mobile || "");
      return userId || null;
    } catch (e) {
      console.error("Error parsing user data:", e);
      return null;
    }
  }
  return null;
};

// Check if Supabase is configured
export const isSupabaseConfigured = (): boolean => {
  return !!(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);
};

/** PostgREST returns max 1000 rows per request — paginate to load all. */
const PAGE_SIZE = 1000;

const parseDairyBrandPrices = (raw: unknown): Record<string, number> | undefined => {
  if (!raw || typeof raw !== "object") return undefined;
  const out: Record<string, number> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    const n = Number(val);
    if (key && !Number.isNaN(n) && n > 0) out[key] = n;
  }
  return Object.keys(out).length > 0 ? out : undefined;
};

const mapCustomerRow = (c: Record<string, unknown>): Customer => ({
  id: c.id as string,
  name: c.name as string,
  phone: c.phone as string,
  address: c.address as string,
  milkMode: ((c.milk_mode as string) || "standard") as Customer["milkMode"],
  defaultMorningLtr: Number(c.default_morning_ltr) || 0,
  defaultEveningLtr: Number(c.default_evening_ltr) || 0,
  pricePerLtr: Number(c.price_per_ltr) || 70,
  cowDefaultMorningLtr: c.cow_default_morning_ltr != null ? Number(c.cow_default_morning_ltr) : undefined,
  cowDefaultEveningLtr: c.cow_default_evening_ltr != null ? Number(c.cow_default_evening_ltr) : undefined,
  cowPricePerLtr: c.cow_price_per_ltr != null ? Number(c.cow_price_per_ltr) : undefined,
  buffaloDefaultMorningLtr:
    c.buffalo_default_morning_ltr != null ? Number(c.buffalo_default_morning_ltr) : undefined,
  buffaloDefaultEveningLtr:
    c.buffalo_default_evening_ltr != null ? Number(c.buffalo_default_evening_ltr) : undefined,
  buffaloPricePerLtr:
    c.buffalo_price_per_ltr != null ? Number(c.buffalo_price_per_ltr) : undefined,
  scheduledPricePerLtr: c.scheduled_price_per_ltr != null ? Number(c.scheduled_price_per_ltr) : undefined,
  scheduledPriceFrom: (c.scheduled_price_from as string) || undefined,
  createdAt: c.created_at as string,
  viewToken: (c.view_token as string) || undefined,
  isOnVacation: Boolean(c.is_on_vacation),
  openingBalance: Number(c.opening_balance) || 0,
  order: c.order != null ? Number(c.order) : undefined,
  deletedAt: (c.deleted_at as string) || undefined,
});

const mapEntryRow = (e: Record<string, unknown>): DailyEntry => ({
  id: e.id as string,
  customerId: e.customer_id as string,
  date: String(e.date ?? "").slice(0, 10),
  morningLtr: Number(e.morning_ltr) || 0,
  eveningLtr: Number(e.evening_ltr) || 0,
  totalLtr: Number(e.total_ltr) || 0,
  cowMorningLtr: e.cow_morning_ltr != null ? Number(e.cow_morning_ltr) : undefined,
  cowEveningLtr: e.cow_evening_ltr != null ? Number(e.cow_evening_ltr) : undefined,
  buffaloMorningLtr: e.buffalo_morning_ltr != null ? Number(e.buffalo_morning_ltr) : undefined,
  buffaloEveningLtr: e.buffalo_evening_ltr != null ? Number(e.buffalo_evening_ltr) : undefined,
  createdAt: e.created_at as string,
});

const customerToDb = (customer: Customer, userId: string, viewToken: string) => ({
  id: customer.id,
  user_id: userId,
  name: customer.name,
  phone: customer.phone,
  address: customer.address,
  milk_mode: customer.milkMode || "standard",
  default_morning_ltr: customer.defaultMorningLtr,
  default_evening_ltr: customer.defaultEveningLtr,
  price_per_ltr: customer.pricePerLtr,
  cow_default_morning_ltr: customer.cowDefaultMorningLtr ?? 0,
  cow_default_evening_ltr: customer.cowDefaultEveningLtr ?? 0,
  cow_price_per_ltr: customer.cowPricePerLtr ?? null,
  buffalo_default_morning_ltr: customer.buffaloDefaultMorningLtr ?? 0,
  buffalo_default_evening_ltr: customer.buffaloDefaultEveningLtr ?? 0,
  buffalo_price_per_ltr: customer.buffaloPricePerLtr ?? null,
  scheduled_price_per_ltr: customer.scheduledPricePerLtr ?? null,
  scheduled_price_from: customer.scheduledPriceFrom ?? null,
  created_at: customer.createdAt,
  view_token: viewToken,
});

// User operations
export const supabaseUserService = {
  /** Ensures users row exists and returns UUID (for delivery_access FK). Uses RLS-bypass RPC. */
  async ensureUserIdForDelivery(): Promise<string | null> {
    if (!isSupabaseConfigured()) return null;
    try {
      const { data, error } = await supabase.rpc("ensure_user_id_for_delivery");
      if (error) {
        console.error("ensure_user_id_for_delivery:", error);
        return null;
      }
      return (data as string) || null;
    } catch (error) {
      console.error("ensureUserIdForDelivery:", error);
      return null;
    }
  },

  async getUser(mobile: string): Promise<User | null> {
    if (!isSupabaseConfigured()) return null;

    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('mobile', mobile)
        .single();

      if (error || !data) return null;

      return {
        mobile: data.mobile,
        email: (data as any).email || undefined,
        name: data.name || undefined,
        businessName: (data as any).business_name || undefined,
        upiId: (data as any).upi_id || undefined,
        upiQrImage: (data as any).upi_qr_image || undefined,
        dairyBrandDefaultPrices: parseDairyBrandPrices((data as any).dairy_brand_default_prices),
        registeredAt: data.registered_at,
        language: data.language || 'en',
        subscriptionStatus: data.subscription_status || 'inactive',
        subscriptionPlan: data.subscription_plan || undefined,
        subscriptionExpiry: data.subscription_expiry || undefined,
        subscriptionStartDate: data.subscription_start_date || undefined,
        authProvider: (data as any).auth_provider || undefined,
      };
    } catch (error) {
      console.error('Error fetching user:', error);
      return null;
    }
  },

  async saveUser(user: User): Promise<boolean> {
    if (!isSupabaseConfigured()) return false;

    try {
      const { data: existingUser, error: fetchError } = await supabase
        .from('users')
        .select('business_name, upi_id, upi_qr_image, dairy_brand_default_prices')
        .eq('mobile', user.mobile)
        .maybeSingle();

      if (fetchError && fetchError.code !== 'PGRST116') {
        console.warn('Error fetching existing user for preservation:', fetchError);
      }

      const updateData: any = {
        mobile: user.mobile,
        email: user.email || null,
        name: user.name || null,
        registered_at: user.registeredAt,
        language: user.language || 'en',
        subscription_status: user.subscriptionStatus || 'inactive',
        subscription_plan: user.subscriptionPlan || null,
        subscription_expiry: user.subscriptionExpiry || null,
        subscription_start_date: user.subscriptionStartDate || null,
        auth_provider: user.authProvider || null,
        updated_at: new Date().toISOString(),
      };

      // PIN (password_hash) is never written from the client — only server APIs update it.

      if (user.businessName !== undefined) {
        updateData.business_name = user.businessName || null;
      } else if (existingUser?.business_name) {
        updateData.business_name = existingUser.business_name;
      }

      if (user.upiId !== undefined) {
        updateData.upi_id = user.upiId || null;
      } else if (existingUser?.upi_id) {
        updateData.upi_id = existingUser.upi_id;
      }

      if (user.upiQrImage !== undefined) {
        updateData.upi_qr_image = user.upiQrImage || null;
      } else if (existingUser?.upi_qr_image) {
        updateData.upi_qr_image = existingUser.upi_qr_image;
      }

      if (user.dairyBrandDefaultPrices !== undefined) {
        updateData.dairy_brand_default_prices = user.dairyBrandDefaultPrices;
      } else if (existingUser?.dairy_brand_default_prices) {
        updateData.dairy_brand_default_prices = existingUser.dairy_brand_default_prices;
      }

      const { error } = await supabase
        .from('users')
        .upsert(updateData, {
          onConflict: 'mobile',
        });

      if (error) {
        console.error('Error saving user to Supabase:', error);
        console.warn('User data will be saved to localStorage only. Supabase save failed:', error.message);
        return false;
      }

      return true;
    } catch (error: any) {
      console.error('Error saving user:', error);
      console.warn('User data will be saved to localStorage only. Supabase error:', error.message);
      return false;
    }
  },

  async updateUserSubscription(
    mobile: string | undefined,
    status: 'active' | 'inactive' | 'expired',
    plan?: 'monthly' | 'yearly',
    email?: string | undefined
  ): Promise<boolean> {
    if (!isSupabaseConfigured()) return false;

    try {
      const updateData: any = {
        subscription_status: status,
        updated_at: new Date().toISOString(),
      };

      if (plan) {
        updateData.subscription_plan = plan;
        const expiryDate = new Date();
        if (plan === 'monthly') {
          expiryDate.setMonth(expiryDate.getMonth() + 1);
        } else if (plan === 'yearly') {
          expiryDate.setFullYear(expiryDate.getFullYear() + 1);
        }
        updateData.subscription_expiry = expiryDate.toISOString();
        updateData.subscription_start_date = new Date().toISOString();
      }

      // Update by email if provided (for email users), otherwise by mobile
      if (email) {
        const { error } = await supabase
          .from('users')
          .update(updateData)
          .eq('email', email);
        if (!error) return true;
        // If email update fails, try mobile as fallback
      }
      
      if (mobile) {
        const { error } = await supabase
          .from('users')
          .update(updateData)
          .eq('mobile', mobile);
        return !error;
      }

      return false;
    } catch (error) {
      console.error('Error updating subscription:', error);
      return false;
    }
  },
};

// Customer operations
export const supabaseCustomerService = {
  async getCustomers(): Promise<Customer[]> {
    if (!isSupabaseConfigured()) return [];
    const userId = getCurrentUserId();
    if (!userId) {
      console.warn('getCustomers: No userId found in localStorage');
      return [];
    }

    console.log(`🔍 getCustomers: Fetching customers for user ${userId}`);

    try {
      // CRITICAL: Soft delete - only fetch customers where deleted_at IS NULL
      // This prevents accidentally showing deleted customers
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', userId)
        .is('deleted_at', null) // Only get active customers (soft delete filter)
        .order('order', { ascending: true, nullsFirst: false })
        .order('created_at', { ascending: false });

      if (error) {
        console.error('❌ getCustomers: Supabase error:', error);
        console.error('   Error code:', error.code);
        console.error('   Error message:', error.message);
        console.error('   Error details:', error.details);
        console.error('   UserId used:', userId);
        
        // Check if it's an RLS/permission error
        if (error.code === '42501' || error.message?.includes('permission') || error.message?.includes('policy')) {
          console.error('🚫 RLS Policy Error: User may not have permission or x-user-mobile header not set correctly');
          console.error('   Check if user exists in users table and RLS policies are applied');
        }
        if (error.code === 'PGRST301' || error.message?.includes('JWT')) {
          console.error('🔑 Authentication Error: API key or JWT token issue');
        }
        
        return [];
      }
      
      if (!data) {
        console.warn('⚠️ getCustomers: Supabase returned null data for customers. UserId:', userId);
        return [];
      }
      
      console.log(`✅ getCustomers: Loaded ${data.length} customers from Supabase for user: ${userId}`);

      return data.map((c) => mapCustomerRow(c));
    } catch (error) {
      console.error('Error fetching customers:', error);
      return [];
    }
  },

  async getCustomersByIds(ids: string[]): Promise<Customer[]> {
    if (!isSupabaseConfigured() || ids.length === 0) return [];
    const userId = getCurrentUserId();
    if (!userId) return [];

    try {
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', userId)
        .in('id', ids)
        .is('deleted_at', null);

      if (error || !data) {
        console.error('getCustomersByIds error:', error);
        return [];
      }
      return data.map((c) => mapCustomerRow(c));
    } catch (error) {
      console.error('Error fetching customers by ids:', error);
      return [];
    }
  },

  async getDeletedCustomers(): Promise<Customer[]> {
    if (!isSupabaseConfigured()) return [];
    const userId = getCurrentUserId();
    if (!userId) return [];

    try {
      // Get only deleted customers (where deleted_at IS NOT NULL)
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', userId)
        .not('deleted_at', 'is', null) // Only get deleted customers
        .order('deleted_at', { ascending: false }); // Most recently deleted first

      if (error || !data) return [];

      return data.map((c) => mapCustomerRow(c));
    } catch (error) {
      console.error('Error fetching deleted customers:', error);
      return [];
    }
  },

  async saveCustomer(customer: Customer, position?: number): Promise<boolean> {
    if (!isSupabaseConfigured()) return false;
    const userId = getCurrentUserId();
    if (!userId) {
      console.error('saveCustomer: No userId found. User not logged in?');
      return false;
    }

    console.log(`💾 saveCustomer: Attempting to save customer "${customer.name}" for user ${userId}`);

    try {
      // If position is specified, use the SQL function for atomic shift-and-insert
      if (position !== undefined && position > 0) {
        // Generate view_token if it doesn't exist
        let viewToken = customer.viewToken || crypto.randomUUID();
        
        const { data, error } = await supabase.rpc('insert_customer_at_position', {
          p_user_id: userId,
          p_customer_id: customer.id,
          p_name: customer.name,
          p_phone: customer.phone || '',
          p_address: customer.address || '',
          p_default_morning_ltr: customer.defaultMorningLtr,
          p_default_evening_ltr: customer.defaultEveningLtr,
          p_price_per_ltr: customer.pricePerLtr,
          p_position: position,
        });

        if (error) {
          // If function doesn't exist, fall back to manual shift
          console.warn('SQL function not available, using manual shift:', error);
          return false; // Will be handled by storage.ts manual shift logic
        }

        // After successful insert, update other fields (view_token, etc.)
        // CRITICAL: Fetch existing values first to preserve them if not provided
        const { data: existingForUpdate } = await supabase
          .from('customers')
          .select('view_token, is_on_vacation, opening_balance, order')
          .eq('id', customer.id)
          .single();
        
        const updateFields: any = {
          view_token: viewToken, // Already preserved above
        };
        
        // Only update is_on_vacation if explicitly provided, otherwise preserve existing
        if (customer.isOnVacation !== undefined) {
          updateFields.is_on_vacation = customer.isOnVacation;
        } else if (existingForUpdate?.is_on_vacation !== undefined) {
          updateFields.is_on_vacation = existingForUpdate.is_on_vacation;
        } else {
          updateFields.is_on_vacation = false;
        }
        
        // Only update opening_balance if explicitly provided, otherwise preserve existing
        if (customer.openingBalance !== undefined) {
          updateFields.opening_balance = customer.openingBalance || 0;
        } else if (existingForUpdate?.opening_balance !== undefined) {
          updateFields.opening_balance = existingForUpdate.opening_balance;
        } else {
          updateFields.opening_balance = 0;
        }
        
        // Preserve order (it was already set by the SQL function)
        if (existingForUpdate?.order !== undefined && existingForUpdate.order !== null) {
          updateFields.order = existingForUpdate.order;
        }
        
        const { error: updateError } = await supabase
          .from('customers')
          .update(updateFields)
          .eq('id', customer.id);

        return !updateError;
      }

      // Standard save (no position specified)
      // CRITICAL: Fetch existing customer first to preserve all fields if not provided
      // This prevents data loss when updating customer (e.g., only updating vacation mode)
      const { data: existingCustomer } = await supabase
        .from('customers')
        .select('view_token, is_on_vacation, opening_balance, order')
        .eq('id', customer.id)
        .single();
      
      // Generate view_token if it doesn't exist (for new customers)
      // Otherwise preserve existing view_token
      let viewToken = customer.viewToken;
      if (!viewToken) {
        if (existingCustomer?.view_token) {
          viewToken = existingCustomer.view_token; // Preserve existing
        } else {
          // Generate new token using crypto.randomUUID()
          viewToken = crypto.randomUUID();
        }
      }

      // CRITICAL: Preserve existing values if not provided to prevent data loss
      const upsertData: Record<string, unknown> = {
        ...customerToDb(customer, userId, viewToken),
      };
      
      // Only update is_on_vacation if explicitly provided, otherwise preserve existing
      if (customer.isOnVacation !== undefined) {
        upsertData.is_on_vacation = customer.isOnVacation;
      } else if (existingCustomer?.is_on_vacation !== undefined) {
        upsertData.is_on_vacation = existingCustomer.is_on_vacation;
      } else {
        upsertData.is_on_vacation = false; // Default for new customers
      }
      
      // Only update opening_balance if explicitly provided, otherwise preserve existing
      if (customer.openingBalance !== undefined) {
        upsertData.opening_balance = customer.openingBalance || 0;
      } else if (existingCustomer?.opening_balance !== undefined) {
        upsertData.opening_balance = existingCustomer.opening_balance;
      } else {
        upsertData.opening_balance = 0; // Default for new customers
      }
      
      // Only update order if explicitly provided, otherwise preserve existing
      if (customer.order !== undefined) {
        upsertData.order = customer.order || null;
      } else if (existingCustomer?.order !== undefined && existingCustomer.order !== null) {
        upsertData.order = existingCustomer.order; // Preserve existing order
      }
      // If order is undefined and no existing order, don't set it (will be null for new customers)

      const { data, error } = await supabase
        .from('customers')
        .upsert(upsertData, {
          onConflict: 'id',
        });

      if (error) {
        console.error('❌ saveCustomer: Supabase error:', error);
        console.error('   Error code:', error.code);
        console.error('   Error message:', error.message);
        console.error('   Error details:', error.details);
        console.error('   User ID:', userId);
        console.error('   Customer data:', { id: customer.id, name: customer.name, user_id: upsertData.user_id });
        
        // Check if it's an RLS/permission error
        if (error.code === '42501' || error.message?.includes('permission') || error.message?.includes('policy')) {
          console.error('🚫 RLS Policy Error: User may not have permission or x-user-mobile header not set correctly');
        }
        if (error.code === 'PGRST301' || error.message?.includes('JWT')) {
          console.error('🔑 Authentication Error: API key or JWT token issue');
        }
        
        return false;
      }

      console.log(`✅ saveCustomer: Successfully saved customer "${customer.name}" for user ${userId}`);
      return true;
    } catch (error: any) {
      console.error('❌ saveCustomer: Exception:', error);
      console.error('   Error type:', error?.constructor?.name);
      console.error('   Error message:', error?.message);
      return false;
    }
  },

  async deleteCustomer(customerId: string): Promise<boolean> {
    if (!isSupabaseConfigured()) return false;
    const userId = getCurrentUserId();
    if (!userId) return false;

    try {
      // CRITICAL: Soft delete - set deleted_at timestamp instead of actual DELETE
      // This preserves all data (customer, entries, payments) for recovery
      // Can be restored by setting deleted_at to NULL
      const { error } = await supabase
        .from('customers')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', customerId)
        .eq('user_id', userId);

      return !error;
    } catch (error) {
      console.error('Error soft-deleting customer:', error);
      return false;
    }
  },

  async restoreCustomer(customerId: string): Promise<boolean> {
    if (!isSupabaseConfigured()) return false;
    const userId = getCurrentUserId();
    if (!userId) return false;

    try {
      // Restore soft-deleted customer by setting deleted_at to NULL
      const { error } = await supabase
        .from('customers')
        .update({ deleted_at: null })
        .eq('id', customerId)
        .eq('user_id', userId);

      return !error;
    } catch (error) {
      console.error('Error restoring customer:', error);
      return false;
    }
  },

  /** Ensure customer has view_token in Supabase so public bill links work. */
  async ensureViewToken(customerId: string): Promise<string | null> {
    if (!isSupabaseConfigured()) return null;
    const userId = getCurrentUserId();
    if (!userId) return null;

    try {
      const { data: row, error: fetchError } = await supabase
        .from('customers')
        .select('view_token')
        .eq('id', customerId)
        .eq('user_id', userId)
        .maybeSingle();

      if (fetchError) {
        console.error('ensureViewToken: fetch failed', fetchError);
        return null;
      }

      if (row?.view_token) {
        return row.view_token as string;
      }

      const token = crypto.randomUUID();
      const { error: updateError } = await supabase
        .from('customers')
        .update({ view_token: token })
        .eq('id', customerId)
        .eq('user_id', userId);

      if (updateError) {
        console.error('ensureViewToken: update failed', updateError);
        return null;
      }

      return token;
    } catch (error) {
      console.error('ensureViewToken:', error);
      return null;
    }
  },
};

// Daily Entry operations
export const supabaseEntryService = {
  async getEntries(): Promise<DailyEntry[]> {
    if (!isSupabaseConfigured()) return [];
    const userId = getCurrentUserId();
    if (!userId) return [];

    try {
      const allRows: DailyEntry[] = [];
      let from = 0;

      while (true) {
        const { data, error } = await supabase
          .from("daily_entries")
          .select("*")
          .eq("user_id", userId)
          .order("date", { ascending: false })
          .range(from, from + PAGE_SIZE - 1);

        if (error) {
          console.error("Error fetching entries:", error);
          break;
        }
        if (!data || data.length === 0) break;

        allRows.push(...data.map((e) => mapEntryRow(e)));
        if (data.length < PAGE_SIZE) break;
        from += PAGE_SIZE;
      }

      return allRows;
    } catch (error) {
      console.error("Error fetching entries:", error);
      return [];
    }
  },

  /** Load one customer's month directly (avoids 1000-row global cap hiding early days). */
  async getEntriesByCustomerAndMonth(
    customerId: string,
    year: number,
    month: number
  ): Promise<DailyEntry[]> {
    if (!isSupabaseConfigured()) return [];
    const userId = getCurrentUserId();
    if (!userId) return [];

    const { start, end } = monthDateRange(year, month);

    try {
      const allRows: DailyEntry[] = [];
      let from = 0;

      while (true) {
        const { data, error } = await supabase
          .from("daily_entries")
          .select("*")
          .eq("user_id", userId)
          .eq("customer_id", customerId)
          .gte("date", start)
          .lte("date", end)
          .order("date", { ascending: true })
          .range(from, from + PAGE_SIZE - 1);

        if (error) {
          console.error("Error fetching customer month entries:", error);
          break;
        }
        if (!data || data.length === 0) break;

        allRows.push(...data.map((e) => mapEntryRow(e)));
        if (data.length < PAGE_SIZE) break;
        from += PAGE_SIZE;
      }

      return allRows;
    } catch (error) {
      console.error("Error fetching customer month entries:", error);
      return [];
    }
  },

  /** Load entries for a single date (daily entry / billing day view). */
  async getEntriesForDate(date: string): Promise<DailyEntry[]> {
    if (!isSupabaseConfigured()) return [];
    const userId = getCurrentUserId();
    if (!userId) return [];

    try {
      const { data, error } = await supabase
        .from("daily_entries")
        .select("*")
        .eq("user_id", userId)
        .eq("date", date)
        .order("customer_id", { ascending: true });

      if (error) {
        console.error("Error fetching entries for date:", error);
        return [];
      }
      return (data || []).map((e) => mapEntryRow(e));
    } catch (error) {
      console.error("Error fetching entries for date:", error);
      return [];
    }
  },

  /** Load entries in a date range (for billing / income summaries). */
  async getEntriesByDateRange(startDate: string, endDate: string): Promise<DailyEntry[]> {
    if (!isSupabaseConfigured()) return [];
    const userId = getCurrentUserId();
    if (!userId) return [];

    try {
      const allRows: DailyEntry[] = [];
      let from = 0;

      while (true) {
        const { data, error } = await supabase
          .from("daily_entries")
          .select("*")
          .eq("user_id", userId)
          .gte("date", startDate)
          .lte("date", endDate)
          .order("date", { ascending: true })
          .range(from, from + PAGE_SIZE - 1);

        if (error) {
          console.error("Error fetching entries by date range:", error);
          break;
        }
        if (!data || data.length === 0) break;

        allRows.push(...data.map((e) => mapEntryRow(e)));
        if (data.length < PAGE_SIZE) break;
        from += PAGE_SIZE;
      }

      return allRows;
    } catch (error) {
      console.error("Error fetching entries by date range:", error);
      return [];
    }
  },

  async saveEntries(entries: DailyEntry[]): Promise<void> {
    if (!isSupabaseConfigured()) return;
    const userId = getCurrentUserId();
    if (!userId) throw new Error("User not found");

    try {
      const entriesToUpsert = entries.map((e) => ({
        id: e.id,
        user_id: userId,
        customer_id: e.customerId,
        date: e.date,
        morning_ltr: e.morningLtr,
        evening_ltr: e.eveningLtr,
        total_ltr: e.totalLtr,
        cow_morning_ltr: e.cowMorningLtr ?? null,
        cow_evening_ltr: e.cowEveningLtr ?? null,
        buffalo_morning_ltr: e.buffaloMorningLtr ?? null,
        buffalo_evening_ltr: e.buffaloEveningLtr ?? null,
        created_at: e.createdAt || new Date().toISOString(),
      }));

      // Match DB unique (user_id, customer_id, date) — not id alone (avoids 409 on duplicate days)
      const { error } = await supabase
        .from('daily_entries')
        .upsert(entriesToUpsert, {
          onConflict: 'user_id,customer_id,date',
          ignoreDuplicates: false,
        });

      if (error) {
        console.error('Error upserting entries:', error);
        throw new Error(error.message || 'Failed to save entries');
      }
    } catch (error) {
      console.error('Error saving entries:', error);
      throw error instanceof Error ? error : new Error('Failed to save entries');
    }
  },

  /** Move all milk entries from one customer profile to another (duplicate profile fix). */
  async reassignEntriesCustomerId(
    fromCustomerId: string,
    toCustomerId: string
  ): Promise<{ error: unknown; count?: number }> {
    if (!isSupabaseConfigured()) {
      return { error: new Error('Supabase not configured') };
    }
    const userId = getCurrentUserId();
    if (!userId) return { error: new Error('User not found') };

    try {
      const { data, error } = await supabase
        .from('daily_entries')
        .update({ customer_id: toCustomerId })
        .eq('user_id', userId)
        .eq('customer_id', fromCustomerId)
        .select('id');

      if (error) return { error };
      return { error: null, count: data?.length ?? 0 };
    } catch (error) {
      return { error };
    }
  },

  // Optimized save for specific date (used by saveDailyEntries)
  async saveEntriesForDate(date: string, entries: any[], userId: string): Promise<{ error: any }> {
    if (!isSupabaseConfigured()) return { error: 'Supabase not configured' };

    try {
      // Batch upsert - much faster than individual queries
      const { error } = await supabase
        .from('daily_entries')
        .upsert(entries, {
          onConflict: 'user_id,customer_id,date',
          ignoreDuplicates: false,
        });

      return { error };
    } catch (error: any) {
      return { error };
    }
  },
};

// Payment operations
export const supabasePaymentService = {
  async getPayments(): Promise<Payment[]> {
    if (!isSupabaseConfigured()) return [];
    const userId = getCurrentUserId();
    if (!userId) return [];

    try {
      const { data, error } = await supabase
        .from('payments')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: false });

      if (error || !data) return [];

      return data.map((p) => ({
        id: p.id,
        customerId: p.customer_id,
        amount: p.amount,
        date: p.date,
        note: p.note || undefined,
        createdAt: p.created_at,
      }));
    } catch (error) {
      console.error('Error fetching payments:', error);
      return [];
    }
  },

  async savePayment(payment: Payment): Promise<boolean> {
    if (!isSupabaseConfigured()) return false;
    const userId = getCurrentUserId();
    if (!userId) return false;

    try {
      const { error } = await supabase
        .from('payments')
        .upsert(
          {
            id: payment.id,
            user_id: userId,
            customer_id: payment.customerId,
            amount: payment.amount,
            date: payment.date,
            note: payment.note || null,
            created_at: payment.createdAt,
          },
          { onConflict: 'id' }
        );

      return !error;
    } catch (error) {
      console.error('Error saving payment:', error);
      return false;
    }
  },

  async deletePayment(paymentId: string): Promise<boolean> {
    if (!isSupabaseConfigured()) return false;
    const userId = getCurrentUserId();
    if (!userId) return false;

    try {
      const { error } = await supabase
        .from('payments')
        .delete()
        .eq('id', paymentId)
        .eq('user_id', userId);

      return !error;
    } catch (error) {
      console.error('Error deleting payment:', error);
      return false;
    }
  },
};

// Subscription Payment operations
export const supabaseSubscriptionPaymentService = {
  async saveSubscriptionPayment(
    user_id: string,
    user_email: string | undefined,
    plan: 'monthly' | 'yearly',
    amount: number,
    transaction_id: string,
    upi_id: string
  ): Promise<boolean> {
    if (!isSupabaseConfigured()) return false;

    try {
      const { error } = await supabase
        .from('subscription_payments')
        .insert({
          user_id,
          user_email: user_email || null,
          plan,
          amount,
          transaction_id,
          upi_id,
          payment_channel: 'upi',
          payment_status: 'pending', // Set to pending for manual approval by admin
          verified_at: null, // Will be set when admin approves
        });

      if (error) {
        const errorMessage = error.message || '';
        // Handle table not found error gracefully
        if (errorMessage.includes('could not find') || 
            errorMessage.includes('does not exist') ||
            errorMessage.includes('relation') ||
            errorMessage.includes('schema')) {
          console.warn('subscription_payments table not found. Please create the table in Supabase first.');
          return false;
        }
        console.error('Error saving subscription payment:', error);
        return false;
      }
      return true;
    } catch (error: any) {
      const errorMessage = error?.message || '';
      // Handle table not found error gracefully
      if (errorMessage.includes('could not find') || 
          errorMessage.includes('does not exist') ||
          errorMessage.includes('relation') ||
          errorMessage.includes('schema')) {
        console.warn('subscription_payments table not found. Please create the table in Supabase first.');
        return false;
      }
      console.error('Error saving subscription payment:', error);
      return false;
    }
  },

  async checkTransactionExists(user_id: string | undefined, transaction_id: string, user_email?: string | undefined): Promise<boolean> {
    if (!isSupabaseConfigured() || !transaction_id) return false;

    try {
      // Check if transaction ID exists (should be unique globally)
      // We check both by user_id and user_email to handle email users
      let query = supabase
        .from('subscription_payments')
        .select('id, user_id, user_email')
        .eq('transaction_id', transaction_id);

      const { data, error } = await query.maybeSingle();

      if (error) {
        const errorMessage = error.message || '';
        // Handle table not found error gracefully
        if (errorMessage.includes('could not find') || 
            errorMessage.includes('does not exist') ||
            errorMessage.includes('relation') ||
            errorMessage.includes('schema')) {
          console.warn('subscription_payments table not found. This is normal if the table hasn\'t been created yet.');
          return false;
        }
        console.error('Error checking transaction:', error);
        return false;
      }

      // If transaction exists, verify it matches this user
      if (data) {
        // Check if transaction belongs to this user (by user_id OR email)
        if (user_email && (data.user_id === user_id || data.user_email === user_email)) {
          return true;
        } else if (user_id && data.user_id === user_id) {
          return true;
        }
        // Transaction exists but belongs to another user (or no match)
        return false;
      }

      return false;
    } catch (error) {
      console.error('Error checking transaction exists:', error);
      return false;
    }
  },

  async getSubscriptionPayments(user_id: string, user_email?: string): Promise<any[]> {
    if (!isSupabaseConfigured()) return [];

    try {
      let query = supabase
        .from('subscription_payments')
        .select('*');
      
      // If email is provided, check by both user_id OR user_email
      // This ensures we find payments for email users even if mobile ID changes
      if (user_email) {
        query = query.or(`user_id.eq.${user_id},user_email.eq.${user_email}`);
      } else {
        query = query.eq('user_id', user_id);
      }
      
      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) {
        const errorMessage = error.message || '';
        // Handle table not found error gracefully
        if (errorMessage.includes('could not find') || 
            errorMessage.includes('does not exist') ||
            errorMessage.includes('relation') ||
            errorMessage.includes('schema')) {
          console.warn('subscription_payments table not found. This is normal if the table hasn\'t been created yet.');
          return [];
        }
        console.error('Error fetching subscription payments:', error);
        return [];
      }
      return data || [];
    } catch (error: any) {
      const errorMessage = error?.message || '';
      // Handle table not found error gracefully
      if (errorMessage.includes('could not find') || 
          errorMessage.includes('does not exist') ||
          errorMessage.includes('relation') ||
          errorMessage.includes('schema')) {
        console.warn('subscription_payments table not found. This is normal if the table hasn\'t been created yet.');
        return [];
      }
      console.error('Error fetching subscription payments:', error);
      return [];
    }
  },

  async getSubscriptionPaymentsByEmail(user_email: string): Promise<any[]> {
    if (!isSupabaseConfigured() || !user_email) return [];

    try {
      const { data, error } = await supabase
        .from('subscription_payments')
        .select('*')
        .eq('user_email', user_email)
        .order('created_at', { ascending: false });

      if (error) {
        const errorMessage = error.message || '';
        // Handle table not found error gracefully
        if (errorMessage.includes('could not find') || 
            errorMessage.includes('does not exist') ||
            errorMessage.includes('relation') ||
            errorMessage.includes('schema')) {
          console.warn('subscription_payments table not found. This is normal if the table hasn\'t been created yet.');
          return [];
        }
        console.error('Error fetching subscription payments by email:', error);
        return [];
      }
      return data || [];
    } catch (error: any) {
      const errorMessage = error?.message || '';
      // Handle table not found error gracefully
      if (errorMessage.includes('could not find') || 
          errorMessage.includes('does not exist') ||
          errorMessage.includes('relation') ||
          errorMessage.includes('schema')) {
        console.warn('subscription_payments table not found. This is normal if the table hasn\'t been created yet.');
        return [];
      }
      console.error('Error fetching subscription payments by email:', error);
      return [];
    }
  },
};

// Income & Expense operations
export const supabaseIncomeExpenseService = {
  async getIncomeExpenses(): Promise<any[]> {
    if (!isSupabaseConfigured()) return [];
    const userId = getCurrentUserId();
    if (!userId) return [];

    try {
      const { data, error } = await supabase
        .from('income_expenses')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: false });

      // If table doesn't exist (404), silently return empty array
      if (error) {
        // Check if it's a 404 (table doesn't exist) or other error
        if (error.code === 'PGRST116' || error.message?.includes('does not exist') || error.message?.includes('404')) {
          // Table doesn't exist - this is OK, user can still use localStorage
          return [];
        }
        // Other errors - log but don't throw
        console.warn('Error fetching income/expenses:', error.message);
        return [];
      }

      if (!data) return [];

      return data.map((item) => ({
        id: item.id,
        type: item.type,
        category: item.category || undefined,
        amount: parseFloat(item.amount) || 0,
        date: item.date,
        paymentMethod: item.payment_method || 'cash',
        note: item.note || undefined,
        createdAt: item.created_at,
      }));
    } catch (error: any) {
      // Silently handle errors - table might not exist yet
      if (error?.code === 'PGRST116' || error?.message?.includes('does not exist') || error?.message?.includes('404')) {
        return [];
      }
      console.warn('Error fetching income/expenses:', error?.message || error);
      return [];
    }
  },

  async saveIncomeExpense(entry: any): Promise<boolean> {
    if (!isSupabaseConfigured()) return false;
    const userId = getCurrentUserId();
    if (!userId) return false;

    try {
      const { error } = await supabase
        .from('income_expenses')
        .insert({
          id: entry.id,
          user_id: userId,
          type: entry.type,
          category: entry.category || null,
          amount: entry.amount,
          date: entry.date,
          payment_method: entry.paymentMethod || 'cash',
          note: entry.note || null,
          created_at: entry.createdAt,
        });

      return !error;
    } catch (error) {
      console.error('Error saving income/expense:', error);
      return false;
    }
  },

  async updateIncomeExpense(entry: any): Promise<boolean> {
    if (!isSupabaseConfigured()) return false;
    const userId = getCurrentUserId();
    if (!userId) return false;

    try {
      const { error } = await supabase
        .from('income_expenses')
        .update({
          type: entry.type,
          category: entry.category || null,
          amount: entry.amount,
          date: entry.date,
          payment_method: entry.paymentMethod || 'cash',
          note: entry.note || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', entry.id)
        .eq('user_id', userId);

      return !error;
    } catch (error) {
      console.error('Error updating income/expense:', error);
      return false;
    }
  },

  async deleteIncomeExpense(entryId: string): Promise<boolean> {
    if (!isSupabaseConfigured()) return false;
    const userId = getCurrentUserId();
    if (!userId) return false;

    try {
      const { error } = await supabase
        .from('income_expenses')
        .delete()
        .eq('id', entryId)
        .eq('user_id', userId);

      return !error;
    } catch (error) {
      console.error('Error deleting income/expense:', error);
      return false;
    }
  },
};

// Bill Items operations
export const supabaseBillItemService = {
  async getBillItems(): Promise<any[]> {
    if (!isSupabaseConfigured()) return [];
    const userId = getCurrentUserId();
    if (!userId) return [];

    try {
      const { data, error } = await supabase
        .from('bill_items')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: false });

      if (error) {
        if (error.code === 'PGRST116' || error.message?.includes('does not exist') || error.message?.includes('404')) {
          return [];
        }
        console.warn('Error fetching bill items:', error.message);
        return [];
      }

      if (!data) return [];

      return data.map((item) => ({
        id: item.id,
        customerId: item.customer_id,
        itemName: item.item_name,
        quantity: parseFloat(item.quantity) || 0,
        unit: item.unit || 'kg',
        pricePerUnit: parseFloat(item.price_per_unit) || 0,
        totalAmount: parseFloat(item.total_amount) || 0,
        date: item.date,
        note: item.note || undefined,
        createdAt: item.created_at,
      }));
    } catch (error: any) {
      if (error?.code === 'PGRST116' || error?.message?.includes('does not exist') || error?.message?.includes('404')) {
        return [];
      }
      console.warn('Error fetching bill items:', error?.message || error);
      return [];
    }
  },

  async getBillItemsByCustomer(customerId: string): Promise<any[]> {
    if (!isSupabaseConfigured()) return [];
    const userId = getCurrentUserId();
    if (!userId) return [];

    try {
      const { data, error } = await supabase
        .from('bill_items')
        .select('*')
        .eq('user_id', userId)
        .eq('customer_id', customerId)
        .order('date', { ascending: false });

      if (error) {
        // If table doesn't exist, silently return empty array
        if (error.code === 'PGRST116' || error.message?.includes('does not exist') || error.message?.includes('404')) {
          return [];
        }
        console.warn('Error fetching bill items:', error.message);
        return [];
      }

      if (!data) return [];

      return data.map((item) => ({
        id: item.id,
        customerId: item.customer_id,
        itemName: item.item_name,
        quantity: parseFloat(item.quantity) || 0,
        unit: item.unit || 'kg',
        pricePerUnit: parseFloat(item.price_per_unit) || 0,
        totalAmount: parseFloat(item.total_amount) || 0,
        date: item.date,
        note: item.note || undefined,
        createdAt: item.created_at,
      }));
    } catch (error: any) {
      if (error?.code === 'PGRST116' || error?.message?.includes('does not exist') || error?.message?.includes('404')) {
        return [];
      }
      console.warn('Error fetching bill items:', error?.message || error);
      return [];
    }
  },

  async getBillItemsByCustomerAndMonth(customerId: string, year: number, month: number): Promise<any[]> {
    if (!isSupabaseConfigured()) return [];
    const userId = getCurrentUserId();
    if (!userId) return [];

    try {
      const { start: monthStart, end: monthEnd } = monthDateRange(year, month);

      const { data, error } = await supabase
        .from('bill_items')
        .select('*')
        .eq('user_id', userId)
        .eq('customer_id', customerId)
        .gte('date', monthStart)
        .lte('date', monthEnd)
        .order('date', { ascending: true });

      if (error) {
        if (error.code === 'PGRST116' || error.message?.includes('does not exist') || error.message?.includes('404')) {
          return [];
        }
        console.warn('Error fetching bill items:', error.message);
        return [];
      }

      if (!data) return [];

      return data.map((item) => ({
        id: item.id,
        customerId: item.customer_id,
        itemName: item.item_name,
        quantity: parseFloat(item.quantity) || 0,
        unit: item.unit || 'kg',
        pricePerUnit: parseFloat(item.price_per_unit) || 0,
        totalAmount: parseFloat(item.total_amount) || 0,
        date: item.date,
        note: item.note || undefined,
        createdAt: item.created_at,
      }));
    } catch (error: any) {
      if (error?.code === 'PGRST116' || error?.message?.includes('does not exist') || error?.message?.includes('404')) {
        return [];
      }
      console.warn('Error fetching bill items:', error?.message || error);
      return [];
    }
  },

  async saveBillItem(item: any): Promise<boolean> {
    if (!isSupabaseConfigured()) return false;
    const userId = getCurrentUserId();
    if (!userId) return false;

    try {
      const { error } = await supabase
        .from('bill_items')
        .upsert({
          id: item.id,
          user_id: userId,
          customer_id: item.customerId,
          item_name: item.itemName,
          quantity: item.quantity,
          unit: item.unit || 'kg',
          price_per_unit: item.pricePerUnit,
          total_amount: item.totalAmount,
          date: item.date,
          note: item.note || null,
          created_at: item.createdAt,
        }, {
          onConflict: 'id',
        });

      return !error;
    } catch (error) {
      console.error('Error saving bill item:', error);
      return false;
    }
  },

  async deleteBillItem(itemId: string): Promise<boolean> {
    if (!isSupabaseConfigured()) return false;

    try {
      const { error } = await supabase
        .from('bill_items')
        .delete()
        .eq('id', itemId);

      return !error;
    } catch (error) {
      console.error('Error deleting bill item:', error);
      return false;
    }
  },
};

// Dairy Purchase operations
export const supabaseDairyPurchaseService = {
  async getDairyPurchases(): Promise<DairyPurchase[]> {
    if (!isSupabaseConfigured()) return [];
    const userId = getCurrentUserId();
    if (!userId) return [];

    try {
      const { data, error } = await supabase
        .from('dairy_purchases')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: false });

      if (error) {
        if (error.code === 'PGRST116' || error.message?.includes('does not exist') || error.message?.includes('404')) {
          return [];
        }
        console.warn('Error fetching dairy purchases:', error.message);
        return [];
      }

      if (!data) return [];

      return data.map((item) => {
        // Check if morning_ltr and evening_ltr columns exist
        const hasMorningEveningColumns = item.morning_ltr !== undefined || item.evening_ltr !== undefined;
        
        let morningLtr = 0;
        let eveningLtr = 0;
        
        if (hasMorningEveningColumns) {
          // Columns exist, use them
          morningLtr = parseFloat(item.morning_ltr) || 0;
          eveningLtr = parseFloat(item.evening_ltr) || 0;
        } else {
          // Columns don't exist - try to extract from note or distribute total
          const totalLiters = parseFloat(item.liters) || 0;
          if (item.note) {
            // Try to extract from note format: "Morning: X L, Evening: Y L"
            const morningMatch = item.note.match(/Morning:\s*([\d.]+)\s*L/i);
            const eveningMatch = item.note.match(/Evening:\s*([\d.]+)\s*L/i);
            if (morningMatch) morningLtr = parseFloat(morningMatch[1]) || 0;
            if (eveningMatch) eveningLtr = parseFloat(eveningMatch[1]) || 0;
          }
          // If still no values, put all in morning (better than 0/0)
          if (morningLtr === 0 && eveningLtr === 0 && totalLiters > 0) {
            morningLtr = totalLiters;
          }
        }
        
        return {
          id: item.id,
          date: item.date,
          brand: item.brand,
          morningLtr,
          eveningLtr,
          liters: parseFloat(item.liters) || morningLtr + eveningLtr,
          pricePerLiter: parseFloat(item.price_per_liter) || 0,
          totalAmount: parseFloat(item.total_amount) || 0,
          note: item.note || undefined,
          createdAt: item.created_at,
          updatedAt: item.updated_at,
        };
      });
    } catch (error: any) {
      if (error?.code === 'PGRST116' || error?.message?.includes('does not exist') || error?.message?.includes('404')) {
        return [];
      }
      console.warn('Error fetching dairy purchases:', error?.message || error);
      return [];
    }
  },

  async saveDairyPurchases(purchases: DairyPurchase[]): Promise<void> {
    if (!isSupabaseConfigured()) return;
    const userId = getCurrentUserId();
    if (!userId) return;

    try {
      // SECURITY: Verify all purchases belong to current user
      const purchaseIds = purchases.filter(p => p.id).map(p => p.id);
      if (purchaseIds.length > 0) {
        const { data: existing } = await supabase
          .from('dairy_purchases')
          .select('id, user_id')
          .in('id', purchaseIds);
        
        // Check if any existing record belongs to different user
        if (existing) {
          const foreignRecords = existing.filter(e => e.user_id !== userId);
          if (foreignRecords.length > 0) {
            console.error('Security: Attempted to update dairy purchases belonging to other users');
            // Remove foreign records from save list
            const foreignIds = new Set(foreignRecords.map(r => r.id));
            purchases = purchases.filter(p => !p.id || !foreignIds.has(p.id));
          }
        }
      }

      const purchasesToSave = purchases.map((p) => ({
        id: p.id,
        user_id: userId, // Always set to current user (prevents user_id tampering)
        date: p.date,
        brand: p.brand,
        morning_ltr: p.morningLtr || 0,
        evening_ltr: p.eveningLtr || 0,
        liters: p.liters,
        price_per_liter: p.pricePerLiter,
        total_amount: p.totalAmount,
        note: p.note || null,
        created_at: p.createdAt,
        updated_at: p.updatedAt || p.createdAt,
      }));

      const { error } = await supabase
        .from('dairy_purchases')
        .upsert(purchasesToSave, {
          onConflict: 'id',
        });

      if (error) throw error;
    } catch (error) {
      console.error('Error saving dairy purchases:', error);
      throw error;
    }
  },

  async saveDairyPurchase(purchase: DairyPurchase): Promise<boolean> {
    if (!isSupabaseConfigured()) return false;
    const userId = getCurrentUserId();
    if (!userId) return false;

    try {
      // SECURITY: Check if record exists and belongs to this user before upsert
      if (purchase.id) {
        const { data: existing } = await supabase
          .from('dairy_purchases')
          .select('user_id')
          .eq('id', purchase.id)
          .single();
        
        // If record exists but belongs to different user, reject
        if (existing && existing.user_id !== userId) {
          console.error('Security: Attempted to update dairy purchase belonging to another user');
          return false;
        }
      }

      // SECURITY: Always set user_id to current user (prevents tampering)
      // RLS will also verify this matches the header
      const { error } = await supabase
        .from('dairy_purchases')
        .upsert({
          id: purchase.id,
          user_id: userId, // Always set to current user (prevents user_id tampering)
          date: purchase.date,
          brand: purchase.brand,
          morning_ltr: purchase.morningLtr || 0,
          evening_ltr: purchase.eveningLtr || 0,
          liters: purchase.liters,
          price_per_liter: purchase.pricePerLiter,
          total_amount: purchase.totalAmount,
          note: purchase.note || null,
          created_at: purchase.createdAt,
          updated_at: purchase.updatedAt || purchase.createdAt,
        }, {
          onConflict: 'id',
        })
        .select(); // RLS will filter results

      if (error) {
        // If columns don't exist yet, try without morning_ltr/evening_ltr (backward compatibility)
        if (error.message?.includes('morning_ltr') || error.message?.includes('evening_ltr') || error.code === '42703') {
          console.warn('morning_ltr/evening_ltr columns not found, saving without them. Please run ADD_MORNING_EVENING_LTR_TO_DAIRY_PURCHASES.sql migration.');
          // Store morning/evening in note field temporarily if columns don't exist
          const noteWithBreakdown = purchase.note 
            ? `${purchase.note} | Morning: ${purchase.morningLtr}L, Evening: ${purchase.eveningLtr}L`
            : `Morning: ${purchase.morningLtr}L, Evening: ${purchase.eveningLtr}L`;
          const { error: fallbackError } = await supabase
            .from('dairy_purchases')
            .upsert({
              id: purchase.id,
              user_id: userId,
              date: purchase.date,
              brand: purchase.brand,
              liters: purchase.liters,
              price_per_liter: purchase.pricePerLiter,
              total_amount: purchase.totalAmount,
              note: noteWithBreakdown,
              created_at: purchase.createdAt,
              updated_at: purchase.updatedAt || purchase.createdAt,
            }, {
              onConflict: 'id',
            });
          return !fallbackError;
        }
        console.error('Error saving dairy purchase:', error);
        return false;
      }

      return !error;
    } catch (error) {
      console.error('Error saving dairy purchase:', error);
      return false;
    }
  },

  async updateDairyPurchase(purchase: DairyPurchase): Promise<boolean> {
    if (!isSupabaseConfigured()) return false;
    const userId = getCurrentUserId();
    if (!userId) return false;

    try {
      const updateData: any = {
        date: purchase.date,
        brand: purchase.brand,
        liters: purchase.liters,
        price_per_liter: purchase.pricePerLiter,
        total_amount: purchase.totalAmount,
        note: purchase.note || null,
        updated_at: new Date().toISOString(),
      };

      // Only include morning_ltr/evening_ltr if columns exist (graceful degradation)
      updateData.morning_ltr = purchase.morningLtr || 0;
      updateData.evening_ltr = purchase.eveningLtr || 0;

      const { error } = await supabase
        .from('dairy_purchases')
        .update(updateData)
        .eq('id', purchase.id)
        .eq('user_id', userId);

      if (error) {
        // If columns don't exist, try without them
        if (error.message?.includes('morning_ltr') || error.message?.includes('evening_ltr') || error.code === '42703') {
          console.warn('morning_ltr/evening_ltr columns not found, updating without them');
          delete updateData.morning_ltr;
          delete updateData.evening_ltr;
          const { error: fallbackError } = await supabase
            .from('dairy_purchases')
            .update(updateData)
            .eq('id', purchase.id)
            .eq('user_id', userId);
          return !fallbackError;
        }
        return false;
      }

      return !error;
    } catch (error) {
      console.error('Error updating dairy purchase:', error);
      return false;
    }
  },

  async deleteDairyPurchase(purchaseId: string): Promise<boolean> {
    if (!isSupabaseConfigured()) return false;
    const userId = getCurrentUserId();
    if (!userId) return false;

    try {
      const { error } = await supabase
        .from('dairy_purchases')
        .delete()
        .eq('id', purchaseId)
        .eq('user_id', userId);

      return !error;
    } catch (error) {
      console.error('Error deleting dairy purchase:', error);
      return false;
    }
  },
};
