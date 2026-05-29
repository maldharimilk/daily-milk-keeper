import { createClient } from '@supabase/supabase-js';

// Get environment variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// Validate environment variables
if (!supabaseUrl || !supabaseAnonKey) {
  console.error('⚠️ Supabase environment variables not set!');
  console.error('   VITE_SUPABASE_URL:', supabaseUrl ? 'SET' : 'NOT SET');
  console.error('   VITE_SUPABASE_ANON_KEY:', supabaseAnonKey ? 'SET' : 'NOT SET');
  console.error('   Please add these to your .env file or Vercel environment variables');
}

/** Digits-only mobile for RLS (must match users.mobile / user_id in DB) */
export const getCurrentUserMobile = (): string | null => {
  try {
    const userData = localStorage.getItem('milk_user');
    if (userData) {
      const user = JSON.parse(userData);
      const mobile = user.mobile?.replace(/\D/g, "");
      return mobile || null;
    }
  } catch (e) {
    console.error("Error getting user mobile:", e);
  }
  return null;
};

// Create Supabase client with custom headers for RLS
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
  global: {
    headers: {
      'x-user-mobile': getCurrentUserMobile() || '',
    },
    fetch: (url, options = {}) => {
      const currentMobile = getCurrentUserMobile();
      const headers = new Headers(options.headers as HeadersInit | undefined);

      if (currentMobile) {
        headers.set('x-user-mobile', currentMobile);
      } else {
        console.warn('Supabase request: no x-user-mobile (user not logged in?)');
      }

      if (supabaseAnonKey && !headers.has('apikey')) {
        headers.set('apikey', supabaseAnonKey);
      }

      return fetch(url, { ...options, headers });
    },
  },
});

// Database types
export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          mobile: string;
          name: string | null;
          registered_at: string;
          language: 'en' | 'gu' | null;
          subscription_status: 'active' | 'inactive' | 'expired' | null;
          subscription_plan: 'monthly' | 'yearly' | null;
          subscription_expiry: string | null;
          subscription_start_date: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          mobile: string;
          name?: string | null;
          registered_at?: string;
          language?: 'en' | 'gu' | null;
          subscription_status?: 'active' | 'inactive' | 'expired' | null;
          subscription_plan?: 'monthly' | 'yearly' | null;
          subscription_expiry?: string | null;
          subscription_start_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          mobile?: string;
          name?: string | null;
          registered_at?: string;
          language?: 'en' | 'gu' | null;
          subscription_status?: 'active' | 'inactive' | 'expired' | null;
          subscription_plan?: 'monthly' | 'yearly' | null;
          subscription_expiry?: string | null;
          subscription_start_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      customers: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          phone: string;
          address: string;
          default_morning_ltr: number;
          default_evening_ltr: number;
          price_per_ltr: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          phone: string;
          address: string;
          default_morning_ltr: number;
          default_evening_ltr: number;
          price_per_ltr: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          phone?: string;
          address?: string;
          default_morning_ltr?: number;
          default_evening_ltr?: number;
          price_per_ltr?: number;
          created_at?: string;
        };
      };
      daily_entries: {
        Row: {
          id: string;
          user_id: string;
          customer_id: string;
          date: string;
          morning_ltr: number;
          evening_ltr: number;
          total_ltr: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          customer_id: string;
          date: string;
          morning_ltr: number;
          evening_ltr: number;
          total_ltr: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          customer_id?: string;
          date?: string;
          morning_ltr?: number;
          evening_ltr?: number;
          total_ltr?: number;
          created_at?: string;
        };
      };
      payments: {
        Row: {
          id: string;
          user_id: string;
          customer_id: string;
          amount: number;
          date: string;
          note: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          customer_id: string;
          amount: number;
          date: string;
          note?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          customer_id?: string;
          amount?: number;
          date?: string;
          note?: string | null;
          created_at?: string;
        };
      };
    };
  };
}
