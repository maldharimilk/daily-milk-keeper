import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Phone, User as UserIcon, Milk, Languages, ArrowLeft, Lock, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import { Language } from "@/lib/translations";
import { otpService } from "@/lib/otpService";
import { userExists, verifyPassword, getUserAsync, saveUserAsync } from "@/lib/storage";
import type { User } from "@/lib/storage";
import { supabaseUserService } from "@/lib/supabaseService";
import PWAInstallButton from "@/components/PWAInstallButton";

async function parseApiResponse(response: Response): Promise<Record<string, unknown>> {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new Error(text.trim().slice(0, 120) || `Server error (${response.status})`);
  }
}

const Login = () => {
  // Mobile OTP states
  const [mobile, setMobile] = useState("");
  const [mobileName, setMobileName] = useState("");
  const [otp, setOtp] = useState("");
  const [mobilePassword, setMobilePassword] = useState("");
  const [confirmMobilePassword, setConfirmMobilePassword] = useState("");
  const [isNewMobileUser, setIsNewMobileUser] = useState<boolean | null>(null);
  const [mobileStep, setMobileStep] = useState<"mobile" | "otp" | "password" | "login">("mobile");
  const [resendTimer, setResendTimer] = useState(0);
  const [isResettingPin, setIsResettingPin] = useState(false);
  
  const [isLoading, setIsLoading] = useState(false);
  const [isEnteringApp, setIsEnteringApp] = useState(false);
  const { login: authLogin, isAuthenticated } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      setIsEnteringApp(true);
      navigate("/dashboard", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  // Resend timer countdown
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  // Restore PIN reset flow after page refresh
  useEffect(() => {
    const cleaned = mobile.replace(/\D/g, "");
    if (cleaned.length === 10 && otpService.isPinReset(cleaned)) {
      setIsResettingPin(true);
      setIsNewMobileUser(false);
    }
  }, [mobile]);

  // Clear logout flag on mount if present
  useEffect(() => {
    if (localStorage.getItem("logout_flag") === "true") {
      localStorage.removeItem("logout_flag");
    }
  }, []);

  // Mobile OTP Functions (existing code)
  const validateMobile = (mobileNumber: string): boolean => {
    const mobileRegex = /^[6-9]\d{9}$/;
    return mobileRegex.test(mobileNumber.replace(/\D/g, ""));
  };

  const formatMobile = (value: string): string => {
    const digits = value.replace(/\D/g, "");
    return digits.slice(0, 10);
  };

  const handleMobileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Clear logout flag when user explicitly tries to login
    localStorage.removeItem("logout_flag");
    
    const cleanedMobile = mobile.replace(/\D/g, "");
    
    if (!cleanedMobile) {
      toast({
        title: t("login.mobile.required"),
        description: t("login.mobile.required"),
        variant: "destructive",
      });
      return;
    }

    if (!validateMobile(cleanedMobile)) {
      toast({
        title: t("login.mobile.invalid"),
        description: t("login.mobile.invalid.desc"),
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    
    try {
      // STEP 1: Check if user exists FIRST (BEFORE sending OTP)
      const checkResponse = await fetch('/api/check-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile: cleanedMobile }),
      });
      
      const checkData = await checkResponse.json();
      
      // ✅ EXISTING USER → PIN LOGIN ONLY (NO OTP)
      if (checkData.exists === true) {
        // Reset ALL registration state
        setIsNewMobileUser(false);
        setOtp("");
        setMobileName("");
        setConfirmMobilePassword("");
        setMobilePassword("");
        sessionStorage.removeItem(`otp_${cleanedMobile}`);
        
        setMobileStep("login");
        setIsLoading(false);
        
        toast({
          title: "Welcome back",
          description: "Enter your PIN to login",
        });
        return;
      }
      
      // 🆕 NEW USER → SEND OTP (ONLY if user doesn't exist)
      setIsNewMobileUser(true);
      otpService.clearPinReset(cleanedMobile);
      otpService.clearSession(cleanedMobile);
      
      const otpResult = await otpService.sendOTP(cleanedMobile);
      
      if (!otpResult.success) {
        throw new Error(otpResult.message || "Failed to send OTP");
      }
      
      setMobileStep("otp");
      setResendTimer(60);
      
      if (otpResult.otp) {
        sessionStorage.setItem(`otp_${cleanedMobile}`, otpResult.otp);
        toast({
          title: t("login.otpSent"),
          description: `OTP: ${otpResult.otp} (SMS service not configured)`,
          duration: 15000,
        });
      } else {
        toast({
          title: "OTP Sent",
          description: "Enter OTP to register",
        });
      }
    } catch (error: any) {
      console.error('Error in handleMobileSubmit:', error);
      toast({
        title: "Error",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Clear logout flag when user explicitly tries to login
    localStorage.removeItem("logout_flag");
    
    if (!otp || otp.length !== 6) {
      toast({
        title: t("login.otp.required"),
        description: t("login.otp.invalid"),
        variant: "destructive",
      });
      return;
    }

    const cleanedMobile = mobile.replace(/\D/g, "");
    const pinResetFlow = isResettingPin || otpService.isPinReset(cleanedMobile);

    // PIN reset verifies OTP once in /api/reset-pin (2Factor OTPs are single-use)
    if (pinResetFlow) {
      setIsResettingPin(true);
      setMobileStep("password");
      toast({
        title: t("login.otpVerified"),
        description: "Enter your new PIN below",
      });
      return;
    }

    setIsLoading(true);
    const result = await otpService.verifyOTP(cleanedMobile, otp);
    setIsLoading(false);

    if (result.success) {
      if (isNewMobileUser === true) {
        // New user → set PIN (registration)
        setMobileStep("password");
        toast({
          title: t("login.otpVerified"),
          description: t("login.password.setting"),
        });
      } else {
        // Existing user without PIN → also set PIN
        setMobileStep("password");
        toast({
          title: "Set Your PIN",
          description: "Please set a PIN for future logins",
        });
      }
    } else {
      toast({
        title: t("login.otpFailed"),
        description: result.message || t("login.otpFailedDesc"),
        variant: "destructive",
      });
    }
  };

  const handleSetMobilePassword = async (e: React.FormEvent) => {
    // Clear logout flag when user explicitly tries to login
    localStorage.removeItem("logout_flag");
    e.preventDefault();

    const cleanedMobile = mobile.replace(/\D/g, "");
    const pinResetFlow = isResettingPin || otpService.isPinReset(cleanedMobile);
    
    // 🚫 SAFETY NET: Block registration for existing users (unless resetting PIN)
    if (isNewMobileUser === false && !pinResetFlow) {
      toast({
        title: "Login required",
        description: "This number is already registered. Please login with PIN.",
        variant: "destructive",
      });
      setMobileStep("login");
      return;
    }
    
    if (!mobilePassword || mobilePassword.length < 4) {
      toast({
        title: t("login.password.required"),
        description: t("login.password.minLength"),
        variant: "destructive",
      });
      return;
    }

    if (mobilePassword !== confirmMobilePassword) {
      toast({
        title: t("login.password.mismatch"),
        description: t("login.password.mismatch"),
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    
    // Get OTP from state (should be verified already)
    if (!otp) {
      toast({
        title: "OTP Required",
        description: "Please verify OTP first",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    // Call appropriate API based on context
    // New user → /api/verify-otp-and-register
    // Existing user resetting PIN → /api/reset-pin
    try {
      const apiEndpoint = pinResetFlow 
        ? '/api/reset-pin' 
        : '/api/verify-otp-and-register';
      
      const sessionId = otpService.getSessionId(cleanedMobile);
      const requestBody = pinResetFlow
        ? {
            mobile: cleanedMobile,
            otp: otp,
            pin: mobilePassword,
            sessionId,
          }
        : {
            mobile: cleanedMobile,
            otp: otp,
            name: mobileName.trim() || undefined,
            pin: mobilePassword,
            sessionId,
          };
      
      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      const data = await parseApiResponse(response);

      if (!response.ok || !data.success) {
        throw new Error(String(data.error || (pinResetFlow ? 'PIN reset failed' : 'Registration failed')));
      }

      const wasReset = pinResetFlow;
      setIsResettingPin(false);
      otpService.clearAll(cleanedMobile);

      // Create user object for local storage (without passwordHash for security)
      const newUser = {
        mobile: cleanedMobile,
        name: mobileName.trim() || undefined,
        registeredAt: new Date().toISOString(),
        language: language || "en",
        subscriptionStatus: "inactive" as const,
        authProvider: "mobile" as const,
      };

      // Save to localStorage for immediate access
      await saveUserAsync(newUser);
      
      // Login the user immediately
      setIsEnteringApp(true);
      await authLogin(cleanedMobile, mobileName.trim() || undefined, language);
      
      setIsLoading(false);
      toast({
        title: wasReset ? t("login.pinResetSuccess") : t("login.success"),
        description: wasReset
          ? t("login.pinResetSuccessDesc")
          : `Registration successful! Next time, just enter mobile number and PIN to login.`,
      });
      navigate("/dashboard", { replace: true });
    } catch (error: any) {
      setIsLoading(false);
      toast({
        title: pinResetFlow ? "PIN Reset Failed" : "Registration Failed",
        description: error.message || (pinResetFlow ? "Failed to reset PIN. Please try again." : "Failed to register. Please try again."),
        variant: "destructive",
      });
    }
  };

  const handleMobileLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Clear logout flag when user explicitly tries to login
    localStorage.removeItem("logout_flag");
    
    if (!mobilePassword) {
      toast({
        title: t("login.password.required"),
        description: t("login.password.required"),
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    const cleanedMobile = mobile.replace(/\D/g, "");
    
    // Login with PIN via API
    try {
      const response = await fetch('/api/login-with-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mobile: cleanedMobile,
          pin: mobilePassword,
          language: language, // Send selected language to backend
        }),
      });

      const data = await parseApiResponse(response);
      setIsLoading(false);

      if (!response.ok || !data.success) {
        toast({
          title: t("login.password.incorrect"),
          description: String(data.error || "Incorrect PIN or user not found"),
          variant: "destructive",
        });
        return;
      }

      // Login successful - save user data locally
      const userData = data.user;
      // Use the language selected on login page, or from backend, or default to 'en'
      const selectedLanguage = language || userData.language || 'en';
      
      const localUser: User = {
        mobile: userData.mobile,
        name: userData.name,
        registeredAt: new Date().toISOString(), // Will be updated from Supabase
        language: selectedLanguage, // Use language from login page selection
        subscriptionStatus: userData.subscriptionStatus || 'inactive',
        subscriptionPlan: userData.subscriptionPlan,
        subscriptionExpiry: userData.subscriptionExpiry,
        subscriptionStartDate: userData.subscriptionStartDate,
        businessName: userData.businessName,
        // CRITICAL: Don't include passwordHash at all (not even empty string)
        // This ensures saveUser preserves the existing password_hash from database
        authProvider: 'mobile',
      };

      await saveUserAsync(localUser);
      
      // Login the user with the selected language (pass server subscription — do not keep stale "expired" from phone)
      setIsEnteringApp(true);
      await authLogin(userData.mobile, userData.name, selectedLanguage, undefined, {
        subscriptionStatus: localUser.subscriptionStatus,
        subscriptionPlan: localUser.subscriptionPlan,
        subscriptionExpiry: localUser.subscriptionExpiry,
        subscriptionStartDate: localUser.subscriptionStartDate,
      });
      
      // Trigger language update event immediately
      window.dispatchEvent(new Event('user-logged-in'));
      
      toast({
        title: t("login.loginSuccess"),
        description: t("login.loginSuccessDesc"),
      });
      navigate("/dashboard", { replace: true });
    } catch (error: any) {
      setIsLoading(false);
      toast({
        title: "Login Failed",
        description: error.message || "Failed to login. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleResendOTP = async () => {
    if (resendTimer > 0) return;
    setIsLoading(true);
    const cleanedMobile = mobile.replace(/\D/g, "");
    otpService.clearSession(cleanedMobile);
    const result = await otpService.resendOTP(cleanedMobile);
    setIsLoading(false);

    if (result.success) {
      setResendTimer(60);
      if (result.otp) {
        sessionStorage.setItem(`otp_${cleanedMobile}`, result.otp);
      }
      toast({
        title: t("login.otpSent"),
        description: result.otp
          ? `OTP: ${result.otp} (SMS service not configured)`
          : t("login.otpSentDesc"),
      });
    } else {
      toast({
        title: t("login.otpFailed"),
        description: result.message || t("login.otpFailedDesc"),
        variant: "destructive",
      });
    }
  };

  if (isAuthenticated || isEnteringApp) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">{t("login.openingApp") || "Opening app..."}</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-primary/5 via-background to-accent/5 p-2 sm:p-4">
      <Card className="w-full max-w-md shadow-lg mx-2 sm:mx-auto">
        <CardHeader className="space-y-1 text-center px-4 sm:px-6 pt-4 sm:pt-6">
          <div className="mx-auto mb-3 sm:mb-4 flex h-12 w-12 sm:h-16 sm:w-16 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Milk className="h-6 w-6 sm:h-8 sm:w-8" />
          </div>
          <CardTitle className="text-xl sm:text-2xl font-heading font-bold break-words px-2">{t("login.title")}</CardTitle>
          <CardDescription className="text-sm sm:text-base break-words px-2">
            {t("login.subtitle")}
          </CardDescription>
        </CardHeader>
        <CardContent className="px-4 sm:px-6 pb-4 sm:pb-6">
          <div className="space-y-3 sm:space-y-4">
              {mobileStep === "mobile" && (
                <form onSubmit={handleMobileSubmit} className="space-y-3 sm:space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="languageMobile" className="flex items-center gap-2 text-sm sm:text-base">
                      <Languages className="h-4 w-4 flex-shrink-0" />
                      <span className="break-words">{t("login.language")}</span>
                    </Label>
                    <Select 
                      value={language} 
                      onValueChange={(value) => setLanguage(value as Language)}
                    >
                      <SelectTrigger className="h-10 sm:h-11 text-sm sm:text-base" disabled={isLoading}>
                        <SelectValue>
                          {language === "en" ? t("common.english") : t("common.gujarati")}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="en">{t("common.english")}</SelectItem>
                        <SelectItem value="gu">{t("common.gujarati")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="mobile" className="flex items-center gap-2 text-sm sm:text-base">
                      <Phone className="h-4 w-4 flex-shrink-0" />
                      <span className="break-words">{t("login.mobile")} <span className="text-destructive">{t("common.required")}</span></span>
                    </Label>
                    <Input
                      id="mobile"
                      type="tel"
                      autoComplete="tel"
                      placeholder={t("login.mobile.placeholder")}
                      value={mobile}
                      onChange={(e) => setMobile(formatMobile(e.target.value))}
                      maxLength={10}
                      required
                      className="h-10 sm:h-11 text-sm sm:text-base"
                      disabled={isLoading}
                    />
                  </div>

                  {isNewMobileUser === true && (
                    <div className="space-y-2">
                      <Label htmlFor="mobileName" className="flex items-center gap-2 text-sm sm:text-base">
                        <UserIcon className="h-4 w-4 flex-shrink-0" />
                        <span className="break-words">{t("login.name")}</span>
                      </Label>
                      <Input
                        id="mobileName"
                        type="text"
                        autoComplete="name"
                        placeholder={t("login.name.placeholder")}
                        value={mobileName}
                        onChange={(e) => setMobileName(e.target.value)}
                        className="h-10 sm:h-11 text-sm sm:text-base"
                        disabled={isLoading}
                      />
                    </div>
                  )}

                  <Button
                    type="submit"
                    className="w-full h-10 sm:h-11 text-sm sm:text-base font-medium"
                    disabled={isLoading || !mobile.replace(/\D/g, "")}
                  >
                    <span className="truncate">
                      {isLoading ? t("login.sendingOtp") : "Continue"}
                    </span>
                  </Button>
                </form>
              )}

              {/* PWA Install Button - Always visible below the form */}
              {mobileStep === "mobile" && <PWAInstallButton />}

              {mobileStep === "otp" && (
                <form onSubmit={handleVerifyOTP} className="space-y-3 sm:space-y-4">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2 text-sm sm:text-base">
                      <Phone className="h-4 w-4 flex-shrink-0" />
                      <span className="break-words">{t("login.mobile")}</span>
                    </Label>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <Input value={mobile} disabled className="h-10 sm:h-11 text-sm sm:text-base flex-1" />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setMobileStep("mobile");
                          setOtp("");
                          setIsNewMobileUser(null);
                          setIsResettingPin(false);
                          otpService.clearPinReset(mobile.replace(/\D/g, ""));
                        }}
                        className="h-10 sm:h-11 text-xs sm:text-sm px-3 sm:px-4 whitespace-nowrap"
                      >
                        <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1 flex-shrink-0" />
                        <span className="truncate">{t("login.changeNumber")}</span>
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="otp" className="flex items-center gap-2 text-sm sm:text-base justify-center sm:justify-start">
                      <Phone className="h-4 w-4 flex-shrink-0" />
                      <span className="break-words">{t("login.otp")} <span className="text-destructive">{t("common.required")}</span></span>
                    </Label>
                    <div className="flex justify-center px-2">
                      <InputOTP
                        maxLength={6}
                        value={otp}
                        onChange={(value) => setOtp(value)}
                        disabled={isLoading}
                        className="justify-center"
                      >
                        <InputOTPGroup className="gap-1 sm:gap-2">
                          <InputOTPSlot index={0} className="w-10 h-10 sm:w-12 sm:h-12 text-base sm:text-lg" />
                          <InputOTPSlot index={1} className="w-10 h-10 sm:w-12 sm:h-12 text-base sm:text-lg" />
                          <InputOTPSlot index={2} className="w-10 h-10 sm:w-12 sm:h-12 text-base sm:text-lg" />
                          <InputOTPSlot index={3} className="w-10 h-10 sm:w-12 sm:h-12 text-base sm:text-lg" />
                          <InputOTPSlot index={4} className="w-10 h-10 sm:w-12 sm:h-12 text-base sm:text-lg" />
                          <InputOTPSlot index={5} className="w-10 h-10 sm:w-12 sm:h-12 text-base sm:text-lg" />
                        </InputOTPGroup>
                      </InputOTP>
                    </div>
                    <p className="text-xs text-muted-foreground text-center break-words px-2">
                      {t("login.otpSentDesc")}
                    </p>
                    {(() => {
                      const cleanedMobile = mobile.replace(/\D/g, "");
                      const storedOtp = sessionStorage.getItem(`otp_${cleanedMobile}`);
                      if (storedOtp) {
                        return (
                          <div className="mt-3 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-md mx-2 sm:mx-0">
                            <p className="text-xs sm:text-sm font-semibold text-yellow-800 dark:text-yellow-200 text-center mb-1 break-words">
                              ⚠️ SMS Service Not Configured
                            </p>
                            <p className="text-xs text-yellow-700 dark:text-yellow-300 text-center break-words">
                              Your OTP: <span className="font-mono font-bold text-base sm:text-lg text-yellow-900 dark:text-yellow-100">{storedOtp}</span>
                            </p>
                          </div>
                        );
                      }
                      return null;
                    })()}
                  </div>

                  <Button
                    type="submit"
                    className="w-full h-10 sm:h-11 text-sm sm:text-base font-medium"
                    disabled={isLoading || otp.length !== 6}
                  >
                    <span className="truncate">{isLoading ? t("login.verifying") : t("login.verifyOtp")}</span>
                  </Button>

                  <div className="text-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleResendOTP}
                      disabled={isLoading || resendTimer > 0}
                      className="text-xs sm:text-sm h-auto py-1"
                    >
                      <span className="truncate">
                        {resendTimer > 0
                          ? `${t("login.resendOtp")} (${resendTimer}s)`
                          : t("login.resendOtp")}
                      </span>
                    </Button>
                  </div>
                </form>
              )}

              {mobileStep === "password" && (
                <form onSubmit={handleSetMobilePassword} className="space-y-3 sm:space-y-4">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2 text-sm sm:text-base">
                      <Phone className="h-4 w-4 flex-shrink-0" />
                      <span className="break-words">{t("login.mobile")}</span>
                    </Label>
                    <Input value={mobile} disabled className="h-10 sm:h-11 text-sm sm:text-base" />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="mobileName" className="flex items-center gap-2 text-sm sm:text-base">
                      <UserIcon className="h-4 w-4 flex-shrink-0" />
                      <span className="break-words">{t("login.name")}</span>
                    </Label>
                    <Input
                      id="mobileName"
                      type="text"
                      autoComplete="name"
                      placeholder={t("login.name.placeholder")}
                      value={mobileName}
                      onChange={(e) => setMobileName(e.target.value)}
                      className="h-10 sm:h-11 text-sm sm:text-base"
                      disabled={isLoading}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="mobilePassword" className="flex items-center gap-2 text-sm sm:text-base">
                      <Lock className="h-4 w-4 flex-shrink-0" />
                      <span className="break-words">{t("login.password")} <span className="text-destructive">{t("common.required")}</span></span>
                    </Label>
                    <Input
                      id="mobilePassword"
                      type="password"
                      autoComplete="new-password"
                      placeholder={t("login.password.placeholder")}
                      value={mobilePassword}
                      onChange={(e) => setMobilePassword(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      maxLength={6}
                      required
                      className="h-10 sm:h-11 text-sm sm:text-base"
                      disabled={isLoading}
                    />
                    <p className="text-xs text-muted-foreground break-words">
                      {t("login.password.minLength")}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="confirmMobilePassword" className="flex items-center gap-2 text-sm sm:text-base">
                      <Lock className="h-4 w-4 flex-shrink-0" />
                      <span className="break-words">{t("login.password.confirm")} <span className="text-destructive">{t("common.required")}</span></span>
                    </Label>
                    <Input
                      id="confirmMobilePassword"
                      type="password"
                      autoComplete="new-password"
                      placeholder={t("login.password.confirm.placeholder")}
                      value={confirmMobilePassword}
                      onChange={(e) => setConfirmMobilePassword(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      maxLength={6}
                      required
                      className="h-10 sm:h-11 text-sm sm:text-base"
                      disabled={isLoading}
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full h-10 sm:h-11 text-sm sm:text-base font-medium"
                    disabled={isLoading || mobilePassword.length < 4 || mobilePassword !== confirmMobilePassword}
                  >
                    <span className="truncate">{isLoading ? t("login.password.setting") : t("login.setPassword")}</span>
                  </Button>
                </form>
              )}

              {mobileStep === "login" && (
                <form onSubmit={handleMobileLogin} className="space-y-3 sm:space-y-4">
                  <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-md">
                    <p className="text-sm text-blue-800 dark:text-blue-200 text-center break-words">
                      {t("login.welcomeBack")}
                    </p>
                    <p className="text-xs text-blue-700 dark:text-blue-300 text-center break-words mt-1">
                      {t("login.enterPin")}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label className="flex items-center gap-2 text-sm sm:text-base">
                      <Phone className="h-4 w-4 flex-shrink-0" />
                      <span className="break-words">{t("login.mobile")}</span>
                    </Label>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <Input value={mobile} disabled className="h-10 sm:h-11 text-sm sm:text-base flex-1" />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setMobileStep("mobile");
                          setMobilePassword("");
                          setIsNewMobileUser(null);
                        }}
                        className="h-10 sm:h-11 text-xs sm:text-sm px-3 sm:px-4 whitespace-nowrap"
                      >
                        <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1 flex-shrink-0" />
                        <span className="truncate">{t("login.changeNumber")}</span>
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="mobilePasswordLogin" className="flex items-center gap-2 text-sm sm:text-base">
                      <Lock className="h-4 w-4 flex-shrink-0" />
                      <span className="break-words">{t("login.password")} <span className="text-destructive">{t("common.required")}</span></span>
                    </Label>
                    <Input
                      id="mobilePasswordLogin"
                      type="password"
                      autoComplete="current-password"
                      placeholder={t("login.password.placeholder")}
                      value={mobilePassword}
                      onChange={(e) => setMobilePassword(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      maxLength={6}
                      required
                      className="h-10 sm:h-11 text-sm sm:text-base"
                      disabled={isLoading}
                    />
                    <p className="text-xs text-muted-foreground break-words">
                      {t("login.password.minLength")}
                    </p>
                  </div>

                  <Button
                    type="submit"
                    className="w-full h-10 sm:h-11 text-sm sm:text-base font-medium"
                    disabled={isLoading || !mobilePassword}
                  >
                    <span className="truncate">{isLoading ? t("login.verifying") : t("login.login")}</span>
                  </Button>

                  <div className="text-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        // Forgot PIN flow - existing user resetting PIN
                        setIsNewMobileUser(false);
                        setIsResettingPin(true);
                        setIsLoading(true);
                        
                        const cleanedMobile = mobile.replace(/\D/g, "");
                        otpService.clearSession(cleanedMobile);
                        otpService.markPinReset(cleanedMobile);
                        const result = await otpService.sendOTP(cleanedMobile);
                        
                        setIsLoading(false);
                        
                        if (result.success) {
                          setMobileStep("otp");
                          setResendTimer(60);
                          setMobilePassword("");
                          setConfirmMobilePassword("");
                          if (result.otp) {
                            sessionStorage.setItem(`otp_${cleanedMobile}`, result.otp);
                          }
                          toast({
                            title: "OTP Sent",
                            description: "Verify OTP to reset your PIN",
                          });
                        } else {
                          toast({
                            title: "OTP Failed",
                            description: result.message || "Failed to send OTP",
                            variant: "destructive",
                          });
                        }
                      }}
                      disabled={isLoading}
                      className="text-xs sm:text-sm h-auto py-1"
                    >
                      <span className="truncate">{t("login.forgotPassword")} {t("login.or")} {t("login.sendOtp")}</span>
                    </Button>
                  </div>
                </form>
              )}
          </div>
        </CardContent>
      </Card>
      <p className="mt-6 text-center text-xs text-muted-foreground max-w-md px-4">
        By signing in you agree to our{" "}
        <Link to="/terms" className="text-primary hover:underline">Terms</Link>
        {" "}and{" "}
        <Link to="/privacy" className="text-primary hover:underline">Privacy Policy</Link>.
      </p>
    </div>
  );
};

export default Login;
