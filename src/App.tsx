import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import { lazy, Suspense } from "react";
import { Loader2 } from "lucide-react";
import ErrorBoundary from "@/components/ErrorBoundary";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";

// Lazy load pages for better performance (code splitting)
const Home = lazy(() => import("./pages/Home"));
const PrivacyPolicy = lazy(() => import("./pages/legal/PrivacyPolicy"));
const TermsOfService = lazy(() => import("./pages/legal/TermsOfService"));
const CookiePolicy = lazy(() => import("./pages/legal/CookiePolicy"));
const DeleteAccount = lazy(() => import("./pages/legal/DeleteAccount"));
const Contact = lazy(() => import("./pages/Contact"));
const Index = lazy(() => import("./pages/Index"));
const Customers = lazy(() => import("./pages/Customers"));
const CustomerDetail = lazy(() => import("./pages/CustomerDetail"));
const Billing = lazy(() => import("./pages/Billing"));
const Subscription = lazy(() => import("./pages/Subscription"));
const Admin = lazy(() => import("./pages/Admin"));
const IncomeExpense = lazy(() => import("./pages/IncomeExpense"));
const PublicBill = lazy(() => import("./pages/PublicBill"));
const DeliveryAccess = lazy(() => import("./pages/DeliveryAccess"));

// Loading component for lazy loaded routes
const PageLoader = () => (
  <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-background">
    <Loader2 className="h-10 w-10 animate-spin text-primary" />
    <p className="text-sm text-muted-foreground">Loading...</p>
  </div>
);

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <LanguageProvider>
        <AuthProvider>
          <ErrorBoundary>
          <BrowserRouter>
            <Routes>
              <Route
                path="/"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <Home />
                  </Suspense>
                }
              />
              <Route path="/login" element={<Login />} />
              <Route
                path="/privacy"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <PrivacyPolicy />
                  </Suspense>
                }
              />
              <Route
                path="/terms"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <TermsOfService />
                  </Suspense>
                }
              />
              <Route
                path="/cookies"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <CookiePolicy />
                  </Suspense>
                }
              />
              <Route
                path="/delete-account"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <DeleteAccount />
                  </Suspense>
                }
              />
              <Route
                path="/contact"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <Contact />
                  </Suspense>
                }
              />
              <Route
                path="/subscription"
                element={
                  <ProtectedRoute requireSubscription={false}>
                    <Suspense fallback={<PageLoader />}>
                      <Subscription />
                    </Suspense>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Suspense fallback={<PageLoader />}>
                      <Index />
                    </Suspense>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customers"
                element={
                  <ProtectedRoute>
                    <Suspense fallback={<PageLoader />}>
                      <Customers />
                    </Suspense>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customer/:id"
                element={
                  <ProtectedRoute>
                    <Suspense fallback={<PageLoader />}>
                      <CustomerDetail />
                    </Suspense>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/billing"
                element={
                  <ProtectedRoute>
                    <Suspense fallback={<PageLoader />}>
                      <Billing />
                    </Suspense>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/income-expense"
                element={
                  <ProtectedRoute>
                    <Suspense fallback={<PageLoader />}>
                      <IncomeExpense />
                    </Suspense>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requireSubscription={false}>
                    <Suspense fallback={<PageLoader />}>
                      <Admin />
                    </Suspense>
                  </ProtectedRoute>
                }
              />
              {/* Public bill viewing route - no authentication required */}
              <Route
                path="/view/bill/:token"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <PublicBill />
                  </Suspense>
                }
              />
              {/* Delivery access route - no authentication required, token-based access */}
              <Route
                path="/delivery/:token"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <DeliveryAccess />
                  </Suspense>
                }
              />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
          </ErrorBoundary>
        </AuthProvider>
      </LanguageProvider>
      <Analytics />
      <SpeedInsights />
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
