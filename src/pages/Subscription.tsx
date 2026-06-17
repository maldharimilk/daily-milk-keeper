import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { CreditCard, Check, Crown, Zap, QrCode, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import { getUserAsync, saveUserAsync } from "@/lib/storage";
import { supabaseSubscriptionPaymentService } from "@/lib/supabaseService";
import { formatNumber } from "@/lib/numberUtils";
import { format } from "date-fns";
import { RefreshCw } from "lucide-react";
import { UPIPaymentDialog } from "@/components/UPIPaymentDialog";
import { SUBSCRIPTION_PLANS } from "@/lib/subscriptionPlans";
import {
  getStoreDisplayName,
  usesStoreBilling,
  usesUpiSubscription,
} from "@/lib/subscriptionPlatform";
import { purchaseAndVerifyStoreSubscription } from "@/lib/storeBillingBridge";

const Subscription = () => {
  const [selectedPlan, setSelectedPlan] = useState<"monthly" | "yearly" | null>(null);
  const [showUPIDialog, setShowUPIDialog] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { user, hasActiveSubscription, isAdmin, refreshAuth } = useAuth();
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    // Admin/Owner should never see subscription page - redirect immediately
    if (isAdmin) {
      navigate("/dashboard", { replace: true });
      return;
    }

    // IMPORTANT: Check user subscription status directly 
    // This ensures email users who paid are not asked to pay again
    // Also refresh auth to ensure latest subscription status is loaded from Supabase
    if (refreshAuth) {
      refreshAuth();
    }
    
    // Check if subscription is active and not expired
    if (user?.subscriptionStatus === "active" && user.subscriptionExpiry) {
      const expiryDate = new Date(user.subscriptionExpiry);
      // Only redirect if subscription is still valid (not expired)
      if (expiryDate >= new Date()) {
        navigate("/dashboard", { replace: true });
        return;
      }
    }
    
    // Double-check with hasActiveSubscription (fallback)
    if (hasActiveSubscription) {
      navigate("/dashboard", { replace: true });
    }
  }, [user, hasActiveSubscription, isAdmin, navigate, refreshKey, refreshAuth]);

  // Auto-refresh subscription status every 5 seconds when payment is pending
  useEffect(() => {
    if (isAdmin) return;
    if (user?.subscriptionStatus === "active") return;
    
    const interval = setInterval(() => {
      if (refreshAuth) {
        refreshAuth();
      }
    }, 5000); // Check every 5 seconds
    
    return () => clearInterval(interval);
  }, [user, isAdmin, refreshAuth]);

  const isWebUpi = usesUpiSubscription();
  const isStoreBilling = usesStoreBilling();
  const storeName = getStoreDisplayName();

  const plans = SUBSCRIPTION_PLANS.map((plan) => ({
    id: plan.id,
    name: plan.id === "monthly" ? t("subscription.monthly") : t("subscription.yearly"),
    price: plan.priceInr,
    period: plan.period,
    icon: plan.id === "monthly" ? Zap : Crown,
    popular: !!plan.popular,
    savings: plan.savingsLabel,
  }));

  const features = [
    t("subscription.unlimitedCustomers"),
    t("subscription.dailyEntries"),
    t("subscription.billingReports"),
    t("subscription.pdfExport"),
    t("subscription.multiLanguage"),
  ];

  const handlePlanSelection = async (plan: "monthly" | "yearly") => {
    if (isProcessing) return;

    if (isStoreBilling) {
      setSelectedPlan(plan);
      setIsProcessing(true);
      try {
        const currentUser = await getUserAsync();
        if (!currentUser?.mobile) {
          throw new Error("User not found");
        }

        const result = await purchaseAndVerifyStoreSubscription(plan, {
          mobile: currentUser.mobile,
          email: currentUser.email,
        });

        if (!result.success || !result.active) {
          throw new Error(result.error || "Purchase could not be verified");
        }

        const planDetails = SUBSCRIPTION_PLANS.find((p) => p.id === plan);
        const expiry = new Date();
        if (plan === "monthly") {
          expiry.setMonth(expiry.getMonth() + 1);
        } else {
          expiry.setFullYear(expiry.getFullYear() + 1);
        }

        await saveUserAsync({
          ...currentUser,
          subscriptionStatus: "active",
          subscriptionPlan: plan,
          subscriptionExpiry: expiry.toISOString(),
          subscriptionStartDate: new Date().toISOString(),
        });

        if (refreshAuth) {
          await refreshAuth();
        }
        window.dispatchEvent(new Event("storage"));

        toast({
          title: t("subscription.success"),
          description: t("subscription.successDesc"),
        });
        navigate("/dashboard", { replace: true });
      } catch (error) {
        console.error("Store purchase error:", error);
        toast({
          title: t("subscription.error"),
          description: error instanceof Error ? error.message : t("subscription.errorDesc"),
          variant: "destructive",
        });
      } finally {
        setIsProcessing(false);
        setSelectedPlan(null);
      }
      return;
    }

    setSelectedPlan(plan);
    setShowUPIDialog(true);
  };

  const handlePaymentComplete = async (transactionId: string) => {
    if (!selectedPlan) return;

    setIsProcessing(true);

    try {
      const currentUser = await getUserAsync();
      if (!currentUser) {
        throw new Error("User not found");
      }

      // Get selected plan details
      const selectedPlanDetails = plans.find(p => p.id === selectedPlan);
      if (!selectedPlanDetails) {
        throw new Error("Plan not found");
      }

      // Get UPI ID from environment
      const upiId = import.meta.env.VITE_UPI_ID || "your-upi@paytm";

      // Check if transaction ID already exists (prevent duplicate payments)
      // Check by both mobile/user_id and email to handle email users properly
      const transactionExists = await supabaseSubscriptionPaymentService.checkTransactionExists(
        currentUser.mobile,
        transactionId,
        currentUser.email
      );

      if (transactionExists) {
        toast({
          title: t("payment.upi.duplicateTransaction"),
          description: t("payment.upi.duplicateTransactionDesc"),
          variant: "destructive",
        });
        setIsProcessing(false);
        setSelectedPlan(null);
        setShowUPIDialog(false);
        return;
      }

      // Save payment record to Supabase (status will be 'pending' for admin approval)
      await supabaseSubscriptionPaymentService.saveSubscriptionPayment(
        currentUser.mobile,
        currentUser.email,
        selectedPlan,
        selectedPlanDetails.price,
        transactionId,
        upiId
      );

      // DO NOT activate subscription automatically - wait for admin approval
      // Subscription will be activated when admin approves the payment in Admin dashboard
      
      // Refresh auth context
      if (refreshAuth) {
        await refreshAuth();
      }
      
      // Trigger storage event to update auth context
      window.dispatchEvent(new Event('storage'));
      
      // Refresh the page state
      setRefreshKey(prev => prev + 1);
      
      // Show success message - payment pending approval
      toast({
        title: t("subscription.paymentSubmitted") || "Payment Submitted",
        description: `Your payment has been submitted for approval. Transaction ID: ${transactionId}. You will receive access once approved.`,
      });

      // DON'T redirect - user should see that payment is pending
      // They will be redirected when admin approves the payment
      setIsProcessing(false);
      setSelectedPlan(null);
      setShowUPIDialog(false);
    } catch (error) {
      console.error("Payment completion error:", error);
      toast({
        title: t("subscription.error"),
        description: error instanceof Error ? error.message : t("subscription.errorDesc"),
        variant: "destructive",
      });
      setIsProcessing(false);
      setSelectedPlan(null);
      setShowUPIDialog(false);
    }
  };

  // If user has active subscription, show subscription info
  if (user?.subscriptionStatus === "active" && user.subscriptionExpiry) {
    const expiryDate = new Date(user.subscriptionExpiry);
    const isExpired = expiryDate < new Date();

    if (!isExpired) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/5 via-background to-accent/5 p-3 sm:p-4">
          <Card className="w-full max-w-md shadow-lg mx-2 sm:mx-auto">
            <CardHeader className="space-y-1 text-center px-4 sm:px-6 pt-4 sm:pt-6">
              <div className="mx-auto mb-3 sm:mb-4 flex h-12 w-12 sm:h-16 sm:w-16 items-center justify-center rounded-full bg-green-500 text-white">
                <Check className="h-6 w-6 sm:h-8 sm:w-8" />
              </div>
              <CardTitle className="text-xl sm:text-2xl font-heading font-bold break-words px-2">
                {t("subscription.active")}
              </CardTitle>
              <CardDescription className="text-sm sm:text-base break-words px-2">
                {t("subscription.expires")} {format(expiryDate, "dd MMM yyyy")}
              </CardDescription>
            </CardHeader>
            <CardContent className="px-4 sm:px-6 pb-4 sm:pb-6">
              <Button
                onClick={() => navigate("/dashboard")}
                className="w-full h-10 sm:h-11 text-sm sm:text-base font-medium"
              >
                <span className="truncate">{t("subscription.continue")}</span>
              </Button>
            </CardContent>
          </Card>
        </div>
      );
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/5 p-3 sm:p-4 py-6 sm:py-8">
      <div className="mx-auto max-w-6xl px-2 sm:px-4">
        <div className="mb-6 sm:mb-8 text-center">
          <div className="flex items-center justify-center gap-3 mb-2">
            <h1 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground break-words px-2">
              {t("subscription.title")}
            </h1>
            {refreshAuth && (
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  setIsRefreshing(true);
                  try {
                    await refreshAuth();
                    toast({
                      title: "Subscription Status Refreshed",
                      description: "Checking for payment approval...",
                    });
                    setRefreshKey(prev => prev + 1);
                  } catch (error) {
                    console.error("Error refreshing:", error);
                  } finally {
                    setIsRefreshing(false);
                  }
                }}
                disabled={isRefreshing}
                className="h-8 w-8 sm:h-9 sm:w-9 p-0"
                title="Refresh subscription status"
              >
                <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
              </Button>
            )}
          </div>
          <p className="text-base sm:text-lg text-muted-foreground break-words px-2">
            {t("subscription.subtitle")}
          </p>
          <p className="mt-2 text-xs sm:text-sm text-muted-foreground break-words px-2">
            {t("subscription.description")}
          </p>
          {isWebUpi && user && user.subscriptionStatus !== "active" && (
            <p className="mt-3 text-xs sm:text-sm text-orange-600 dark:text-orange-400 break-words px-2">
              {t("subscription.pendingApprovalHint")}
            </p>
          )}
          {isStoreBilling && (
            <p className="mt-3 text-xs sm:text-sm text-muted-foreground break-words px-2">
              {t("subscription.storeBillingNote").replace("{store}", storeName)}
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-2 mb-6 sm:mb-8">
          {plans.map((plan) => {
            const Icon = plan.icon;
            const isSelected = selectedPlan === plan.id;
            const isProcessingPlan = isProcessing && selectedPlan === plan.id;

            return (
              <Card
                key={plan.id}
                className={`relative transition-all hover:shadow-lg ${
                  plan.popular
                    ? "border-2 border-primary shadow-md"
                    : "border"
                } ${isSelected ? "ring-2 ring-primary" : ""}`}
              >
                {plan.popular && (
                  <div className="absolute -top-2 sm:-top-3 left-1/2 -translate-x-1/2 z-10">
                    <span className="rounded-full bg-primary px-2 sm:px-3 py-0.5 sm:py-1 text-xs font-semibold text-primary-foreground whitespace-nowrap">
                      {plan.savings}
                    </span>
                  </div>
                )}
                <CardHeader className="p-4 sm:p-6">
                  <div className="mb-3 sm:mb-4 flex items-center gap-2 sm:gap-3">
                    <div className={`rounded-lg p-1.5 sm:p-2 flex-shrink-0 ${
                      plan.popular ? "bg-primary text-primary-foreground" : "bg-muted"
                    }`}>
                      <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <CardTitle className="text-lg sm:text-xl break-words">{plan.name}</CardTitle>
                      <CardDescription className="text-xs sm:text-sm break-words">
                        {t("subscription.price")}: ₹{formatNumber(plan.price, language)}/{plan.period === "month" ? t("subscription.monthly").split(" ")[0] : t("subscription.yearly").split(" ")[0]}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 sm:space-y-4 p-4 sm:p-6 pt-0">
                  <div className="space-y-2">
                    <p className="text-xs sm:text-sm font-semibold text-foreground break-words">
                      {t("subscription.features")}:
                    </p>
                    <ul className="space-y-1.5 sm:space-y-2">
                      {features.map((feature, index) => (
                        <li key={index} className="flex items-start gap-2 text-xs sm:text-sm text-muted-foreground">
                          <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary flex-shrink-0 mt-0.5" />
                          <span className="break-words flex-1">{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Button
                    onClick={() => handlePlanSelection(plan.id)}
                    disabled={isProcessing}
                    className={`w-full h-10 sm:h-11 text-sm sm:text-base font-medium ${
                      plan.popular
                        ? "bg-primary hover:bg-primary/90"
                        : ""
                    }`}
                  >
                    {isProcessingPlan ? (
                      <>
                        <CreditCard className="mr-2 h-4 w-4 animate-spin flex-shrink-0" />
                        <span className="truncate">{t("subscription.processing")}</span>
                      </>
                    ) : isStoreBilling ? (
                      <>
                        <Smartphone className="mr-2 h-4 w-4 flex-shrink-0" />
                        <span className="truncate">
                          {t("subscription.payWithStore").replace("{store}", storeName)}
                        </span>
                      </>
                    ) : (
                      <>
                        <QrCode className="mr-2 h-4 w-4 flex-shrink-0" />
                        <span className="truncate">{t("subscription.payWithUPI")}</span>
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="text-center text-xs sm:text-sm text-muted-foreground px-2 break-words">
          {isWebUpi ? (
            <>
              <p>{t("subscription.webSecureNote")}</p>
              <p className="mt-1">{t("subscription.webActivationNote")}</p>
            </>
          ) : (
            <>
              <p>{t("subscription.storeSecureNote").replace("{store}", storeName)}</p>
              <p className="mt-1">{t("subscription.storeActivationNote")}</p>
            </>
          )}
        </div>
      </div>

      {/* UPI Payment Dialog — web/PWA only */}
      {isWebUpi && selectedPlan && (
        <UPIPaymentDialog
          open={showUPIDialog}
          onOpenChange={setShowUPIDialog}
          amount={plans.find(p => p.id === selectedPlan)?.price || 0}
          plan={selectedPlan}
          onPaymentComplete={handlePaymentComplete}
        />
      )}
    </div>
  );
};

export default Subscription;
