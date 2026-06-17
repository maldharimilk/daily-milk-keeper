import { useState, useEffect, useMemo, useRef } from "react";
import { format } from "date-fns";
import DateInputField from "@/components/DateInputField";
import { parseLocalDate } from "@/lib/dateDisplay";
import { CalendarDays, Save, Droplets, Users, Search, X, Moon, Sunrise, FileText } from "lucide-react";
import Header from "@/components/Header";
import DailyEntryRow from "@/components/DailyEntryRow";
import DualMilkEntryRow from "@/components/DualMilkEntryRow";
import DailyChangesReportPanel from "@/components/DailyChangesReportPanel";
import {
  buildDualFormEntry,
  DailyEntryField,
  entryLitersForFilter,
  entrySaveScopeFromFilter,
  EntryTimeFilter,
  formEntryToDailyEntryForScope,
  isDualMilkCustomer,
  matchesEntryTimeFilter,
  syncFormEntryTotals,
} from "@/lib/dualMilkUtils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Customer, DailyEntry, DailyEntryForm } from "@/types/milk";
import {
  getCustomers,
  getEntries,
  getEntriesByDate,
  getUser,
  normalizeEntryDateStr,
  refreshCustomersFromServer,
  saveDailyEntries,
  dailyEntryValuesEqual,
  syncAllUserDataToSupabase,
} from "@/lib/storage";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { Loader2 } from "lucide-react";
import { formatNumber, formatDecimal } from "@/lib/numberUtils";
import { translateMonthName } from "@/lib/dayUtils";
import { compareCustomersByOrder } from "@/lib/customerOrderUtils";
import { buildDailyChangeReport } from "@/lib/dailyChangeReportUtils";
import { Link } from "react-router-dom";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

