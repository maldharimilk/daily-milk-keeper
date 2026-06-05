import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { getUser, saveUser, clearUser, User, isSubscriptionActive, getUserAsync, saveUserAsync } from "@/lib/storage";
import { supabase } from "@/lib/supabase";
import { supabaseSubscriptionPaymentService } from "@/lib/supabaseService";

// ADMIN MOBILE NUMBERS - Only these users can access admin dashboard
export const ADMIN_MOBILES = [
  "9825963117", // Admin mobile number
];

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  hasActiveSubscription: boolean;
  isAdmin: boolean;
  login: (
    mobile: string,
    name?: string,
    language?: "en" | "gu",
    email?: string,
    subscriptionFromServer?: Pick<
      User,
      "subscriptionStatus" | "subscriptionPlan" | "subscriptionExpiry" | "subscriptionStartDate"
    >
  ) => Promise<void>;
  logout: () => Promise<void>;
  refreshAuth?: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Only clear cached data when another user's session was left in localStorage (handled in login()).
  // Do NOT wipe customer/entry data on every app load — that erased visible data when Supabase was slow or RLS failed.

  useEffect(() => {
    let isMounted = true;
    
    // Check if user is already logged in (Supabase Auth or local)
    const checkAuth = async () => {
      // CRITICAL FIX: Always show page immediately, don't wait for Supabase
      // Check localStorage first for instant display (synchronous)
      const localUser = getUser();
      if (localUser) {
        let subscriptionStatus = localUser.subscriptionStatus || "inactive";
        if (localUser.subscriptionExpiry && subscriptionStatus === "active") {
          const expiryDate = new Date(localUser.subscriptionExpiry);
          if (expiryDate < new Date()) {
            subscriptionStatus = "expired";
          }
        }
        // Preserve email from localUser
        if (isMounted) {
          setUser({ ...localUser, subscriptionStatus });
        }
      } else {
        // No local user - set to null immediately
        if (isMounted) {
          setUser(null);
        }
      }
      
      // Show page immediately - don't wait for Supabase
      if (isMounted) {
        setIsLoading(false);
      }

      // Background: push any device-only data to Supabase (prevents data loss)
      if (localUser && import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY) {
        import("@/lib/storage").then(({ syncAllUserDataToSupabase }) => {
          syncAllUserDataToSupabase().catch((err) =>
            console.error("Startup data sync to server:", err)
          );
        });
      }
      
      // Now check Supabase in background (non-blocking)
      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        // Ignore AbortError - it's expected when component unmounts
        if (sessionError && sessionError.name !== 'AbortError') {
          console.error("Session error:", sessionError);
        }
        
        if (!isMounted) return;
        
        if (session?.user) {
          // User is logged in via Supabase Auth
          const mobileId = session.user.email?.split("@")[0] || "email_user";
          // For existing users, use cached data from localStorage first (already set above)
          // Only update if Supabase has newer data
          const savedUser = localUser || await getUserAsync();
          
          if (savedUser && (savedUser.email === session.user.email || savedUser.mobile === mobileId)) {
            // User exists - preserve subscription status and check expiry
            let subscriptionStatus = savedUser.subscriptionStatus || "inactive";
            
            // CRITICAL: Always update email from Supabase session (ensures admin check works)
            if (session.user.email && !savedUser.email) {
              console.log("Updating user email from Supabase session:", session.user.email);
            }
            
            // Check if subscription expired
            if (savedUser.subscriptionExpiry) {
              const expiryDate = new Date(savedUser.subscriptionExpiry);
              if (expiryDate < new Date() && subscriptionStatus === "active") {
                subscriptionStatus = "expired";
              }
            }
            
            // OPTIMIZATION: Only check payments if subscription is inactive (avoid unnecessary queries)
            // Do this in background, don't block UI
            if (subscriptionStatus === "inactive" && session.user.email) {
              // Run payment check in background (don't await, non-blocking)
              supabaseSubscriptionPaymentService.getSubscriptionPaymentsByEmail(session.user.email)
                .then(payments => {
                  if (payments.length > 0) {
                    const latestPayment = payments
                      .filter((p: any) => p.payment_status === "verified")
                      .sort((a: any, b: any) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())[0];
                    
                    if (latestPayment) {
                      const plan = latestPayment.plan;
                      const startDate = new Date(latestPayment.created_at || new Date());
                      const expiryDate = new Date(startDate);
                      
                      if (plan === "monthly") {
                        expiryDate.setMonth(expiryDate.getMonth() + 1);
                      } else if (plan === "yearly") {
                        expiryDate.setFullYear(expiryDate.getFullYear() + 1);
                      }
                      
                      if (expiryDate >= new Date()) {
                        // Update subscription in background
                        const updatedUser: User = {
                          ...savedUser,
                          subscriptionStatus: "active" as const,
                          subscriptionPlan: plan,
                          subscriptionExpiry: expiryDate.toISOString(),
                          subscriptionStartDate: startDate.toISOString(),
                        };
                        saveUserAsync(updatedUser).then(() => {
                          if (isMounted) {
                            setUser(updatedUser);
                          }
                        });
                      }
                    }
                  }
                })
                .catch(error => {
                  console.error("Error checking payments:", error);
                });
            }
            
            // Update user with current session data - ensure email is always set
            // CRITICAL: Always use email from Supabase session if available (for admin check)
            const emailFromSession = session.user.email;
            const updatedUser: User = {
              ...savedUser,
              subscriptionStatus,
              email: emailFromSession || savedUser.email || undefined,
              name: savedUser.name || session.user.user_metadata?.name || undefined,
            };
            
            // If email was missing and now we have it, log it
            if (emailFromSession && !savedUser.email) {
              console.log("Updated user email from Supabase session:", emailFromSession);
            }
            
            if (isMounted) {
              setUser(updatedUser);
            }
            // Save in background, don't block
            saveUserAsync(updatedUser).catch(console.error);
            
            // Sync customer data from Supabase in background when user session is detected
            // This ensures user sees their own data, not data from previous user
            if (import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY) {
              import("@/lib/storage").then(({ getCustomersAsync }) => {
                getCustomersAsync().catch(console.error);
              });
            }
          } else {
            // New user - create basic user first, then check payments in background
            const newUser: User = {
              mobile: mobileId,
              email: session.user.email || undefined,
              name: session.user.user_metadata?.name || undefined,
              registeredAt: session.user.created_at || new Date().toISOString(),
              language: session.user.user_metadata?.language || "en",
              subscriptionStatus: "inactive",
              authProvider: session.user.app_metadata?.provider === "google" ? "google" : "email",
            };
            
            // Set user immediately with basic data
            if (isMounted) {
              setUser(newUser);
            }
            // Save in background, don't block
            saveUserAsync(newUser).catch(console.error);
            
            // Sync customer data from Supabase in background for new users too
            if (import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY) {
              import("@/lib/storage").then(({ getCustomersAsync }) => {
                getCustomersAsync().catch(console.error);
              });
            }
            
            // Check for existing payments by email in background (non-blocking)
            if (session.user.email) {
              supabaseSubscriptionPaymentService.getSubscriptionPaymentsByEmail(session.user.email)
                .then(payments => {
                  if (payments.length > 0) {
                    const latestPayment = payments
                      .filter((p: any) => p.payment_status === "verified")
                      .sort((a: any, b: any) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())[0];
                    
                    if (latestPayment) {
                      const plan = latestPayment.plan;
                      const startDate = new Date(latestPayment.created_at || new Date());
                      const expiryDate = new Date(startDate);
                      
                      if (latestPayment.plan === "monthly") {
                        expiryDate.setMonth(expiryDate.getMonth() + 1);
                      } else if (latestPayment.plan === "yearly") {
                        expiryDate.setFullYear(expiryDate.getFullYear() + 1);
                      }
                      
                      let subscriptionStatus: "active" | "inactive" | "expired" = "active";
                      if (expiryDate < new Date()) {
                        subscriptionStatus = "expired";
                      }
                      
                      // Update user with subscription info
                      const updatedUser: User = {
                        ...newUser,
                        subscriptionStatus,
                        subscriptionPlan: plan,
                        subscriptionExpiry: expiryDate.toISOString(),
                        subscriptionStartDate: startDate.toISOString(),
                      };
                      
                      if (isMounted) {
                        setUser(updatedUser);
                      }
                      saveUserAsync(updatedUser).catch(console.error);
                    }
                  }
                })
                .catch(error => {
                  console.error("Error checking payments:", error);
                });
            }
          }
        }
      } catch (error: any) {
        // Ignore AbortError - it's expected when component unmounts
        if (error?.name === 'AbortError' || error?.message?.includes('aborted')) {
          return;
        }
        if (isMounted) {
          console.error("Error checking auth:", error);
          // On error, user is already set from localStorage above, so no need to change
        }
      }
    };
    
    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_OUT") {
        clearUser();
        setUser(null);
      } else if (session?.user) {
        const savedUser = await getUserAsync();
        if (savedUser) {
          setUser(savedUser);
        }
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Listen for storage changes to update subscription status (removed periodic check for performance)
  useEffect(() => {
    const handleStorageChange = () => {
      const savedUser = getUser();
      if (savedUser) {
        // Quick expiry check
        let subscriptionStatus = savedUser.subscriptionStatus || "inactive";
        if (savedUser.subscriptionExpiry && subscriptionStatus === "active") {
          const expiryDate = new Date(savedUser.subscriptionExpiry);
          if (expiryDate < new Date()) {
            subscriptionStatus = "expired";
          }
        }
        setUser({ ...savedUser, subscriptionStatus });
      }
    };

    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  const login = async (
    mobile: string,
    name?: string,
    language?: "en" | "gu",
    email?: string,
    subscriptionFromServer?: Pick<
      User,
      "subscriptionStatus" | "subscriptionPlan" | "subscriptionExpiry" | "subscriptionStartDate"
    >
  ) => {
    // CRITICAL: Check if different user is logging in - clear old user's data
    const currentUser = getUser();
    if (currentUser && currentUser.mobile !== mobile) {
      console.log(`🔄 User change detected: ${currentUser.mobile} → ${mobile}. Clearing old user's data.`);
      // Clear all user-specific data from localStorage to prevent cross-user data leakage
      // Use exact keys from storage.ts constants
      localStorage.removeItem('milk_customers');
      localStorage.removeItem('milk_entries');
      localStorage.removeItem('milk_payments');
      localStorage.removeItem('milk_dairy_purchases');
      localStorage.removeItem('income_expenses');
      localStorage.removeItem('milk_bill_items');
      console.log('✅ Cleared previous user\'s data from localStorage');
    }
    
    const previousUser = getUser();
    const sameAccount = previousUser?.mobile === mobile;

    const newUser: User = {
      mobile,
      email: email || (sameAccount ? previousUser?.email : undefined),
      name: name || (sameAccount ? previousUser?.name : "") || "",
      registeredAt: sameAccount ? previousUser?.registeredAt || new Date().toISOString() : new Date().toISOString(),
      language: language || (sameAccount ? previousUser?.language : undefined) || "en",
      subscriptionStatus:
        subscriptionFromServer?.subscriptionStatus ??
        (sameAccount ? previousUser?.subscriptionStatus || "inactive" : "inactive"),
      subscriptionPlan:
        subscriptionFromServer?.subscriptionPlan ??
        (sameAccount ? previousUser?.subscriptionPlan : undefined),
      subscriptionExpiry:
        subscriptionFromServer?.subscriptionExpiry ??
        (sameAccount ? previousUser?.subscriptionExpiry : undefined),
      subscriptionStartDate:
        subscriptionFromServer?.subscriptionStartDate ??
        (sameAccount ? previousUser?.subscriptionStartDate : undefined),
      authProvider: sameAccount ? previousUser?.authProvider : undefined,
      businessName: sameAccount ? previousUser?.businessName : undefined,
      upiId: sameAccount ? previousUser?.upiId : undefined,
      upiQrImage: sameAccount ? previousUser?.upiQrImage : undefined,
      dairyBrandDefaultPrices: sameAccount ? previousUser?.dairyBrandDefaultPrices : undefined,
    };
    await saveUser(newUser);
    setUser(newUser);

    // Refresh profile from Supabase in background (don't block navigation)
    if (import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY) {
      getUserAsync()
        .then((refreshed) => {
          if (refreshed && refreshed.mobile === mobile) {
            saveUser({
              ...newUser,
              ...refreshed,
              mobile,
              name: name || refreshed.name || newUser.name,
            }).then(() => setUser(getUser()));
          }
        })
        .catch((error) => {
          console.error("Error fetching user from Supabase in login:", error);
        });
    }
    
    // Trigger language update event for LanguageContext
    if (language) {
      localStorage.setItem("app_language", language);
      // Dispatch custom event to notify LanguageContext
      window.dispatchEvent(new Event('user-logged-in'));
    }
    
    // Sync in background — do not block login/navigation (was causing white screen on slow mobile)
    if (import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY) {
      import("@/lib/storage").then(({ syncAllUserDataToSupabase }) => {
        syncAllUserDataToSupabase().catch((err) =>
          console.error("Post-login data sync:", err)
        );
      });
    }
  };

  const logout = async () => {
    try {
      // Set logout flag to prevent auto-login
      localStorage.setItem("logout_flag", "true");
      
      // Sign out from Supabase Auth if logged in via email/Google
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      // Ignore AbortError during logout
      if (sessionError && sessionError.name !== 'AbortError') {
        console.error("Session error during logout:", sessionError);
      }
      if (session) {
        try {
          // Sign out from Supabase - this should clear the session
          await supabase.auth.signOut();
          // Wait a bit to ensure session is cleared
          await new Promise(resolve => setTimeout(resolve, 100));
        } catch (signOutError: any) {
          // Ignore AbortError during signOut
          if (signOutError?.name !== 'AbortError' && !signOutError?.message?.includes('aborted')) {
            console.error("Sign out error:", signOutError);
          }
        }
      }
      
      // Clear localStorage user data ONLY - DO NOT clear customer/entry/payment data
      // Customer, entry, and payment data should persist across logins/logouts
      // They are user-specific and stored in Supabase, so they will be loaded correctly on next login
      clearUser();
      
      // Set user to null
      setUser(null);
      
      // Keep logout flag for a short time to prevent auto-login
      // It will be cleared when user explicitly tries to login again
    } catch (error) {
      console.error("Error during logout:", error);
      // Still clear local data even if Supabase signout fails
      clearUser();
      localStorage.setItem("logout_flag", "true");
      setUser(null);
    }
  };

  const refreshAuth = async () => {
    try {
      const savedUser = await getUserAsync();
      if (!savedUser) return;

      // First, check users table in Supabase for subscription status (most reliable)
      // This is updated immediately when admin approves payment
      try {
        const { data: userData, error } = await supabase
          .from('users')
          .select('subscription_status, subscription_plan, subscription_expiry, subscription_start_date')
          .eq('mobile', savedUser.mobile)
          .maybeSingle();
        
        if (!error && userData) {
          if (userData.subscription_status === 'active' && userData.subscription_expiry) {
            const expiryDate = new Date(userData.subscription_expiry);
            if (expiryDate >= new Date()) {
              const updatedUser: User = {
                ...savedUser,
                subscriptionStatus: "active" as const,
                subscriptionPlan: userData.subscription_plan,
                subscriptionExpiry: userData.subscription_expiry,
                subscriptionStartDate: userData.subscription_start_date,
              };
              await saveUserAsync(updatedUser);
              setUser(updatedUser);
              return;
            } else {
              // Subscription expired
              const updatedUser: User = {
                ...savedUser,
                subscriptionStatus: "expired" as const,
                subscriptionPlan: userData.subscription_plan,
                subscriptionExpiry: userData.subscription_expiry,
                subscriptionStartDate: userData.subscription_start_date,
              };
              await saveUserAsync(updatedUser);
              setUser(updatedUser);
              return;
            }
          } else if (userData.subscription_status === 'expired') {
            const updatedUser: User = {
              ...savedUser,
              subscriptionStatus: "expired" as const,
              subscriptionPlan: userData.subscription_plan,
              subscriptionExpiry: userData.subscription_expiry,
              subscriptionStartDate: userData.subscription_start_date,
            };
            await saveUserAsync(updatedUser);
            setUser(updatedUser);
            return;
          }
        }
      } catch (error) {
        console.error("Error checking user subscription in refreshAuth:", error);
      }

      // Also check for verified payments by mobile number (fallback)
      try {
        const payments = await supabaseSubscriptionPaymentService.getSubscriptionPayments(
          savedUser.mobile,
          savedUser.email
        );
        
        if (payments.length > 0) {
          // Get the latest verified payment
          const latestPayment = payments
            .filter((p: any) => p.payment_status === "verified")
            .sort((a: any, b: any) => new Date(b.verified_at || b.created_at || 0).getTime() - new Date(a.verified_at || a.created_at || 0).getTime())[0];
          
          if (latestPayment) {
            const plan = latestPayment.plan;
            // Use verified_at if available (when payment was approved), otherwise use created_at
            const startDate = new Date(latestPayment.verified_at || latestPayment.created_at || new Date());
            const expiryDate = new Date(startDate);
            
            if (plan === "monthly") {
              expiryDate.setMonth(expiryDate.getMonth() + 1);
            } else if (plan === "yearly") {
              expiryDate.setFullYear(expiryDate.getFullYear() + 1);
            }
            
            // Update subscription if not expired
            if (expiryDate >= new Date()) {
              const updatedUser: User = {
                ...savedUser,
                subscriptionStatus: "active" as const,
                subscriptionPlan: plan,
                subscriptionExpiry: expiryDate.toISOString(),
                subscriptionStartDate: startDate.toISOString(),
              };
              
              await saveUserAsync(updatedUser);
              setUser(updatedUser);
              return;
            }
          }
        }
      } catch (error) {
        console.error("Error checking payments in refreshAuth:", error);
      }
      
      // Fallback to saved user
      setUser(savedUser);
    } catch (error) {
      console.error("Error in refreshAuth:", error);
      const savedUser = await getUserAsync();
      if (savedUser) {
        setUser(savedUser);
      }
    }
  };

  // Check if user is admin (owner) - based on mobile number
  const isAdmin = user?.mobile ? ADMIN_MOBILES.some(
    adminMobile => user.mobile === adminMobile
  ) : false;

  // Compute subscription status based on current user (directly from context user, not localStorage)
  // Admin users always have active subscription (they don't need to pay)
  const hasActiveSubscription = isAdmin || (user 
    ? (user.subscriptionStatus === "active" && (!user.subscriptionExpiry || new Date(user.subscriptionExpiry) >= new Date()))
    : false);

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-sm text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, hasActiveSubscription, isAdmin, login, logout, refreshAuth }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
