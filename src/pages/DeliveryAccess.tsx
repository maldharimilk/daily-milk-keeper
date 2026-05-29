import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { format } from "date-fns";
import { Save, Droplets, Users, User, AlertCircle, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Customer, DailyEntry, DailyEntryForm } from "@/types/milk";
import { createDeliverySupabaseClient } from "@/lib/deliverySupabase";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatNumber, formatDecimal } from "@/lib/numberUtils";
import { translateMonthName } from "@/lib/dayUtils";
import DailyEntryRow from "@/components/DailyEntryRow";
import DualMilkEntryRow from "@/components/DualMilkEntryRow";
import {
  buildDualFormEntry,
  DailyEntryField,
  formEntryToDailyEntry,
  isDualMilkCustomer,
  syncFormEntryTotals,
} from "@/lib/dualMilkUtils";

const DeliveryAccess = () => {
  const { token } = useParams<{ token: string }>();
  const [user, setUser] = useState<{ mobile: string; name?: string } | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [entries, setEntries] = useState<DailyEntryForm[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [validFrom, setValidFrom] = useState<string | null>(null);
  const [validTo, setValidTo] = useState<string | null>(null);
  const { toast } = useToast();
  const { t, language } = useLanguage();

  useEffect(() => {
    loadData();
  }, [token, selectedDate]);

  const loadData = async () => {
    if (!token) {
      setError("Invalid access token");
      setIsLoading(false);
      return;
    }

    const deliveryDb = createDeliverySupabaseClient(token);

    try {
      setIsLoading(true);
      setError(null);

      let ownerMobile = "";
      let ownerName: string | undefined;
      let fromDate = "";
      let toDate = "";

      const { data: sessionRows, error: sessionError } = await deliveryDb.rpc(
        "get_delivery_session_by_token",
        { p_token: token }
      );
      const session = Array.isArray(sessionRows) ? sessionRows[0] : sessionRows;

      if (session?.owner_mobile) {
        ownerMobile = session.owner_mobile;
        ownerName = session.owner_name || undefined;
        fromDate = session.valid_from;
        toDate = session.valid_to;
      } else {
        console.error("Delivery session RPC:", sessionError);
        const { data: accessData, error: accessError } = await deliveryDb
          .from("delivery_access")
          .select("user_id, valid_from, valid_to")
          .eq("access_token", token)
          .maybeSingle();

        if (accessError || !accessData) {
          setError(
            sessionError?.code === "42883" || accessError?.code === "42883"
              ? "Run FIX_DELIVERY_ACCESS_RLS.sql in Supabase, then generate a new link."
              : "Invalid or expired delivery access token"
          );
          setIsLoading(false);
          return;
        }

        fromDate = accessData.valid_from;
        toDate = accessData.valid_to;

        const { data: userData, error: userError } = await deliveryDb
          .from("users")
          .select("mobile, name")
          .eq("id", accessData.user_id)
          .maybeSingle();

        if (userError || !userData?.mobile) {
          setError(
            "User not found for this delivery link. Log in as owner, generate a new link."
          );
          setIsLoading(false);
          return;
        }
        ownerMobile = userData.mobile;
        ownerName = userData.name || undefined;
      }

      setValidFrom(fromDate);
      setValidTo(toDate);
      setUser({ mobile: ownerMobile, name: ownerName });

      if (selectedDate < fromDate || selectedDate > toDate) {
        const defaultDate =
          today >= fromDate && today <= toDate ? today : fromDate;
        setSelectedDate(defaultDate);
        return;
      }

      let customersList: Customer[] = [];

      const { data: rpcCustomers, error: rpcError } = await deliveryDb.rpc(
        "get_delivery_customers_for_token",
        { p_token: token }
      );

      if (!rpcError && rpcCustomers?.length) {
        customersList = (rpcCustomers as any[]).map((c) => ({
          id: c.id,
          name: c.name,
          phone: c.phone,
          address: c.address,
          milkMode: c.milk_mode || "standard",
          defaultMorningLtr: c.default_morning_ltr,
          defaultEveningLtr: c.default_evening_ltr,
          pricePerLtr: c.price_per_ltr,
          cowDefaultMorningLtr: c.cow_default_morning_ltr,
          cowDefaultEveningLtr: c.cow_default_evening_ltr,
          cowPricePerLtr: c.cow_price_per_ltr,
          buffaloDefaultMorningLtr: c.buffalo_default_morning_ltr,
          buffaloDefaultEveningLtr: c.buffalo_default_evening_ltr,
          buffaloPricePerLtr: c.buffalo_price_per_ltr,
          createdAt: c.created_at,
          isOnVacation: c.is_on_vacation || false,
        }));
      } else {
        const { data: customersData, error: customersError } = await deliveryDb
          .from("customers")
          .select("*")
          .eq("user_id", ownerMobile)
          .is("deleted_at", null)
          .order("name", { ascending: true });

        if (customersError) {
          console.error("Delivery customers load:", customersError, rpcError);
          setError(
            rpcError?.code === "42883"
              ? "Run FIX_DELIVERY_CUSTOMERS_LOAD.sql in Supabase SQL Editor."
              : "Failed to load customers"
          );
          setIsLoading(false);
          return;
        }

        customersList = (customersData || []).map((c) => ({
          id: c.id,
          name: c.name,
          phone: c.phone,
          address: c.address,
          milkMode: (c as any).milk_mode || "standard",
          defaultMorningLtr: c.default_morning_ltr,
          defaultEveningLtr: c.default_evening_ltr,
          pricePerLtr: c.price_per_ltr,
          cowDefaultMorningLtr: (c as any).cow_default_morning_ltr,
          cowDefaultEveningLtr: (c as any).cow_default_evening_ltr,
          cowPricePerLtr: (c as any).cow_price_per_ltr,
          buffaloDefaultMorningLtr: (c as any).buffalo_default_morning_ltr,
          buffaloDefaultEveningLtr: (c as any).buffalo_default_evening_ltr,
          buffaloPricePerLtr: (c as any).buffalo_price_per_ltr,
          createdAt: c.created_at,
          isOnVacation: (c as any).is_on_vacation || false,
        }));
      }

      setCustomers(customersList);

      const { data: entriesData, error: entriesError } = await deliveryDb
        .from("daily_entries")
        .select("*")
        .eq("user_id", ownerMobile)
        .eq("date", selectedDate);

      if (entriesError && entriesError.code !== 'PGRST116') {
        console.error("Error fetching entries:", entriesError);
      }

      const existingEntries: DailyEntry[] = (entriesData || []).map((e) => ({
        id: e.id,
        customerId: e.customer_id,
        date: e.date,
        morningLtr: e.morning_ltr,
        eveningLtr: e.evening_ltr,
        totalLtr: e.total_ltr,
        cowMorningLtr: (e as any).cow_morning_ltr,
        cowEveningLtr: (e as any).cow_evening_ltr,
        buffaloMorningLtr: (e as any).buffalo_morning_ltr,
        buffaloEveningLtr: (e as any).buffalo_evening_ltr,
        createdAt: e.created_at,
      }));

      const formEntries: DailyEntryForm[] = customersList.map((customer) => {
        const existing = existingEntries.find((e) => e.customerId === customer.id);
        if (isDualMilkCustomer(customer)) {
          return {
            customerId: customer.id,
            customerName: customer.name,
            isModified: !!existing,
            isOnVacation: customer.isOnVacation,
            ...buildDualFormEntry(customer, existing),
          };
        }
        const defaultMorning = customer.isOnVacation ? 0 : customer.defaultMorningLtr;
        const defaultEvening = customer.isOnVacation ? 0 : customer.defaultEveningLtr;
        return {
          customerId: customer.id,
          customerName: customer.name,
          milkMode: "standard",
          morningLtr: existing?.morningLtr ?? defaultMorning,
          eveningLtr: existing?.eveningLtr ?? defaultEvening,
          isModified: !!existing,
          isOnVacation: customer.isOnVacation,
        };
      });

      setEntries(formEntries);
    } catch (err: any) {
      console.error("Error loading data:", err);
      setError(err.message || "Failed to load data");
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdate = (
    customerId: string,
    field: DailyEntryField,
    value: number
  ) => {
    setEntries((prev) =>
      prev.map((entry) => {
        if (entry.customerId !== customerId) return entry;
        return syncFormEntryTotals({
          ...entry,
          [field]: value,
          isModified: true,
        });
      })
    );
  };

  const handleSaveAll = async () => {
    if (!user || !token) return;

    setIsSaving(true);

    const deliveryDb = createDeliverySupabaseClient(token);

    try {
      if (!user?.mobile || !validFrom || !validTo) {
        throw new Error("Invalid or expired delivery access token");
      }

      if (selectedDate < validFrom || selectedDate > validTo) {
        throw new Error(
          `Selected date is outside valid range. Valid from ${format(new Date(validFrom), "dd MMM yyyy")} to ${format(new Date(validTo), "dd MMM yyyy")}`
        );
      }

      const { data: existingEntriesData } = await deliveryDb
        .from("daily_entries")
        .select("*")
        .eq("user_id", user.mobile)
        .eq("date", selectedDate);

      const existingEntries: DailyEntry[] = (existingEntriesData || []).map((e) => ({
        id: e.id,
        customerId: e.customer_id,
        date: e.date,
        morningLtr: e.morning_ltr,
        eveningLtr: e.evening_ltr,
        totalLtr: e.total_ltr,
        cowMorningLtr: (e as any).cow_morning_ltr,
        cowEveningLtr: (e as any).cow_evening_ltr,
        buffaloMorningLtr: (e as any).buffalo_morning_ltr,
        buffaloEveningLtr: (e as any).buffalo_evening_ltr,
        createdAt: e.created_at,
      }));

      const dailyEntries = entries.map((entry) => {
        const existing = existingEntries.find((e) => e.customerId === entry.customerId);
        const row = formEntryToDailyEntry(entry, selectedDate, existing);
        return {
          id: row.id,
          user_id: user.mobile,
          customer_id: row.customerId,
          date: selectedDate,
          morning_ltr: row.morningLtr,
          evening_ltr: row.eveningLtr,
          total_ltr: row.totalLtr,
          cow_morning_ltr: row.cowMorningLtr ?? null,
          cow_evening_ltr: row.cowEveningLtr ?? null,
          buffalo_morning_ltr: row.buffaloMorningLtr ?? null,
          buffalo_evening_ltr: row.buffaloEveningLtr ?? null,
          created_at: row.createdAt,
        };
      });

      // Upsert entries one by one (Supabase doesn't support batch upsert easily)
      for (const entry of dailyEntries) {
        const { error } = await deliveryDb
          .from('daily_entries')
          .upsert(entry, { onConflict: 'id' });

        if (error) {
          console.error("Error saving entry:", error);
          throw error;
        }
      }

      toast({
        title: t("delivery.saved") || "Entries Saved",
        description: t("delivery.savedDesc") || "Daily entries have been saved successfully.",
      });

      // Reload to refresh data
      await loadData();
    } catch (error: any) {
      console.error("Error saving entries:", error);
      toast({
        title: t("delivery.error") || "Error",
        description: error.message || t("delivery.errorDesc") || "Failed to save entries. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const totalLiters = entries.reduce(
    (sum, e) => sum + e.morningLtr + e.eveningLtr,
    0
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">Loading...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6">
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>{t("delivery.error") || "Error"}</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Simplified Header for Delivery Access */}
      <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur">
        <div className="container flex h-14 sm:h-16 items-center justify-between px-2 sm:px-4">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
            <span className="font-heading text-base sm:text-xl font-bold text-foreground">
              {t("delivery.title") || "Delivery Entry"}
            </span>
          </div>
          {user && (
            <div className="text-xs sm:text-sm text-muted-foreground">
              {user.name || user.mobile}
            </div>
          )}
        </div>
      </header>

      <main className="container py-4 sm:py-6 px-2 sm:px-4">
        {/* Info Alert */}
        <Alert className="mb-4 sm:mb-6">
          <Shield className="h-4 w-4" />
          <AlertTitle>{t("delivery.restricted") || "Restricted Access"}</AlertTitle>
          <AlertDescription>
            {t("delivery.restrictedDesc") || "You can only add daily milk quantities. You cannot view bills, payments, or customer details."}
          </AlertDescription>
        </Alert>

        {/* Stats Cards */}
        <div className="mb-4 sm:mb-6 grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-3">
          <Card className="border-0 bg-gradient-to-br from-primary/10 to-primary/5">
            <CardContent className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5">
              <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground flex-shrink-0">
                <Users className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm text-muted-foreground break-words">{t("entry.customers")}</p>
                <p className="font-heading text-base sm:text-lg font-bold break-words">{formatNumber(customers.length, language)}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 bg-gradient-to-br from-accent to-accent/50">
            <CardContent className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5">
              <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground flex-shrink-0">
                <Droplets className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm text-muted-foreground break-words">{t("entry.todayTotal")}</p>
                <p className="font-heading text-base sm:text-lg font-bold break-words">{formatDecimal(totalLiters, language)} {t("entry.liters")}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 bg-gradient-to-br from-success/10 to-success/5">
            <CardContent className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5">
              <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-success text-success-foreground flex-shrink-0">
                <User className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm text-muted-foreground break-words">{t("delivery.helper") || "Helper Mode"}</p>
                <p className="font-heading text-base sm:text-lg font-bold break-words">{t("delivery.active") || "Active"}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Date Picker & Save Button */}
        <div className="mb-4 sm:mb-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="h-10 sm:h-11 w-full sm:w-auto text-sm sm:text-base"
              min={validFrom || undefined}
              max={validTo || undefined}
              disabled={!validFrom || !validTo}
            />
          </div>

          <Button
            onClick={handleSaveAll}
            disabled={isSaving || customers.length === 0}
            className="gap-2 px-4 sm:px-6 shadow-soft h-10 sm:h-11 text-sm sm:text-base w-full sm:w-auto"
          >
            <Save className="h-4 w-4 flex-shrink-0" />
            <span className="truncate">{isSaving ? t("entry.saving") : t("entry.saveAll")}</span>
          </Button>
        </div>

        {/* Entries List */}
        {customers.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                <Users className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="mb-2 font-heading text-lg font-semibold">
                {t("entry.noCustomers")}
              </h3>
              <p className="mb-4 text-center text-muted-foreground">
                {t("delivery.noCustomersDesc") || "No customers assigned for delivery entry."}
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 font-heading text-lg">
                <Droplets className="h-5 w-5 text-primary" />
                {t("entry.dailyEntries")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {entries.map((entry) =>
                entry.milkMode === "cow_buffalo" ? (
                  <DualMilkEntryRow
                    key={entry.customerId}
                    entry={entry}
                    onUpdate={handleUpdate}
                  />
                ) : (
                  <DailyEntryRow
                    key={entry.customerId}
                    entry={entry}
                    onUpdate={handleUpdate}
                  />
                )
              )}
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
};

export default DeliveryAccess;