const Index = () => {
  const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [entries, setEntries] = useState<DailyEntryForm[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [timeFilter, setTimeFilter] = useState<EntryTimeFilter>("all");
  const [activeTab, setActiveTab] = useState<"entry" | "changes">("entry");
  const [savedDayEntries, setSavedDayEntries] = useState<DailyEntry[]>([]);
  const { toast } = useToast();
  const { t, language } = useLanguage();
  const { user } = useAuth();

  const buildFormEntries = (
    allCustomers: Customer[],
    existingEntries: Awaited<ReturnType<typeof getEntriesByDate>>
  ): DailyEntryForm[] =>
    allCustomers.map((customer) => {
      const existing = existingEntries.find((e) => e.customerId === customer.id);
      if (isDualMilkCustomer(customer)) {
        return {
          customerId: customer.id,
          customerName: customer.name,
          isModified: false,
          isOnVacation: customer.isOnVacation,
          ...buildDualFormEntry(customer, existing),
        };
      }
      const defaultMorning = customer.isOnVacation ? 0 : customer.defaultMorningLtr;
      const defaultEvening = customer.isOnVacation ? 0 : customer.defaultEveningLtr;
      return {
        customerId: customer.id,
        customerName: customer.name,
        milkMode: "standard" as const,
        morningLtr: existing?.morningLtr ?? defaultMorning,
        eveningLtr: existing?.eveningLtr ?? defaultEvening,
        isModified: false,
        isOnVacation: customer.isOnVacation,
      };
    });

  useEffect(() => {
    loadData();
  }, [selectedDate, user?.mobile]);

  useEffect(() => {
    const onCacheUpdated = () => {
      loadData({ softRefresh: true });
    };
    window.addEventListener("maldhari-cache-updated", onCacheUpdated);
    return () => window.removeEventListener("maldhari-cache-updated", onCacheUpdated);
  }, [selectedDate, user?.mobile]);

  const entriesRef = useRef(entries);
  entriesRef.current = entries;

  const loadData = async (opts?: { softRefresh?: boolean }) => {
    if (!user?.mobile && !getUser()?.mobile) {
      setCustomers([]);
      setEntries([]);
      setSavedDayEntries([]);
      setIsLoading(false);
      return;
    }

    const cached = getCustomers();
    const hasUnsavedEdits = entriesRef.current.some((e) => e.isModified);
    setIsLoading(cached.length === 0 && !opts?.softRefresh);

    // Instant UI from phone cache (no error if network is slow)
    if (cached.length > 0 && !opts?.softRefresh) {
      const sortedCached = [...cached].sort(compareCustomersByOrder);
      const dateNorm = normalizeEntryDateStr(selectedDate);
      const localDay = getEntries().filter(
        (e) => normalizeEntryDateStr(e.date) === dateNorm
      );
      setCustomers(sortedCached);
      setSavedDayEntries(localDay);
      setEntries(buildFormEntries(sortedCached, localDay));
      setIsLoading(false);
    }

    try {
      const [allCustomers, existingEntries] = await Promise.all([
        refreshCustomersFromServer(),
        getEntriesByDate(selectedDate),
      ]);

      const sortedCustomers = [...allCustomers].sort(compareCustomersByOrder);
      setSavedDayEntries(existingEntries);
      setCustomers(sortedCustomers);

      if (hasUnsavedEdits && opts?.softRefresh) {
        setEntries((prev) =>
          prev.map((formEntry) => {
            if (formEntry.isModified) return formEntry;
            const customer = sortedCustomers.find((c) => c.id === formEntry.customerId);
            if (!customer) return formEntry;
            const saved = existingEntries.find((e) => e.customerId === formEntry.customerId);
            const defaults = buildFormEntries([customer], saved ? [saved] : []);
            return defaults[0] ?? formEntry;
          })
        );
      } else if (!hasUnsavedEdits) {
        setEntries(buildFormEntries(sortedCustomers, existingEntries));
      }

      syncAllUserDataToSupabase().catch(console.error);
    } catch (error) {
      console.error("Daily entry load error:", error);
      if (cached.length === 0) {
        toast({
          title: t("entry.error"),
          description: t("entry.errorDesc"),
          variant: "destructive",
        });
      }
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
    setIsSaving(true);

    try {
      // SUPABASE FIRST: Get existing entries from Supabase
      const existingEntries = await getEntriesByDate(selectedDate);

      const saveScope = entrySaveScopeFromFilter(timeFilter);
      const dailyEntries: DailyEntry[] = [];
      const isFirstSaveForDay = existingEntries.length === 0;

      for (const entry of entries) {
        const existing = existingEntries.find((e) => e.customerId === entry.customerId);
        const customer = customerById.get(entry.customerId);

        // Other shifts / filters: keep server data, do not apply form defaults
        if (
          timeFilter !== "all" &&
          customer &&
          !matchesEntryTimeFilter(customer, timeFilter)
        ) {
          continue;
        }

        const saved = formEntryToDailyEntryForScope(
          entry,
          selectedDate,
          existing,
          saveScope,
          customer
        );
        if (!saved) continue;

        if (isFirstSaveForDay) {
          dailyEntries.push(saved);
          continue;
        }

        if (!existing) {
          dailyEntries.push(saved);
          continue;
        }

        if (!dailyEntryValuesEqual(saved, existing)) {
          dailyEntries.push(saved);
        }
      }

      if (!isFirstSaveForDay && dailyEntries.length === 0) {
        toast({
          title: t("entry.saved") || "Saved",
          description: t("entry.noChangesToSave") || "No changes to save for this date.",
        });
        setIsSaving(false);
        return;
      }

      // SUPABASE FIRST: Save to Supabase (awaits completion)
      await saveDailyEntries(selectedDate, dailyEntries);

      const confirmedDay = await getEntriesByDate(selectedDate);
      const savedIds = new Set(dailyEntries.map((e) => e.customerId));
      setSavedDayEntries(confirmedDay);
      setEntries((prev) =>
        prev.map((e) => {
          if (!savedIds.has(e.customerId)) return e;
          const saved = confirmedDay.find((row) => row.customerId === e.customerId);
          if (!saved) return { ...e, isModified: false };
          const customer = customerById.get(e.customerId);
          if (!customer) return { ...e, isModified: false };
          const refreshed = buildFormEntries([customer], [saved])[0];
          return refreshed ? { ...refreshed, isModified: false } : { ...e, isModified: false };
        })
      );

      syncAllUserDataToSupabase(true).catch(console.error);

      const dateObj = parseLocalDate(selectedDate);
      const day = formatNumber(dateObj.getDate(), language);
      const month = translateMonthName(format(dateObj, "MMM"), language, false);
      const year = formatNumber(dateObj.getFullYear(), language);
      toast({
        title: t("entry.savedServer") || t("entry.saved"),
        description:
          t("entry.savedServerDesc") ||
          `${t("entry.savedDesc")} ${day} ${month} ${year} ${t("entry.savedDesc2")}`,
      });
    } catch (error) {
      console.error("Error saving entries:", error);
      const err = error as { message?: string; code?: string };
      let description = t("entry.errorDesc");
      if (err?.code === "42501" || err?.message?.includes("permission") || err?.message?.includes("RLS")) {
        description = t("entry.errorPermission");
      } else if (err?.code === "23503" || err?.message?.includes("foreign key")) {
        description = t("entry.errorCustomerSync");
      } else if (err?.message?.includes("device only")) {
        description = t("entry.errorOffline");
      } else if (err?.message) {
        description = err.message;
      }
      toast({
        title: t("entry.error"),
        description,
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const customerById = useMemo(() => {
    const map = new Map<string, Customer>();
    customers.forEach((c) => map.set(c.id, c));
    return map;
  }, [customers]);

  const scheduleCounts = useMemo(() => {
    const counts = {
      all: customers.length,
      morning: 0,
      evening: 0,
      both: 0,
    };
    customers.forEach((c) => {
      if (matchesEntryTimeFilter(c, "morning")) counts.morning++;
      if (matchesEntryTimeFilter(c, "evening")) counts.evening++;
      if (matchesEntryTimeFilter(c, "both")) counts.both++;
    });
    return counts;
  }, [customers]);

  const filteredEntries = useMemo(() => {
    let list = entries;

    if (timeFilter !== "all") {
      list = list.filter((entry) => {
        const customer = customerById.get(entry.customerId);
        return customer ? matchesEntryTimeFilter(customer, timeFilter) : true;
      });
    }

    if (!searchQuery.trim()) {
      return list;
    }

    const query = searchQuery.toLowerCase().trim();
    return list.filter((entry) => {
      const name = entry.customerName?.toLowerCase() || "";
      return name.includes(query);
    });
  }, [entries, searchQuery, timeFilter, customerById]);

  const saveScope = entrySaveScopeFromFilter(timeFilter);
  const totalLiters = filteredEntries.reduce(
    (sum, e) => sum + entryLitersForFilter(e, timeFilter),
    0
  );

  const todayTotalLabel =
    saveScope === "morning"
      ? t("entry.todayTotalMorning")
      : saveScope === "evening"
        ? t("entry.todayTotalEvening")
        : t("entry.todayTotal");

  const formattedSelectedDate = useMemo(() => {
    const dateObj = parseLocalDate(selectedDate);
    const day = formatNumber(dateObj.getDate(), language);
    const month = translateMonthName(format(dateObj, "MMM"), language, false);
    const year = formatNumber(dateObj.getFullYear(), language);
    return `${day} ${month} ${year}`;
  }, [selectedDate, language]);

  const changeReport = useMemo(
    () => buildDailyChangeReport(selectedDate, customers, savedDayEntries, entries),
    [selectedDate, customers, savedDayEntries, entries]
  );

  const totalChanges =
    changeReport.morningChanges.length + changeReport.eveningChanges.length;

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container py-4 sm:py-6 px-2 sm:px-4">
        {/* Stats Cards */}
        <div className="mb-4 sm:mb-6 grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-3">
          <Card className="border-0 bg-gradient-to-br from-primary/10 to-primary/5">
            <CardContent className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5">
              <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground flex-shrink-0">
                <CalendarDays className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm text-muted-foreground break-words">{t("entry.selectedDate")}</p>
                <p className="font-heading text-base sm:text-lg font-bold break-words">
                  {formattedSelectedDate}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 bg-gradient-to-br from-accent to-accent/50">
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

          <Card className="border-0 bg-gradient-to-br from-success/10 to-success/5">
            <CardContent className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5">
              <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-success text-success-foreground flex-shrink-0">
                <Droplets className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm text-muted-foreground break-words">{todayTotalLabel}</p>
                <p className="font-heading text-base sm:text-lg font-bold break-words">{formatDecimal(totalLiters, language)} {t("entry.liters")}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Date Picker & Save Button */}
        <div className="mb-4 sm:mb-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <DateInputField
              value={selectedDate}
              onChange={setSelectedDate}
              className="w-full sm:max-w-xs"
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

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as "entry" | "changes")}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-2 mb-4 sm:mb-6">
            <TabsTrigger value="entry" className="gap-1.5">
              <Droplets className="h-4 w-4" />
              {t("entry.tabDaily")}
            </TabsTrigger>
            <TabsTrigger value="changes" className="gap-1.5">
              <FileText className="h-4 w-4" />
              {t("entry.tabChanges")}
              {totalChanges > 0 && (
                <span className="ml-1 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground leading-none">
                  {formatNumber(totalChanges, language)}
                </span>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="entry" className="mt-0 space-y-4 sm:space-y-6">
        {/* Morning / Evening filter */}
        {customers.length > 0 && (
          <div className="mb-4 space-y-2">
            <p className="text-xs sm:text-sm text-muted-foreground">{t("entry.filterByTime")}</p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant={timeFilter === "morning" ? "default" : "outline"}
                size="sm"
                className="gap-1.5 h-9 sm:h-10"
                onClick={() => setTimeFilter("morning")}
              >
                <Sunrise className="h-4 w-4" />
                {t("entry.filterMorning")} ({scheduleCounts.morning})
              </Button>
              <Button
                type="button"
                variant={timeFilter === "evening" ? "default" : "outline"}
                size="sm"
                className="gap-1.5 h-9 sm:h-10"
                onClick={() => setTimeFilter("evening")}
              >
                <Moon className="h-4 w-4" />
                {t("entry.filterEvening")} ({scheduleCounts.evening})
              </Button>
              <Button
                type="button"
                variant={timeFilter === "all" ? "default" : "outline"}
                size="sm"
                className="gap-1.5 h-9 sm:h-10"
                onClick={() => setTimeFilter("all")}
              >
                <Users className="h-4 w-4" />
                {t("entry.filterAll")} ({scheduleCounts.all})
              </Button>
              <Button
                type="button"
                variant={timeFilter === "both" ? "default" : "outline"}
                size="sm"
                className="gap-1.5 h-9 sm:h-10"
                onClick={() => setTimeFilter("both")}
              >
                {t("entry.filterBoth")} ({scheduleCounts.both})
              </Button>
            </div>
            {timeFilter !== "all" && (
              <p className="text-xs text-muted-foreground">
                {filteredEntries.length} {t("entry.foundCount")} ·{" "}
                {saveScope === "morning"
                  ? t("entry.saveMorningHint")
                  : saveScope === "evening"
                    ? t("entry.saveEveningHint")
                    : t("entry.saveAllHint")}
              </p>
            )}
          </div>
        )}

        {/* Search Bar */}
        {customers.length > 0 && (
          <div className="mb-4 sm:mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground flex-shrink-0 z-10" />
              <Input
                type="text"
                placeholder={t("entry.searchPlaceholder")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-10 sm:h-11 pl-9 sm:pl-10 pr-9 sm:pr-10 text-sm sm:text-base"
              />
              {searchQuery && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-1 top-1/2 h-7 w-7 sm:h-8 sm:w-8 -translate-y-1/2 flex-shrink-0"
                  onClick={() => setSearchQuery("")}
                >
                  <X className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </Button>
              )}
            </div>
            {searchQuery && (
              <p className="mt-2 text-xs sm:text-sm text-muted-foreground break-words">
                {filteredEntries.length} {filteredEntries.length === 1 ? t("entry.found") : t("entry.foundCount")}
              </p>
            )}
          </div>
        )}

        {/* Entries List */}
        {isLoading && customers.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
              <p className="text-muted-foreground">{t("entry.loadingCustomers")}</p>
            </CardContent>
          </Card>
        ) : customers.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                <Users className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="mb-2 font-heading text-lg font-semibold">
                {t("entry.noCustomers")}
              </h3>
              <p className="mb-4 text-center text-muted-foreground">
                {t("entry.noCustomersDesc")}
              </p>
              <Button asChild>
                <Link to="/customers">{t("entry.addCustomer")}</Link>
              </Button>
            </CardContent>
          </Card>
        ) : filteredEntries.length === 0 && (searchQuery || timeFilter !== "all") ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                <Search className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="mb-2 font-heading text-lg font-semibold">
                {t("entry.noResults")}
              </h3>
              <p className="mb-4 text-center text-muted-foreground">
                {t("entry.noResultsDesc")}
              </p>
              <div className="flex flex-wrap gap-2 justify-center">
                {searchQuery && (
                  <Button variant="outline" onClick={() => setSearchQuery("")}>
                    {t("customers.clearSearch") || "Clear Search"}
                  </Button>
                )}
                {timeFilter !== "all" && (
                  <Button variant="outline" onClick={() => setTimeFilter("all")}>
                    {t("entry.filterShowAll")}
                  </Button>
                )}
              </div>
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
              {filteredEntries.map((entry) =>
                entry.milkMode === "cow_buffalo" ? (
                  <DualMilkEntryRow
                    key={entry.customerId}
                    entry={entry}
                    onUpdate={handleUpdate}
                    showMorning={saveScope !== "evening"}
                    showEvening={saveScope !== "morning"}
                  />
                ) : (
                  <DailyEntryRow
                    key={entry.customerId}
                    entry={entry}
                    onUpdate={handleUpdate}
                    showMorning={saveScope !== "evening"}
                    showEvening={saveScope !== "morning"}
                  />
                )
              )}
            </CardContent>
          </Card>
        )}
          </TabsContent>

          <TabsContent value="changes" className="mt-0">
            {customers.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="flex flex-col items-center justify-center py-16">
                  <FileText className="h-10 w-10 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground text-center">{t("entry.noCustomersDesc")}</p>
                </CardContent>
              </Card>
            ) : (
              <DailyChangesReportPanel
                report={changeReport}
                formattedDate={formattedSelectedDate}
              />
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Index;
