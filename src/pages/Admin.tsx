import { useState, useEffect } from "react";
import { format } from "date-fns";
import { Users, DollarSign, Crown, CheckCircle2, XCircle, Clock, TrendingUp, RefreshCw, Check, X, AlertCircle, Shield } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";
import { formatNumber } from "@/lib/numberUtils";
import { useAuth, ADMIN_MOBILES } from "@/contexts/AuthContext";
import { supabaseSubscriptionPaymentService, supabaseUserService } from "@/lib/supabaseService";
import {
  buildSubscriptionUpdate,
  computeSubscriptionPeriod,
  type SubscriptionPlan,
  type SubscriptionSource,
} from "@/lib/subscriptionActivation";

const Admin = () => {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [approveDialog, setApproveDialog] = useState<{ open: boolean; payment: any | null }>({ open: false, payment: null });
  const [rejectDialog, setRejectDialog] = useState<{ open: boolean; payment: any | null }>({ open: false, payment: null });
  const [processingPayment, setProcessingPayment] = useState<string | null>(null);
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeSubscriptions: 0,
    expiredSubscriptions: 0,
    inactiveSubscriptions: 0,
    totalPayments: 0,
    totalRevenue: 0,
    pendingPayments: 0,
  });
  const [users, setUsers] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [paymentFilter, setPaymentFilter] = useState<"all" | "pending" | "verified" | "failed">("all");
  const { toast } = useToast();

  const loadData = async () => {
    setDataLoading(true);
    try {
      console.log('🔄 Admin: Loading data...');
      
      // Check Supabase connection
      const { data: { session } } = await supabase.auth.getSession();
      console.log('🔐 Admin session:', session ? 'Active' : 'No session');
      console.log('📧 Admin email from session:', session?.user?.email);
      
      // Load users
      let usersData = [];
      let usersError = null;
      try {
        const { data, error } = await supabase
          .from('users')
          .select('*')
          .order('created_at', { ascending: false });
        usersData = data || [];
        usersError = error;
        
        if (error) {
          console.error('❌ Error loading users:', error);
        } else {
          console.log(`✅ Loaded ${usersData.length} users`);
        }
      } catch (err: any) {
        usersError = err;
        console.error('❌ Exception loading users:', err);
      }

      // Ignore AbortError
      if (usersError && usersError.name !== 'AbortError' && !usersError.message?.includes('aborted')) {
        console.error('❌ Error loading users:', usersError);
        // Continue with empty array
        usersData = [];
      }

      // Load subscription payments
      let paymentsData = [];
      let paymentsError = null;
      try {
        console.log('📋 Admin: Loading subscription payments...');
        const result = await supabase
          .from('subscription_payments')
          .select('*')
          .order('created_at', { ascending: false });
        paymentsData = result.data || [];
        paymentsError = result.error;
        
        if (result.error) {
          console.error('❌ Error loading payments:', result.error);
          console.error('❌ Error code:', result.error.code);
          console.error('❌ Error message:', result.error.message);
          console.error('❌ Error details:', result.error.details);
          console.error('❌ Error hint:', result.error.hint);
        } else {
          console.log(`✅ Loaded ${paymentsData.length} payments`);
          const pendingCount = paymentsData.filter(p => p.payment_status === 'pending').length;
          const verifiedCount = paymentsData.filter(p => p.payment_status === 'verified').length;
          const failedCount = paymentsData.filter(p => p.payment_status === 'failed').length;
          console.log(`📊 Payment breakdown: ${pendingCount} pending, ${verifiedCount} verified, ${failedCount} failed`);
        }
      } catch (err: any) {
        paymentsError = err;
        console.error('❌ Exception loading payments:', err);
        console.error('❌ Exception details:', err.message, err.stack);
      }

      // Handle table not found error gracefully
      if (paymentsError) {
        const errorMessage = paymentsError.message || '';
        if (errorMessage.includes('could not find') || 
            errorMessage.includes('does not exist') ||
            errorMessage.includes('relation') ||
            errorMessage.includes('schema')) {
          console.warn('⚠️ subscription_payments table not found. This is normal if the table hasn\'t been created yet.');
          paymentsData = []; // Use empty array
        } else if (paymentsError.name !== 'AbortError' && !errorMessage.includes('aborted')) {
          console.error('❌ Error loading payments:', paymentsError);
          paymentsData = []; // Ensure empty array on error
        }
      }

      // Ensure we have arrays even if queries failed
      if (!Array.isArray(usersData)) {
        console.warn('⚠️ usersData is not an array, setting to empty array');
        usersData = [];
      }
      if (!Array.isArray(paymentsData)) {
        console.warn('⚠️ paymentsData is not an array, setting to empty array');
        paymentsData = [];
      }

      // Calculate stats
      const activeSubs = usersData.filter(u => u.subscription_status === 'active').length;
      const expiredSubs = usersData.filter(u => u.subscription_status === 'expired').length;
      const inactiveSubs = usersData.filter(u => u.subscription_status === 'inactive' || !u.subscription_status).length;
      const verifiedPayments = paymentsData.filter(p => p.payment_status === 'verified');
      const pendingPayments = paymentsData.filter(p => p.payment_status === 'pending');
      const totalRevenue = verifiedPayments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);

      console.log('📊 Admin Stats:', {
        totalUsers: usersData.length,
        activeSubs,
        expiredSubs,
        inactiveSubs,
        totalPayments: verifiedPayments.length,
        pendingPayments: pendingPayments.length,
        totalRevenue,
      });

      setStats({
        totalUsers: usersData.length,
        activeSubscriptions: activeSubs,
        expiredSubscriptions: expiredSubs,
        inactiveSubscriptions: inactiveSubs,
        totalPayments: verifiedPayments.length,
        totalRevenue,
        pendingPayments: pendingPayments.length,
      });

      setUsers(usersData);
      setPayments(paymentsData);
      
      console.log('✅ Admin: Data loaded successfully');
    } catch (error: any) {
      // Ignore AbortError
      if (error?.name !== 'AbortError' && !error?.message?.includes('aborted')) {
        console.error('❌ Error loading admin data:', error);
        toast({
          title: "Error loading data",
          description: error.message || "Failed to load admin data. Please refresh.",
          variant: "destructive",
        });
        // Set empty arrays on error
        setUsers([]);
        setPayments([]);
        setStats({
          totalUsers: 0,
          activeSubscriptions: 0,
          expiredSubscriptions: 0,
          inactiveSubscriptions: 0,
          totalPayments: 0,
          totalRevenue: 0,
          pendingPayments: 0,
        });
      }
    } finally {
      setDataLoading(false);
      console.log('🏁 Admin: Data loading complete');
    }
  };

  // Auto-refresh payments every 30 seconds
  useEffect(() => {
    if (!isAuthorized) return;
    
    const interval = setInterval(() => {
      loadData();
    }, 30000); // Refresh every 30 seconds
    
    // Also refresh when page becomes visible
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadData();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isAuthorized]);

  useEffect(() => {
    let isMounted = true;
    let timeoutId: NodeJS.Timeout | null = null;
    
    // Check if user is authorized (only admin email)
    const checkAuth = async () => {
      try {
        // Wait a bit for user context to be fully loaded
        await new Promise(resolve => setTimeout(resolve, 300));
        
        if (!isMounted) return;
        
        // Check user mobile number for admin authorization
        const userMobile = user?.mobile;
        
        // Also check localStorage directly as fallback
        const localUserData = localStorage.getItem('milk_user');
        let localUserMobile = null;
        if (localUserData) {
          try {
            const localUser = JSON.parse(localUserData);
            localUserMobile = localUser.mobile;
          } catch (e) {
            console.error("Error parsing local user:", e);
          }
        }
        
        const finalMobile = userMobile || localUserMobile;
        
        // Debug logging
        console.log("🔐 Admin Authorization Check:");
        console.log("  - User object mobile:", user?.mobile);
        console.log("  - LocalStorage mobile:", localUserMobile);
        console.log("  - Final mobile:", finalMobile);
        console.log("  - isAdmin from context:", isAdmin);
        console.log("  - Admin mobiles:", ADMIN_MOBILES);
        
        // Check if mobile matches any admin mobile
        const isAuthorizedMobile = finalMobile && ADMIN_MOBILES.some(
          adminMobile => finalMobile === adminMobile
        );
        
        if (isAuthorizedMobile || isAdmin) {
          if (!isMounted) return;
          console.log("✅ Admin authorized - loading data");
          setIsAuthorized(true);
          // Set loading to false immediately so page shows, then load data in background
          setLoading(false);
          // Load data in background (don't block page display)
          loadData().catch((loadError: any) => {
            // Ignore AbortError during data load
            if (loadError?.name !== 'AbortError' && !loadError?.message?.includes('aborted')) {
              console.error("Error loading admin data:", loadError);
              if (isMounted) {
                toast({
                  title: "Error loading data",
                  description: loadError.message || "Failed to load admin data. Please refresh.",
                  variant: "destructive",
                });
              }
            }
          });
        } else {
          if (!isMounted) return;
          console.log("❌ Admin NOT authorized");
          console.log("  - Mobile checked:", finalMobile);
          console.log("  - Admin list:", ADMIN_MOBILES);
          console.log("  - Comparison:", ADMIN_MOBILES.map(m => ({
            admin: m,
            user: finalMobile,
            match: finalMobile === m
          })));
          setIsAuthorized(false);
          setLoading(false);
          toast({
            title: "Access Denied",
            description: `Only the owner can access this page. Your mobile: ${finalMobile || "not found"}`,
            variant: "destructive",
          });
          setTimeout(() => {
            if (isMounted) {
              navigate("/dashboard");
            }
          }, 2000);
        }
      } catch (error: any) {
        // Ignore AbortError - it's expected when component unmounts
        if (error?.name === 'AbortError' || error?.message?.includes('aborted')) {
          return;
        }
        if (!isMounted) return;
        console.error("Error checking authorization:", error);
        setIsAuthorized(false);
        setLoading(false);
      }
    };

    timeoutId = setTimeout(() => {
      checkAuth();
    }, 100);
    
    // Cleanup function
    return () => {
      isMounted = false;
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [user, isAdmin, navigate, toast]);

  const handleApprovePayment = async (payment: any) => {
    if (!payment) return;
    
    setProcessingPayment(payment.id);
    
    try {
      // Update payment status to verified
      const plan = payment.plan as SubscriptionPlan;
      const period = computeSubscriptionPeriod(plan);
      const paymentChannel = (payment.payment_channel as SubscriptionSource | null) ?? "upi";

      const { error: paymentError } = await supabase
        .from('subscription_payments')
        .update({
          payment_status: 'verified',
          verified_at: new Date().toISOString(),
          verified_by: user?.mobile || 'admin',
          period_start: period.start,
          period_end: period.expiry,
        })
        .eq('id', payment.id);

      if (paymentError) {
        const errorMessage = paymentError.message || '';
        if (errorMessage.includes('could not find') || 
            errorMessage.includes('does not exist') ||
            errorMessage.includes('relation') ||
            errorMessage.includes('schema')) {
          throw new Error('subscription_payments table not found. Please create the table in Supabase first.');
        }
        throw paymentError;
      }

      const normalizeMobile = (raw: string) => {
        const digits = String(raw || "").replace(/\D/g, "");
        return digits.length >= 10 ? digits.slice(-10) : digits;
      };

      const mobile = payment.user_id ? normalizeMobile(payment.user_id) : "";

      let currentSubscription: Record<string, string | null | undefined> = {};
      if (payment.user_email) {
        const { data } = await supabase
          .from("users")
          .select(
            "subscription_status, subscription_expiry, subscription_plan, subscription_start_date, subscription_source"
          )
          .eq("email", payment.user_email)
          .maybeSingle();
        if (data) currentSubscription = data;
      }
      if (!currentSubscription.subscription_expiry && mobile) {
        const { data } = await supabase
          .from("users")
          .select(
            "subscription_status, subscription_expiry, subscription_plan, subscription_start_date, subscription_source"
          )
          .eq("mobile", mobile)
          .maybeSingle();
        if (data) currentSubscription = data;
      }

      const { applied, patch } = buildSubscriptionUpdate(
        currentSubscription,
        plan,
        paymentChannel,
        period
      );

      let userUpdated = false;

      if (applied && Object.keys(patch).length > 0) {
        if (payment.user_email) {
          const { data: emailUpdateData, error: emailError } = await supabase
            .from('users')
            .update(patch)
            .eq('email', payment.user_email)
            .select();

          if (!emailError && emailUpdateData && emailUpdateData.length > 0) {
            userUpdated = true;
            console.log('✅ User subscription updated by email:', payment.user_email);
          } else if (emailError) {
            console.error('❌ Error updating user by email:', emailError);
          } else {
            console.warn('⚠️ No user found with email:', payment.user_email);
          }
        }

        if (!userUpdated && mobile) {
          const { data: mobileUpdateData, error: mobileError } = await supabase
            .from('users')
            .update(patch)
            .eq('mobile', mobile)
            .select();

          if (!mobileError && mobileUpdateData && mobileUpdateData.length > 0) {
            userUpdated = true;
            console.log('✅ User subscription updated by mobile:', mobile);
          } else if (mobileError) {
            console.error('❌ Error updating user by mobile:', mobileError);
            throw new Error(`Failed to update user subscription status: ${mobileError.message}`);
          } else {
            console.warn('⚠️ No user found with mobile:', mobile);
          }
        }
      } else {
        userUpdated = true;
        console.log(
          'ℹ️ Payment verified; user already has equal or longer subscription:',
          currentSubscription.subscription_expiry
        );
      }

      if (!userUpdated) {
        toast({
          title: "Payment verified — account not updated",
          description: `Could not find user ${payment.user_email || payment.user_id} in Supabase. Fix mobile in users table, then set subscription_status to active manually.`,
          variant: "destructive",
        });
      } else {
        const expiryLabel = applied
          ? format(new Date(period.expiry), "dd MMM yyyy")
          : currentSubscription.subscription_expiry
            ? format(new Date(currentSubscription.subscription_expiry), "dd MMM yyyy")
            : format(new Date(period.expiry), "dd MMM yyyy");
        toast({
          title: "Payment Approved",
          description: applied
            ? `Subscription active until ${expiryLabel}. Tell user: Log out → Log in again (or tap Refresh on subscription page).`
            : `Payment recorded. User already active until ${expiryLabel}.`,
        });
      }

      setApproveDialog({ open: false, payment: null });
      await loadData(); // Reload data
    } catch (error: any) {
      console.error("Error approving payment:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to approve payment",
        variant: "destructive",
      });
    } finally {
      setProcessingPayment(null);
    }
  };

  const handleRejectPayment = async (payment: any) => {
    if (!payment) return;
    
    setProcessingPayment(payment.id);
    
    try {
      // Update payment status to failed
      const { error } = await supabase
        .from('subscription_payments')
        .update({
          payment_status: 'failed',
        })
        .eq('id', payment.id);

      if (error) {
        const errorMessage = error.message || '';
        if (errorMessage.includes('could not find') || 
            errorMessage.includes('does not exist') ||
            errorMessage.includes('relation') ||
            errorMessage.includes('schema')) {
          throw new Error('subscription_payments table not found. Please create the table in Supabase first.');
        }
        throw error;
      }

      toast({
        title: "Payment Rejected",
        description: `Payment rejected for ${payment.user_email || payment.user_id}`,
      });

      setRejectDialog({ open: false, payment: null });
      await loadData(); // Reload data
    } catch (error: any) {
      console.error("Error rejecting payment:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to reject payment",
        variant: "destructive",
      });
    } finally {
      setProcessingPayment(null);
    }
  };

  if (loading || !isAuthorized) {
    if (!isAuthorized && !loading) {
      return (
        <div className="min-h-screen bg-background">
          <Header />
          <main className="container py-6 flex items-center justify-center min-h-[60vh]">
            <Card className="max-w-md w-full">
              <CardContent className="p-6 text-center">
                <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
                <h2 className="text-xl font-bold mb-2">Access Denied</h2>
                <p className="text-muted-foreground">Only the owner can access this page.</p>
                <Button onClick={() => navigate("/dashboard")} className="mt-4">
                  Go Home
                </Button>
              </CardContent>
            </Card>
          </main>
        </div>
      );
    }
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container py-6 flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">Loading analytics...</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container py-4 sm:py-6 px-2 sm:px-4">
        <div className="mb-4 sm:mb-6 flex items-center justify-between flex-wrap gap-3 sm:gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Shield className="h-5 w-5 text-primary" />
              <h1 className="font-heading text-xl sm:text-2xl font-bold text-foreground">
                Admin Dashboard
              </h1>
            </div>
            <p className="text-sm sm:text-base text-muted-foreground">
              Manage users, subscriptions, and approve payments
            </p>
          </div>
          <Button onClick={loadData} variant="outline" size="sm" className="h-9 sm:h-10" disabled={dataLoading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${dataLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        {dataLoading && (
          <Card className="mb-4 sm:mb-6 border-blue-500 bg-blue-50 dark:bg-blue-950/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <RefreshCw className="h-5 w-5 text-blue-600 flex-shrink-0 animate-spin" />
                <div>
                  <p className="font-medium text-blue-900 dark:text-blue-100">
                    Loading analytics data...
                  </p>
                  <p className="text-sm text-blue-700 dark:text-blue-300">
                    Please wait while we fetch the latest information
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {stats.pendingPayments > 0 && (
          <Card className="mb-4 sm:mb-6 border-orange-500 bg-orange-50 dark:bg-orange-950/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <AlertCircle className="h-5 w-5 text-orange-600 flex-shrink-0" />
                <div>
                  <p className="font-medium text-orange-900 dark:text-orange-100">
                    {stats.pendingPayments} payment{stats.pendingPayments > 1 ? "s" : ""} pending approval
                  </p>
                  <p className="text-sm text-orange-700 dark:text-orange-300">
                    Please review and approve payments below
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Stats Cards */}
        <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 mb-4 sm:mb-6">
          <Card>
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-blue-500 text-white flex-shrink-0">
                  <Users className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm text-muted-foreground">Total Users</p>
                  <p className="font-heading text-lg sm:text-2xl font-bold">{formatNumber(stats.totalUsers, "en")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-green-500 text-white flex-shrink-0">
                  <Crown className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm text-muted-foreground">Active Subscriptions</p>
                  <p className="font-heading text-lg sm:text-2xl font-bold text-green-600">{formatNumber(stats.activeSubscriptions, "en")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-purple-500 text-white flex-shrink-0">
                  <DollarSign className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm text-muted-foreground">Total Revenue</p>
                  <p className="font-heading text-lg sm:text-2xl font-bold">₹{formatNumber(stats.totalRevenue, "en")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-orange-500 text-white flex-shrink-0">
                  <TrendingUp className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm text-muted-foreground">Total Payments</p>
                  <p className="font-heading text-lg sm:text-2xl font-bold">{formatNumber(stats.totalPayments, "en")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-red-500 text-white flex-shrink-0">
                  <XCircle className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm text-muted-foreground">Expired</p>
                  <p className="font-heading text-lg sm:text-2xl font-bold text-red-600">{formatNumber(stats.expiredSubscriptions, "en")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-gray-500 text-white flex-shrink-0">
                  <Clock className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm text-muted-foreground">Inactive</p>
                  <p className="font-heading text-lg sm:text-2xl font-bold">{formatNumber(stats.inactiveSubscriptions, "en")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className={stats.pendingPayments > 0 ? "border-orange-500 bg-orange-50 dark:bg-orange-950/20" : ""}>
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className={`flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl ${stats.pendingPayments > 0 ? "bg-orange-500" : "bg-yellow-500"} text-white flex-shrink-0`}>
                  <AlertCircle className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm text-muted-foreground">Pending Payments</p>
                  <p className={`font-heading text-lg sm:text-2xl font-bold ${stats.pendingPayments > 0 ? "text-orange-600" : ""}`}>
                    {formatNumber(stats.pendingPayments, "en")}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Users Table */}
        <Card className="mb-4 sm:mb-6">
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">Users ({users.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-0 sm:p-6">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs sm:text-sm">Name/Email</TableHead>
                    <TableHead className="text-xs sm:text-sm">Mobile</TableHead>
                    <TableHead className="text-xs sm:text-sm">Status</TableHead>
                    <TableHead className="text-xs sm:text-sm">Plan</TableHead>
                    <TableHead className="text-xs sm:text-sm">Expires</TableHead>
                    <TableHead className="text-xs sm:text-sm">Registered</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">
                        No users found
                      </TableCell>
                    </TableRow>
                  ) : (
                    users.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="text-xs sm:text-sm">
                          <div className="min-w-0">
                            <p className="font-medium truncate">{user.name || "N/A"}</p>
                            {user.email && <p className="text-xs text-muted-foreground truncate">{user.email}</p>}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs sm:text-sm truncate">{user.mobile || "N/A"}</TableCell>
                        <TableCell>
                          <Badge 
                            variant={
                              user.subscription_status === "active" ? "default" :
                              user.subscription_status === "expired" ? "destructive" : "secondary"
                            }
                            className="text-xs"
                          >
                            {user.subscription_status || "inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs sm:text-sm capitalize">{user.subscription_plan || "N/A"}</TableCell>
                        <TableCell className="text-xs sm:text-sm">
                          {user.subscription_expiry 
                            ? format(new Date(user.subscription_expiry), "dd MMM yyyy")
                            : "N/A"}
                        </TableCell>
                        <TableCell className="text-xs sm:text-sm">
                          {user.created_at 
                            ? format(new Date(user.created_at), "dd MMM yyyy")
                            : "N/A"}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Payments Table */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
              <CardTitle className="text-base sm:text-lg">
                Payments ({payments.length})
                {stats.pendingPayments > 0 && (
                  <Badge variant="secondary" className="ml-2 bg-orange-500 text-white">
                    {stats.pendingPayments} Pending
                  </Badge>
                )}
              </CardTitle>
              <div className="flex gap-2 flex-wrap">
                <Button
                  variant={paymentFilter === "all" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setPaymentFilter("all")}
                  className="h-8 text-xs"
                >
                  All
                </Button>
                <Button
                  variant={paymentFilter === "pending" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setPaymentFilter("pending")}
                  className="h-8 text-xs bg-orange-500 hover:bg-orange-600 text-white"
                >
                  Pending ({stats.pendingPayments})
                </Button>
                <Button
                  variant={paymentFilter === "verified" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setPaymentFilter("verified")}
                  className="h-8 text-xs"
                >
                  Verified
                </Button>
                <Button
                  variant={paymentFilter === "failed" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setPaymentFilter("failed")}
                  className="h-8 text-xs"
                >
                  Failed
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0 sm:p-6">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs sm:text-sm">Date</TableHead>
                    <TableHead className="text-xs sm:text-sm">User</TableHead>
                    <TableHead className="text-xs sm:text-sm">Plan</TableHead>
                    <TableHead className="text-xs sm:text-sm">Amount</TableHead>
                    <TableHead className="text-xs sm:text-sm">Transaction ID</TableHead>
                    <TableHead className="text-xs sm:text-sm">Status</TableHead>
                    <TableHead className="text-xs sm:text-sm">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(() => {
                    const filteredPayments = paymentFilter === "all" 
                      ? payments 
                      : payments.filter(p => p.payment_status === paymentFilter);
                    
                    // Sort: pending first, then by date (newest first)
                    const sortedPayments = [...filteredPayments].sort((a, b) => {
                      if (a.payment_status === "pending" && b.payment_status !== "pending") return -1;
                      if (a.payment_status !== "pending" && b.payment_status === "pending") return 1;
                      const dateA = new Date(a.created_at || 0).getTime();
                      const dateB = new Date(b.created_at || 0).getTime();
                      return dateB - dateA;
                    });

                    if (sortedPayments.length === 0) {
                      return (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-8">
                            {paymentFilter === "pending" 
                              ? "No pending payments found" 
                              : paymentFilter === "all"
                              ? "No payments found"
                              : `No ${paymentFilter} payments found`}
                          </TableCell>
                        </TableRow>
                      );
                    }

                    return sortedPayments.map((payment) => (
                      <TableRow 
                        key={payment.id}
                        className={payment.payment_status === "pending" ? "bg-orange-50 dark:bg-orange-950/20" : ""}
                      >
                        <TableCell className="text-xs sm:text-sm whitespace-nowrap">
                          {payment.created_at 
                            ? format(new Date(payment.created_at), "dd MMM yyyy HH:mm")
                            : "N/A"}
                        </TableCell>
                        <TableCell className="text-xs sm:text-sm min-w-[150px]">
                          <div className="min-w-0">
                            <p className="truncate font-medium">{payment.user_email || payment.user_id || "N/A"}</p>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs sm:text-sm capitalize whitespace-nowrap">{payment.plan || "N/A"}</TableCell>
                        <TableCell className="text-xs sm:text-sm font-medium whitespace-nowrap">₹{formatNumber(payment.amount || 0, "en")}</TableCell>
                        <TableCell className="text-xs sm:text-sm font-mono truncate max-w-[120px]">{payment.transaction_id || "N/A"}</TableCell>
                        <TableCell>
                          <Badge 
                            variant={
                              payment.payment_status === "verified" ? "default" :
                              payment.payment_status === "pending" ? "secondary" : "destructive"
                            }
                            className="text-xs"
                          >
                            {payment.payment_status || "pending"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {payment.payment_status === "pending" ? (
                            <div className="flex items-center gap-1 sm:gap-2 flex-wrap">
                              <Button
                                size="sm"
                                variant="default"
                                className="h-7 sm:h-8 text-xs px-2 sm:px-3"
                                onClick={() => setApproveDialog({ open: true, payment })}
                                disabled={processingPayment === payment.id}
                              >
                                <Check className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                                <span className="hidden sm:inline">Approve</span>
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                className="h-7 sm:h-8 text-xs px-2 sm:px-3"
                                onClick={() => setRejectDialog({ open: true, payment })}
                                disabled={processingPayment === payment.id}
                              >
                                <X className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                                <span className="hidden sm:inline">Reject</span>
                              </Button>
                            </div>
                          ) : payment.payment_status === "verified" ? (
                            <span className="text-xs text-muted-foreground">
                              {payment.verified_at ? format(new Date(payment.verified_at), "dd MMM yyyy") : "Approved"}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">Rejected</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ));
                  })()}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </main>

      {/* Approve Payment Dialog */}
      <AlertDialog open={approveDialog.open} onOpenChange={(open) => setApproveDialog({ open, payment: approveDialog.payment })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Approve Payment?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to approve this payment?
              <br />
              <br />
              <strong>User:</strong> {approveDialog.payment?.user_email || approveDialog.payment?.user_id}
              <br />
              <strong>Plan:</strong> {approveDialog.payment?.plan?.charAt(0).toUpperCase() + approveDialog.payment?.plan?.slice(1)}
              <br />
              <strong>Amount:</strong> ₹{approveDialog.payment?.amount || 0}
              <br />
              <strong>Transaction ID:</strong> {approveDialog.payment?.transaction_id}
              <br />
              <br />
              This will activate the user's subscription immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!processingPayment}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => handleApprovePayment(approveDialog.payment)}
              disabled={!!processingPayment}
              className="bg-green-600 hover:bg-green-700"
            >
              {processingPayment === approveDialog.payment?.id ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Check className="h-4 w-4 mr-2" />
                  Approve Payment
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reject Payment Dialog */}
      <AlertDialog open={rejectDialog.open} onOpenChange={(open) => setRejectDialog({ open, payment: rejectDialog.payment })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject Payment?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to reject this payment?
              <br />
              <br />
              <strong>User:</strong> {rejectDialog.payment?.user_email || rejectDialog.payment?.user_id}
              <br />
              <strong>Plan:</strong> {rejectDialog.payment?.plan?.charAt(0).toUpperCase() + rejectDialog.payment?.plan?.slice(1)}
              <br />
              <strong>Amount:</strong> ₹{rejectDialog.payment?.amount || 0}
              <br />
              <strong>Transaction ID:</strong> {rejectDialog.payment?.transaction_id}
              <br />
              <br />
              This payment will be marked as failed and the user will not get subscription access.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!processingPayment}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => handleRejectPayment(rejectDialog.payment)}
              disabled={!!processingPayment}
              variant="destructive"
            >
              {processingPayment === rejectDialog.payment?.id ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <X className="h-4 w-4 mr-2" />
                  Reject Payment
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Admin;
