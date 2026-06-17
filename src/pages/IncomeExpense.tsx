import { useState, useEffect, useMemo, useCallback } from "react";
import { format, startOfMonth, endOfMonth, startOfYear, endOfYear } from "date-fns";
import { Plus, TrendingUp, TrendingDown, Wallet, Calendar, DollarSign, Edit, Trash2, Filter, X, PieChart, Milk, AlertCircle, Download, Loader2 } from "lucide-react";
import { PieChart as RechartsPieChart, Pie, Cell, Tooltip } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import Header from "@/components/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Textarea } from "@/components/ui/textarea";
import { IncomeExpense, DairyPurchase, DailyEntry, Customer } from "@/types/milk";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatNumber, formatDecimal } from "@/lib/numberUtils";
import { translateMonthName } from "@/lib/dayUtils";
import { computeEntryDayAmount, normalizeEntry } from "@/lib/dualMilkUtils";
import { generateDairyBrandBillPDF } from "@/lib/dairyBillPdfGenerator";
import { generateOtherExpenseCategoryBillPDF } from "@/lib/otherExpenseBillPdfGenerator";
import { getUser, getUserAsync, getEntriesByDateRangeAsync, getCustomersForEntryLookup, getDairyPurchasesAsync, addDairyPurchase, updateDairyPurchase, deleteDairyPurchase, saveDairyBrandDefaultPrices, syncAllUserDataToSupabase } from "@/lib/storage";
import { supabaseIncomeExpenseService } from "@/lib/supabaseService";
import {
  DAIRY_BRANDS,
  DEFAULT_DAIRY_BRAND,
  LEGACY_DAIRY_BRANDS,
  type DairyBrand,
  type DairyBrandKey,
  type DairyBrandPriceMap,
  resolveDairyBrandDefaultPrice,
} from "@/lib/dairyBrands";
import DairyBrandDefaultPricesDialog from "@/components/DairyBrandDefaultPricesDialog";
import DateInputField from "@/components/DateInputField";

const expenseCategories = [
  { value: "deposits", label: "Deposits" },
  { value: "rent", label: "Rent" },
  { value: "maldhor", label: "Maldhor" },
  { value: "cow", label: "Cow" },
  { value: "vadharo", label: "Vadharo" },
  { value: "doctor", label: "Doctor" },
  { value: "petrol", label: "Petrol" },
  { value: "majuri", label: "Majuri" },
  { value: "pagar", label: "Pagar" },
  { value: "lightbill", label: "Light Bill" },
  { value: "tabelo", label: "Tabelo" },
  { value: "other", label: "Other" },
];

const ALL_DAIRY_BRAND_KEYS = [...DAIRY_BRANDS, ...LEGACY_DAIRY_BRANDS] as const;
type DairyBrandFilter = "all" | (typeof ALL_DAIRY_BRAND_KEYS)[number];

const categoryColors = [
  "#ef4444", // red
  "#f97316", // orange
  "#eab308", // yellow
  "#22c55e", // green
  "#3b82f6", // blue
  "#8b5cf6", // purple
  "#ec4899", // pink
];

const IncomeExpensePage = () => {
  // Tab and view state
  const [activeTab, setActiveTab] = useState<"income" | "dairy" | "other">("income");
  const [viewPeriod, setViewPeriod] = useState<"daily" | "monthly" | "yearly">("daily");
  const [selectedDate, setSelectedDate] = useState<string>(format(new Date(), "yyyy-MM-dd"));
  
  // Data state
  const [dailyEntries, setDailyEntries] = useState<DailyEntry[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [dairyPurchases, setDairyPurchases] = useState<DairyPurchase[]>([]);
  const [otherExpenses, setOtherExpenses] = useState<IncomeExpense[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dairyDialogOpen, setDairyDialogOpen] = useState(false);
  const [editEntry, setEditEntry] = useState<IncomeExpense | null>(null);
  const [editDairyPurchase, setEditDairyPurchase] = useState<DairyPurchase | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteDairyId, setDeleteDairyId] = useState<string | null>(null);
  const [dairyBrandFilter, setDairyBrandFilter] = useState<DairyBrandFilter>("all");
  const [downloadingDairyBrand, setDownloadingDairyBrand] = useState<string | null>(null);
  const [otherCategoryFilter, setOtherCategoryFilter] = useState<"all" | string>("all");
  const [downloadingOtherCategory, setDownloadingOtherCategory] = useState<string | null>(null);
  
  // Form state for other expenses
  const [category, setCategory] = useState<string>("");
  const [amount, setAmount] = useState<string>("");
  const [date, setDate] = useState<string>(format(new Date(), "yyyy-MM-dd"));
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "online" | "card">("cash");
  const [note, setNote] = useState<string>("");
  
  // Form state for dairy purchases
  const [dairyBrand, setDairyBrand] = useState<DairyBrand>(DEFAULT_DAIRY_BRAND);
  const [dairyMorningLtr, setDairyMorningLtr] = useState<string>("");
  const [dairyEveningLtr, setDairyEveningLtr] = useState<string>("");
  const [dairyPricePerLiter, setDairyPricePerLiter] = useState<string>("");
  const [dairyDate, setDairyDate] = useState<string>(format(new Date(), "yyyy-MM-dd"));
  const [dairyNote, setDairyNote] = useState<string>("");
  const [userDairyBrandPrices, setUserDairyBrandPrices] = useState<DairyBrandPriceMap>({});

  const lastDairyPriceByBrand = useMemo((): DairyBrandPriceMap => {
    const map: DairyBrandPriceMap = {};
    const sorted = [...dairyPurchases].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    for (const p of sorted) {
      if (map[p.brand] == null && p.pricePerLiter > 0) {
        map[p.brand] = p.pricePerLiter;
      }
    }
    return map;
  }, [dairyPurchases]);

  const priceForBrand = useCallback(
    (brand: DairyBrandKey) =>
      resolveDairyBrandDefaultPrice(brand, {
        userPrices: userDairyBrandPrices,
        lastPurchaseByBrand: lastDairyPriceByBrand,
      }),
    [userDairyBrandPrices, lastDairyPriceByBrand]
  );

  const { toast } = useToast();
  const { t, language } = useLanguage();

  useEffect(() => {
    loadAllData();
  }, [selectedDate, viewPeriod]);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const currentUser = (await getUserAsync()) || getUser();
      if (!currentUser) {
        console.warn("No user logged in - cannot load data");
        setLoading(false);
        return;
      }
      
      // Load entries for the selected period only (includes April even when total rows > 1000)
      const dateObj = new Date(selectedDate + "T12:00:00");
      let periodStartStr: string;
      let periodEndStr: string;
      if (viewPeriod === "daily") {
        periodStartStr = selectedDate;
        periodEndStr = selectedDate;
      } else if (viewPeriod === "monthly") {
        periodStartStr = format(startOfMonth(dateObj), "yyyy-MM-dd");
        periodEndStr = format(endOfMonth(dateObj), "yyyy-MM-dd");
      } else {
        periodStartStr = format(startOfYear(dateObj), "yyyy-MM-dd");
        periodEndStr = format(endOfYear(dateObj), "yyyy-MM-dd");
      }

      // Load all data in parallel (sync in background — do not block income screen)
      syncAllUserDataToSupabase().catch(console.error);

      const [entriesData, dairyData, dailyEntriesData] = await Promise.all([
        loadOtherExpenses(),
        getDairyPurchasesAsync(),
        getEntriesByDateRangeAsync(periodStartStr, periodEndStr),
      ]);

      const customersData = await getCustomersForEntryLookup(
        dailyEntriesData.map((e) => e.customerId)
      );
      
      // CRITICAL: Filter all data by current user to prevent cross-user data leakage
      // This is an extra safety layer in addition to RLS
      const currentUserId = currentUser.mobile;
      
      // Filter customers by user_id (if present in data structure)
      const filteredCustomers = customersData.filter((c: Customer) => {
        // If customer has user_id field, filter by it; otherwise include all (for backward compatibility)
        return !('userId' in c) || (c as any).userId === currentUserId;
      });
      
      // Filter entries by user_id
      const filteredEntries = dailyEntriesData.filter((e: DailyEntry) => {
        return !e.userId || e.userId === currentUserId;
      });
      
      // Filter dairy purchases by user_id
      const filteredDairy = dairyData.filter((p: DairyPurchase) => {
        return !p.userId || p.userId === currentUserId;
      });
      
      // Filter other expenses by user_id
      const filteredExpenses = entriesData.filter((e: IncomeExpense) => {
        return !e.userId || e.userId === currentUserId;
      });
      
      setOtherExpenses(filteredExpenses);
      setCustomers(filteredCustomers);
      setDairyPurchases(filteredDairy);
      setDailyEntries(filteredEntries);
      setUserDairyBrandPrices(currentUser.dairyBrandDefaultPrices || {});
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadOtherExpenses = async (): Promise<IncomeExpense[]> => {
    try {
      const user = getUser();
      if (!user) {
        const localEntries = JSON.parse(localStorage.getItem("income_expenses") || "[]");
        // Filter only expenses (no income type)
        return localEntries.filter((e: IncomeExpense) => e.type === "expense");
      }

      const isSupabaseConfigured = !!(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);
      
      if (isSupabaseConfigured) {
        try {
          const data = await supabaseIncomeExpenseService.getIncomeExpenses();
          if (data && data.length > 0) {
            localStorage.setItem("income_expenses", JSON.stringify(data));
            // Filter only expenses (no income type)
            return data.filter((e: IncomeExpense) => e.type === "expense");
          } else {
            const localEntries = JSON.parse(localStorage.getItem("income_expenses") || "[]");
            return localEntries.filter((e: IncomeExpense) => e.type === "expense");
          }
        } catch (error) {
          console.error("Error loading from Supabase:", error);
        }
      }

      const localEntries = JSON.parse(localStorage.getItem("income_expenses") || "[]");
      return localEntries.filter((e: IncomeExpense) => e.type === "expense");
    } catch (error) {
      console.error("Error loading entries:", error);
      const localEntries = JSON.parse(localStorage.getItem("income_expenses") || "[]");
      return localEntries.filter((e: IncomeExpense) => e.type === "expense");
    }
  };

  const saveEntryToStorage = async (entry: IncomeExpense, isEdit: boolean = false) => {
    const user = getUser();
    if (!user) {
      toast({
        title: "Error",
        description: "User not found. Please login again.",
        variant: "destructive",
      });
      return;
    }

    // Save to localStorage first (for immediate access)
    const localEntries = JSON.parse(localStorage.getItem("income_expenses") || "[]");
    const existingIndex = localEntries.findIndex((e: IncomeExpense) => e.id === entry.id);
    
    if (existingIndex >= 0) {
      localEntries[existingIndex] = entry;
    } else {
      localEntries.push(entry);
    }
    
    localStorage.setItem("income_expenses", JSON.stringify(localEntries));
    
    // Save to Supabase if configured (in background)
    const isSupabaseConfigured = !!(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);
    if (isSupabaseConfigured) {
      try {
        if (isEdit || existingIndex >= 0) {
          await supabaseIncomeExpenseService.updateIncomeExpense(entry);
        } else {
          await supabaseIncomeExpenseService.saveIncomeExpense(entry);
        }
      } catch (error) {
        console.error("Error saving to Supabase:", error);
        // Continue even if Supabase save fails - data is already in localStorage
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!amount || parseFloat(amount) <= 0) {
      toast({
        title: t("incomeExpense.amount.required"),
        description: "Please enter a valid amount",
        variant: "destructive",
      });
      return;
    }

    if (!date) {
      toast({
        title: t("incomeExpense.date.required"),
        description: "Please select a date",
        variant: "destructive",
      });
      return;
    }

    if (!category) {
      toast({
        title: t("incomeExpense.category.required"),
        description: "Please select a category",
        variant: "destructive",
      });
      return;
    }

    const entry: IncomeExpense = {
      id: editEntry?.id || crypto.randomUUID(),
      type: "expense", // Always expense (no income type in other expenses tab)
      category: category || undefined,
      amount: parseFloat(amount),
      date,
      paymentMethod,
      note: note.trim() || undefined,
      createdAt: editEntry?.createdAt || new Date().toISOString(),
    };

    const isEdit = !!editEntry;
    await saveEntryToStorage(entry, isEdit);
    await loadAllData();

    toast({
      title: editEntry ? t("incomeExpense.updated") : t("incomeExpense.added"),
      description: editEntry ? t("incomeExpense.updatedDesc") : t("incomeExpense.addedDesc"),
    });

    // Reset form
    resetForm();
    setDialogOpen(false);
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    try {
      // Delete from localStorage first
      const localEntries = JSON.parse(localStorage.getItem("income_expenses") || "[]");
      const filtered = localEntries.filter((e: IncomeExpense) => e.id !== deleteId);
      localStorage.setItem("income_expenses", JSON.stringify(filtered));

      // Delete from Supabase if configured (in background)
      const isSupabaseConfigured = !!(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);
      if (isSupabaseConfigured) {
        try {
          await supabaseIncomeExpenseService.deleteIncomeExpense(deleteId);
        } catch (error) {
          console.error("Error deleting from Supabase:", error);
          // Continue even if Supabase delete fails
        }
      }

      await loadAllData();

      toast({
        title: t("incomeExpense.deleted"),
        description: t("incomeExpense.deletedDesc"),
      });
    } catch (error) {
      console.error("Error deleting entry:", error);
      toast({
        title: "Error",
        description: "Failed to delete entry",
        variant: "destructive",
      });
    } finally {
      setDeleteId(null);
    }
  };

  const handleEdit = (entry: IncomeExpense) => {
    setEditEntry(entry);
    setCategory(entry.category || "");
    setAmount(entry.amount.toString());
    setDate(entry.date);
    setPaymentMethod(entry.paymentMethod);
    setNote(entry.note || "");
    setDialogOpen(true);
  };

  // Dairy Purchase Handlers
  const handleDairySubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const morningLtr = parseFloat(dairyMorningLtr) || 0;
    const eveningLtr = parseFloat(dairyEveningLtr) || 0;
    const totalLiters = morningLtr + eveningLtr;

    if (totalLiters <= 0) {
      toast({
        title: "Error",
        description: "Please enter at least morning or evening liters",
        variant: "destructive",
      });
      return;
    }

    if (!dairyPricePerLiter || parseFloat(dairyPricePerLiter) <= 0) {
      toast({
        title: "Error",
        description: "Please enter valid price per liter",
        variant: "destructive",
      });
      return;
    }

    const pricePerLiter = parseFloat(dairyPricePerLiter);
    const totalAmount = totalLiters * pricePerLiter;

    const purchase: DairyPurchase = {
      id: editDairyPurchase?.id || crypto.randomUUID(),
      date: dairyDate,
      brand: dairyBrand,
      morningLtr,
      eveningLtr,
      liters: totalLiters, // Total calculated
      pricePerLiter,
      totalAmount,
      note: dairyNote.trim() || undefined,
      createdAt: editDairyPurchase?.createdAt || new Date().toISOString(),
    };

    try {
      if (editDairyPurchase) {
        await updateDairyPurchase(purchase);
      } else {
        await addDairyPurchase(purchase);
      }
      const updatedUser = await saveDairyBrandDefaultPrices({
        [dairyBrand]: pricePerLiter,
      });
      if (updatedUser?.dairyBrandDefaultPrices) {
        setUserDairyBrandPrices(updatedUser.dairyBrandDefaultPrices);
      }
      await loadAllData();
      toast({
        title: editDairyPurchase ? "Updated" : "Added",
        description: "Dairy purchase saved successfully",
      });
      resetDairyForm();
      setDairyDialogOpen(false);
    } catch (error) {
      console.error("Error saving dairy purchase:", error);
      toast({
        title: "Error",
        description: "Failed to save dairy purchase",
        variant: "destructive",
      });
    }
  };

  const handleDairyDelete = async () => {
    if (!deleteDairyId) return;
    try {
      await deleteDairyPurchase(deleteDairyId);
      // CRITICAL: Reload fresh data from Supabase after delete
      // This ensures deleted items don't reappear from localStorage cache
      const freshDairyData = await getDairyPurchasesAsync();
      setDairyPurchases(freshDairyData);
      // Also reload all other data to ensure consistency
      await loadAllData();
      toast({
        title: "Deleted",
        description: "Dairy purchase deleted successfully",
      });
    } catch (error: any) {
      console.error("Error deleting dairy purchase:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete dairy purchase",
        variant: "destructive",
      });
    } finally {
      setDeleteDairyId(null);
    }
  };

  const handleDairyEdit = (purchase: DairyPurchase) => {
    setEditDairyPurchase(purchase);
    setDairyBrand(
      (DAIRY_BRANDS as readonly string[]).includes(purchase.brand)
        ? (purchase.brand as DairyBrand)
        : DEFAULT_DAIRY_BRAND
    );
    setDairyMorningLtr(purchase.morningLtr?.toString() || "");
    setDairyEveningLtr(purchase.eveningLtr?.toString() || "");
    setDairyPricePerLiter(purchase.pricePerLiter.toString());
    setDairyDate(purchase.date);
    setDairyNote(purchase.note || "");
    setDairyDialogOpen(true);
  };

  const resetDairyForm = () => {
    setEditDairyPurchase(null);
    setDairyBrand(DEFAULT_DAIRY_BRAND);
    setDairyMorningLtr("");
    setDairyEveningLtr("");
    setDairyPricePerLiter(priceForBrand(DEFAULT_DAIRY_BRAND));
    setDairyDate(format(new Date(), "yyyy-MM-dd"));
    setDairyNote("");
  };

  const handleDairyBrandChange = (brand: DairyBrand) => {
    setDairyBrand(brand);
    if (!editDairyPurchase) {
      setDairyPricePerLiter(priceForBrand(brand));
    }
  };

  const resetForm = () => {
    setEditEntry(null);
    setCategory("");
    setAmount("");
    setDate(format(new Date(), "yyyy-MM-dd"));
    setPaymentMethod("cash");
    setNote("");
  };

  const handleDialogClose = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      resetForm();
    }
  };

  // Filter data by selected period (daily, monthly, or yearly)
  const { periodStart, periodEnd } = useMemo(() => {
    const dateObj = new Date(selectedDate + "T12:00:00");
    if (viewPeriod === "daily") {
      return { periodStart: dateObj, periodEnd: dateObj };
    }
    if (viewPeriod === "monthly") {
      return { periodStart: startOfMonth(dateObj), periodEnd: endOfMonth(dateObj) };
    }
    return { periodStart: startOfYear(dateObj), periodEnd: endOfYear(dateObj) };
  }, [selectedDate, viewPeriod]);

  const isDateInPeriod = useCallback(
    (dateStr: string) => {
      if (viewPeriod === "daily") {
        return dateStr === selectedDate;
      }
      const d = new Date(dateStr + "T12:00:00");
      return d >= periodStart && d <= periodEnd;
    },
    [viewPeriod, selectedDate, periodStart, periodEnd]
  );

  // Filter daily entries by period
  const periodEntries = useMemo(() => {
    return dailyEntries.filter((entry) => isDateInPeriod(entry.date));
  }, [dailyEntries, isDateInPeriod]);

  // Filter dairy purchases by period
  const periodDairyPurchases = useMemo(() => {
    return dairyPurchases.filter((purchase) => isDateInPeriod(purchase.date));
  }, [dairyPurchases, isDateInPeriod]);

  // Filter other expenses by period
  const periodOtherExpenses = useMemo(() => {
    return otherExpenses.filter((expense) => isDateInPeriod(expense.date));
  }, [otherExpenses, isDateInPeriod]);

  // Income from milk delivered (same pricing as customer bills)
  const incomeData = useMemo(() => {
    let totalLiters = 0;
    let totalAmount = 0;

    periodEntries.forEach((entry) => {
      const customer = customers.find((c) => c.id === entry.customerId);
      if (customer) {
        const normalized = normalizeEntry(entry, customer);
        totalLiters += normalized.totalLtr;
        totalAmount += computeEntryDayAmount(normalized, customer);
      }
    });

    return { totalLiters, totalAmount };
  }, [periodEntries, customers]);

  const dairyExpense = useMemo(() => {
    return periodDairyPurchases.reduce((sum, p) => sum + p.totalAmount, 0);
  }, [periodDairyPurchases]);

  const otherExpense = useMemo(() => {
    return periodOtherExpenses.reduce((sum, e) => sum + e.amount, 0);
  }, [periodOtherExpenses]);

  /** Daily profit: milk sales minus dairy purchase only (rent/light etc. are monthly) */
  const dailyDairyExpense = dairyExpense;
  const dailyNetProfit = incomeData.totalAmount - dailyDairyExpense;

  const periodTotalExpense = dairyExpense + otherExpense;

  const netProfit = useMemo(() => {
    if (viewPeriod === "daily") {
      return dailyNetProfit;
    }
    return incomeData.totalAmount - periodTotalExpense;
  }, [viewPeriod, dailyNetProfit, incomeData.totalAmount, periodTotalExpense]);

  const formattedPeriodDate = useMemo(() => {
    const d = new Date(selectedDate + "T12:00:00");
    const day = formatNumber(d.getDate(), language);
    const month = translateMonthName(format(d, "MMM"), language, false);
    const year = formatNumber(d.getFullYear(), language);
    return `${day} ${month} ${year}`;
  }, [selectedDate, language]);

  const periodLabel = useMemo(() => {
    const d = new Date(selectedDate + "T12:00:00");
    if (viewPeriod === "daily") return formattedPeriodDate;
    if (viewPeriod === "monthly") {
      const month = translateMonthName(format(d, "MMM"), language, true);
      const year = formatNumber(d.getFullYear(), language);
      return `${month} ${year}`;
    }
    return formatNumber(d.getFullYear(), language);
  }, [viewPeriod, formattedPeriodDate, selectedDate, language]);

  const filteredDairyPurchases = useMemo(() => {
    const list =
      dairyBrandFilter === "all"
        ? periodDairyPurchases
        : periodDairyPurchases.filter((p) => p.brand === dairyBrandFilter);
    return [...list].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [periodDairyPurchases, dairyBrandFilter]);

  const dairyFilteredTotals = useMemo(() => {
    return filteredDairyPurchases.reduce(
      (acc, p) => ({
        morning: acc.morning + (p.morningLtr || 0),
        evening: acc.evening + (p.eveningLtr || 0),
        liters: acc.liters + p.liters,
        amount: acc.amount + p.totalAmount,
      }),
      { morning: 0, evening: 0, liters: 0, amount: 0 }
    );
  }, [filteredDairyPurchases]);

  const dairyBrandBillSummary = useMemo(() => {
    const map = new Map<string, { liters: number; amount: number; count: number }>();
    periodDairyPurchases.forEach((p) => {
      const cur = map.get(p.brand) || { liters: 0, amount: 0, count: 0 };
      map.set(p.brand, {
        liters: cur.liters + p.liters,
        amount: cur.amount + p.totalAmount,
        count: cur.count + 1,
      });
    });
    return ALL_DAIRY_BRAND_KEYS.filter((b) => map.has(b)).map((brand) => ({
      brand,
      ...map.get(brand)!,
    }));
  }, [periodDairyPurchases]);

  const dairyBrandsInPeriod = useMemo(() => {
    const set = new Set(periodDairyPurchases.map((p) => p.brand));
    return ALL_DAIRY_BRAND_KEYS.filter((b) => set.has(b));
  }, [periodDairyPurchases]);

  const getBrandPeriodPurchases = (brand: string) =>
    periodDairyPurchases.filter((p) => p.brand === brand);

  const computeBrandTotals = (purchases: DairyPurchase[]) =>
    purchases.reduce(
      (acc, p) => ({
        morning: acc.morning + (p.morningLtr || 0),
        evening: acc.evening + (p.eveningLtr || 0),
        liters: acc.liters + p.liters,
        amount: acc.amount + p.totalAmount,
      }),
      { morning: 0, evening: 0, liters: 0, amount: 0 }
    );

  const filteredOtherExpenses = useMemo(() => {
    const list =
      otherCategoryFilter === "all"
        ? periodOtherExpenses
        : periodOtherExpenses.filter((e) => (e.category || "other") === otherCategoryFilter);
    return [...list].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [periodOtherExpenses, otherCategoryFilter]);

  const otherFilteredTotal = useMemo(
    () => filteredOtherExpenses.reduce((sum, e) => sum + e.amount, 0),
    [filteredOtherExpenses]
  );

  const otherCategoryBillSummary = useMemo(() => {
    const map = new Map<string, { amount: number; count: number }>();
    periodOtherExpenses.forEach((e) => {
      const cat = e.category || "other";
      const cur = map.get(cat) || { amount: 0, count: 0 };
      map.set(cat, { amount: cur.amount + e.amount, count: cur.count + 1 });
    });
    return Array.from(map.entries())
      .map(([category, stats]) => ({ category, ...stats }))
      .sort((a, b) => b.amount - a.amount);
  }, [periodOtherExpenses]);

  const getCategoryPeriodExpenses = (cat: string) =>
    periodOtherExpenses.filter((e) => (e.category || "other") === cat);

  const handleDownloadOtherCategoryPdf = async (cat: string) => {
    const expenses = getCategoryPeriodExpenses(cat);
    if (expenses.length === 0) {
      toast({
        title: t("incomeExpense.noCategoryExpenses"),
        variant: "destructive",
      });
      return;
    }

    setDownloadingOtherCategory(cat);
    try {
      const totalAmount = expenses.reduce((sum, e) => sum + e.amount, 0);
      await generateOtherExpenseCategoryBillPDF({
        categoryKey: cat,
        categoryLabel: getCategoryLabel(cat),
        periodLabel,
        expenses,
        totalAmount,
      });
      toast({
        title: t("incomeExpense.dairyBillPdfDone"),
        description: t("incomeExpense.dairyBillPdfDoneDesc"),
      });
    } catch (error) {
      console.error("Other expense PDF error:", error);
      toast({
        title: t("incomeExpense.dairyBillPdfError"),
        description: (error as Error)?.message || t("billing.pdfErrorDesc"),
        variant: "destructive",
      });
    } finally {
      setDownloadingOtherCategory(null);
    }
  };

  const handleDownloadDairyBrandPdf = async (brand: Exclude<DairyBrandFilter, "all">) => {
    const purchases = getBrandPeriodPurchases(brand);
    if (purchases.length === 0) {
      toast({
        title: t("incomeExpense.noBrandPurchases"),
        variant: "destructive",
      });
      return;
    }

    setDownloadingDairyBrand(brand);
    try {
      await generateDairyBrandBillPDF({
        brandKey: brand,
        brandLabel: t(`incomeExpense.brand.${brand}`),
        periodLabel,
        purchases,
        totals: computeBrandTotals(purchases),
      });
      toast({
        title: t("incomeExpense.dairyBillPdfDone"),
        description: t("incomeExpense.dairyBillPdfDoneDesc"),
      });
    } catch (error) {
      console.error("Dairy bill PDF error:", error);
      toast({
        title: t("incomeExpense.dairyBillPdfError"),
        description: (error as Error)?.message || t("billing.pdfErrorDesc"),
        variant: "destructive",
      });
    } finally {
      setDownloadingDairyBrand(null);
    }
  };

  const getCategoryLabel = (cat?: string) => {
    if (!cat) return "-";
    const found = expenseCategories.find((c) => c.value === cat);
    return found ? t(`incomeExpense.category.${found.value}`) || found.label : cat;
  };

  // Calculate expense breakdown by category (for other expenses only)
  const expenseByCategory = useMemo(() => {
    const categoryMap = new Map<string, number>();
    
    periodOtherExpenses.forEach((e) => {
      const cat = e.category || "other";
      categoryMap.set(cat, (categoryMap.get(cat) || 0) + e.amount);
    });

    return Array.from(categoryMap.entries())
      .map(([category, amount]) => {
        const found = expenseCategories.find((c) => c.value === category);
        const label = found ? t(`incomeExpense.category.${found.value}`) || found.label : category;
        return {
          category,
          label,
          amount,
          percentage: otherExpense > 0 ? (amount / otherExpense) * 100 : 0,
        };
      })
      .sort((a, b) => b.amount - a.amount);
  }, [periodOtherExpenses, otherExpense, t]);

  const chartConfig = useMemo(() => {
    const config: Record<string, { label: string; color: string }> = {};
    expenseByCategory.forEach((item, index) => {
      const colorIndex = index % categoryColors.length;
      config[item.category] = {
        label: item.label,
        color: categoryColors[colorIndex] || categoryColors[0],
      };
    });
    return config;
  }, [expenseByCategory]);

  const getPaymentMethodLabel = (method: string) => {
    return t(`incomeExpense.paymentMethod.${method}`) || method;
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container py-4 sm:py-6 px-2 sm:px-4">
        {/* Header */}
        <div className="mb-4 sm:mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
          <div>
            <h1 className="font-heading text-xl sm:text-2xl font-bold text-foreground">
              {t("incomeExpense.title")}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              {t("incomeExpense.subtitle")}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {/* Daily / Monthly / Yearly */}
            <div className="flex items-center gap-1 border rounded-md p-1 flex-wrap">
              <Button
                variant={viewPeriod === "daily" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewPeriod("daily")}
                className="h-8 text-xs"
              >
                {t("incomeExpense.viewDaily")}
              </Button>
              <Button
                variant={viewPeriod === "monthly" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewPeriod("monthly")}
                className="h-8 text-xs"
              >
                {t("incomeExpense.viewMonthly")}
              </Button>
              <Button
                variant={viewPeriod === "yearly" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewPeriod("yearly")}
                className="h-8 text-xs"
              >
                {t("incomeExpense.viewYearly")}
              </Button>
            </div>
            {/* Date Selector */}
            <DateInputField
              value={selectedDate}
              onChange={setSelectedDate}
              className="w-full max-w-[280px] sm:max-w-xs"
            />
          </div>
        </div>

        {/* Profit summary — daily: dairy only; monthly/yearly: dairy + other */}
        {(() => {
          const isDaily = viewPeriod === "daily";
          const expenseForSummary = isDaily ? dailyDairyExpense : periodTotalExpense;
          const periodTitle = isDaily ? formattedPeriodDate : periodLabel;
          const periodTitleLabel = isDaily ? t("incomeExpense.date") : t("incomeExpense.period");
          const profitTitle = isDaily ? t("incomeExpense.todayProfit") : t("incomeExpense.netProfit");
          const expenseDetailParts: string[] = [];
          if (dairyExpense > 0) {
            expenseDetailParts.push(
              `${t("incomeExpense.dairyExpense")} ₹${formatNumber(dairyExpense, language)}`
            );
          }
          if (!isDaily && otherExpense > 0) {
            expenseDetailParts.push(
              `${t("incomeExpense.otherExpense")} ₹${formatNumber(otherExpense, language)}`
            );
          }
          return (
            <Card className="mb-4 sm:mb-6 border-primary/25 bg-gradient-to-br from-primary/5 to-transparent">
              <CardContent className="p-4 sm:p-6 space-y-4">
                <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
                  <div className="col-span-2 lg:col-span-1">
                    <p className="text-xs sm:text-sm text-muted-foreground">{periodTitleLabel}</p>
                    <p className="font-heading text-base sm:text-lg font-bold">{periodTitle}</p>
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm text-muted-foreground">{t("incomeExpense.totalLiters")}</p>
                    <p className="font-heading text-lg sm:text-2xl font-bold text-blue-600">
                      {formatDecimal(incomeData.totalLiters, language)} {t("entry.liters")}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm text-muted-foreground">{t("incomeExpense.totalAmount")}</p>
                    <p className="font-heading text-lg sm:text-2xl font-bold text-green-600">
                      ₹{formatNumber(incomeData.totalAmount, language)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm text-muted-foreground">
                      {isDaily ? t("incomeExpense.totalExpenseToday") : t("incomeExpense.totalExpensePeriod")}
                    </p>
                    <p className="font-heading text-lg sm:text-2xl font-bold text-orange-600">
                      ₹{formatNumber(expenseForSummary, language)}
                    </p>
                    {expenseDetailParts.length > 0 && (
                      <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                        {expenseDetailParts.join(" · ")}
                      </p>
                    )}
                    {isDaily && (
                      <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                        {t("incomeExpense.dailyProfitNote")}
                      </p>
                    )}
                  </div>
                  <div className="col-span-2 lg:col-span-1">
                    <p className="text-xs sm:text-sm text-muted-foreground">{profitTitle}</p>
                    <p
                      className={`font-heading text-lg sm:text-2xl font-bold ${netProfit >= 0 ? "text-green-600" : "text-red-600"}`}
                    >
                      {netProfit >= 0 ? "+" : "−"}₹{formatNumber(Math.abs(netProfit), language)}
                    </p>
                  </div>
                </div>
                <p className="text-center text-xs sm:text-sm text-muted-foreground border-t pt-3">
                  {t("incomeExpense.profitFormula")}: ₹{formatNumber(incomeData.totalAmount, language)} − ₹
                  {formatNumber(expenseForSummary, language)} ={" "}
                  <span
                    className={
                      netProfit >= 0 ? "text-green-600 font-semibold" : "text-red-600 font-semibold"
                    }
                  >
                    ₹{formatNumber(netProfit, language)}
                  </span>
                </p>
              </CardContent>
            </Card>
          );
        })()}

        {/* Tabs for Income, Dairy Expense, Other Expense */}
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "income" | "dairy" | "other")} className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-4">
            <TabsTrigger value="income">{t("incomeExpense.tabIncome")}</TabsTrigger>
            <TabsTrigger value="dairy">{t("incomeExpense.tabDairyExpense")}</TabsTrigger>
            <TabsTrigger value="other">{t("incomeExpense.tabOtherExpense")}</TabsTrigger>
          </TabsList>

          {/* Income Tab - Read-only, Auto-calculated */}
          <TabsContent value="income" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-green-600" />
                  {t("incomeExpense.tabIncome")}
                </CardTitle>
                <p className="text-sm text-muted-foreground">{t("incomeExpense.incomeAuto")}</p>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8 text-muted-foreground">Loading...</div>
                ) : periodEntries.length === 0 ? (
                  <div className="text-center py-8">
                    <Milk className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                    <p className="text-sm font-medium text-foreground mb-1">No milk entries</p>
                    <p className="text-xs text-muted-foreground">Add daily entries to see income</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-xs sm:text-sm">Date</TableHead>
                          <TableHead className="text-xs sm:text-sm">Customer</TableHead>
                          <TableHead className="text-xs sm:text-sm text-right">Liters</TableHead>
                          <TableHead className="text-xs sm:text-sm text-right">Price/L</TableHead>
                          <TableHead className="text-xs sm:text-sm text-right">Amount</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {periodEntries.map((entry) => {
                          const customer = customers.find((c) => c.id === entry.customerId);
                          if (!customer) return null;
                          const normalized = normalizeEntry(entry, customer);
                          const amount = computeEntryDayAmount(normalized, customer);
                          const pricePerLtr =
                            normalized.totalLtr > 0 ? amount / normalized.totalLtr : customer.pricePerLtr || 60;
                          return (
                            <TableRow key={entry.id}>
                              <TableCell className="text-xs sm:text-sm whitespace-nowrap">
                                {format(new Date(entry.date), "dd MMM yyyy")}
                              </TableCell>
                              <TableCell className="text-xs sm:text-sm">
                                {customer?.name || "Unknown"}
                              </TableCell>
                              <TableCell className="text-xs sm:text-sm text-right">
                                {formatDecimal(normalized.totalLtr, language)} L
                              </TableCell>
                              <TableCell className="text-xs sm:text-sm text-right">
                                ₹{formatNumber(pricePerLtr, "en")}
                              </TableCell>
                              <TableCell className="text-xs sm:text-sm text-right font-medium text-green-600">
                                ₹{formatNumber(amount, "en")}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Dairy Expense Tab */}
          <TabsContent value="dairy" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <CardTitle className="flex items-center gap-2">
                    <Milk className="h-5 w-5 text-orange-600" />
                    {t("incomeExpense.tabDairyExpense")}
                  </CardTitle>
                  <div className="flex flex-wrap items-center gap-2">
                    <DairyBrandDefaultPricesDialog
                      userPrices={userDairyBrandPrices}
                      lastPurchaseByBrand={lastDairyPriceByBrand}
                      onSaved={setUserDairyBrandPrices}
                    />
                    <Dialog open={dairyDialogOpen} onOpenChange={(open) => {
                    setDairyDialogOpen(open);
                    if (!open) resetDairyForm();
                  }}>
                    <DialogTrigger asChild>
                      <Button size="sm" onClick={resetDairyForm}>
                        <Plus className="h-4 w-4 mr-2" />
                        {t("incomeExpense.addDairyPurchase")}
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto mx-2 sm:mx-0 p-4 sm:p-6">
                      <DialogHeader>
                        <DialogTitle>{editDairyPurchase ? "Edit" : t("incomeExpense.addDairyPurchase")}</DialogTitle>
                        <DialogDescription>
                          {editDairyPurchase ? "Update dairy purchase details" : "Add a new dairy purchase entry"}
                        </DialogDescription>
                      </DialogHeader>
                      <form onSubmit={handleDairySubmit} className="space-y-4 pt-2">
                        <div className="space-y-2">
                          <Label>{t("incomeExpense.date")}</Label>
                          <DateInputField value={dairyDate} onChange={setDairyDate} required />
                        </div>
                        <div className="space-y-2">
                          <Label>{t("incomeExpense.brand")}</Label>
                          <Select value={dairyBrand} onValueChange={handleDairyBrandChange}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {DAIRY_BRANDS.map((brand) => (
                                <SelectItem key={brand} value={brand}>
                                  {t(`incomeExpense.brand.${brand}`)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-2">
                            <Label>{t("entry.morning")} {t("incomeExpense.liters")}</Label>
                            <Input 
                              type="text" 
                              inputMode="decimal"
                              step="0.01" 
                              min="0" 
                              value={dairyMorningLtr} 
                              onChange={(e) => {
                                const val = e.target.value;
                                if (val === "" || val === "0" || /^\d*\.?\d*$/.test(val)) {
                                  setDairyMorningLtr(val);
                                }
                              }}
                              onBlur={(e) => {
                                const val = e.target.value;
                                if (val === "" || val === ".") {
                                  setDairyMorningLtr("0");
                                } else if (val.startsWith("0") && val !== "0" && !val.startsWith("0.")) {
                                  setDairyMorningLtr(val.replace(/^0+/, ""));
                                }
                              }}
                              placeholder="0"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>{t("entry.evening")} {t("incomeExpense.liters")}</Label>
                            <Input 
                              type="text" 
                              inputMode="decimal"
                              step="0.01" 
                              min="0" 
                              value={dairyEveningLtr} 
                              onChange={(e) => {
                                const val = e.target.value;
                                if (val === "" || val === "0" || /^\d*\.?\d*$/.test(val)) {
                                  setDairyEveningLtr(val);
                                }
                              }}
                              onBlur={(e) => {
                                const val = e.target.value;
                                if (val === "" || val === ".") {
                                  setDairyEveningLtr("0");
                                } else if (val.startsWith("0") && val !== "0" && !val.startsWith("0.")) {
                                  setDairyEveningLtr(val.replace(/^0+/, ""));
                                }
                              }}
                              placeholder="0"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-sm font-medium text-muted-foreground">
                            {t("entry.total")}: {formatDecimal((parseFloat(dairyMorningLtr) || 0) + (parseFloat(dairyEveningLtr) || 0), "en")} L
                          </Label>
                        </div>
                        <div className="space-y-2">
                          <Label>{t("incomeExpense.pricePerLiter")}</Label>
                          <Input type="number" step="0.01" min="0.01" value={dairyPricePerLiter} onChange={(e) => setDairyPricePerLiter(e.target.value)} required />
                          <p className="text-xs text-muted-foreground">
                            {t("incomeExpense.dairyPriceDefaultHint")}
                          </p>
                        </div>
                        <div className="space-y-2">
                          <Label>{t("incomeExpense.note")}</Label>
                          <Textarea value={dairyNote} onChange={(e) => setDairyNote(e.target.value)} rows={3} />
                        </div>
                        <div className="flex gap-2 pt-2">
                          <Button type="button" variant="outline" onClick={() => setDairyDialogOpen(false)} className="flex-1">
                            {t("incomeExpense.cancel")}
                          </Button>
                          <Button type="submit" className="flex-1">{t("incomeExpense.save")}</Button>
                        </div>
                      </form>
                    </DialogContent>
                  </Dialog>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Brand filter + per-brand period totals */}
                <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                  <div className="space-y-1.5 flex-1 sm:max-w-xs">
                    <Label className="text-xs sm:text-sm">{t("incomeExpense.filterByBrand")}</Label>
                    <Select
                      value={dairyBrandFilter}
                      onValueChange={(v) => setDairyBrandFilter(v as DairyBrandFilter)}
                    >
                      <SelectTrigger className="h-10">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">{t("incomeExpense.allBrands")}</SelectItem>
                        {dairyBrandsInPeriod.map((brand) => (
                          <SelectItem key={brand} value={brand}>
                            {t(`incomeExpense.brand.${brand}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {dairyBrandFilter !== "all" && filteredDairyPurchases.length > 0 && (
                    <div className="rounded-lg border border-orange-200 bg-orange-50 dark:bg-orange-950/30 px-4 py-3 flex-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div>
                        <p className="text-xs text-muted-foreground">{periodLabel}</p>
                        <p className="font-heading font-semibold text-foreground">
                          {t(`incomeExpense.brand.${dairyBrandFilter}`)} — {t("incomeExpense.brandBillTotal")}
                        </p>
                        <p className="text-xl sm:text-2xl font-bold text-orange-600">
                          ₹{formatNumber(dairyFilteredTotals.amount, language)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDecimal(dairyFilteredTotals.liters, language)} {t("entry.liters")} ·{" "}
                          {filteredDairyPurchases.length} {t("incomeExpense.purchaseEntries")}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="shrink-0 gap-2 border-orange-300"
                        disabled={downloadingDairyBrand === dairyBrandFilter}
                        onClick={() => handleDownloadDairyBrandPdf(dairyBrandFilter)}
                      >
                        {downloadingDairyBrand === dairyBrandFilter ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Download className="h-4 w-4" />
                        )}
                        {t("incomeExpense.downloadBrandBill")}
                      </Button>
                    </div>
                  )}
                </div>

                {dairyBrandFilter === "all" && dairyBrandBillSummary.length > 0 && (
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {dairyBrandBillSummary.map(({ brand, amount, liters, count }) => (
                      <div
                        key={brand}
                        className="rounded-lg border p-3 hover:border-orange-400 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => setDairyBrandFilter(brand)}
                          className="text-left w-full hover:bg-orange-50/50 dark:hover:bg-orange-950/20 rounded-md p-1 -m-1"
                        >
                          <p className="text-sm font-medium">{t(`incomeExpense.brand.${brand}`)}</p>
                          <p className="text-lg font-bold text-orange-600">₹{formatNumber(amount, language)}</p>
                          <p className="text-xs text-muted-foreground">
                            {periodLabel} · {formatDecimal(liters, language)} L · {count}{" "}
                            {t("incomeExpense.purchaseEntries")}
                          </p>
                        </button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="w-full mt-2 gap-2 h-8 text-xs"
                          disabled={downloadingDairyBrand === brand}
                          onClick={() => handleDownloadDairyBrandPdf(brand)}
                        >
                          {downloadingDairyBrand === brand ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Download className="h-3.5 w-3.5" />
                          )}
                          {t("incomeExpense.downloadBrandBill")}
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {loading ? (
                  <div className="text-center py-8 text-muted-foreground">Loading...</div>
                ) : periodDairyPurchases.length === 0 ? (
                  <div className="text-center py-8">
                    <Milk className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                    <p className="text-sm font-medium text-foreground mb-1">No dairy purchases</p>
                    <p className="text-xs text-muted-foreground">Add dairy purchases to track milk costs</p>
                  </div>
                ) : filteredDairyPurchases.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-sm text-muted-foreground">{t("incomeExpense.noBrandPurchases")}</p>
                    <Button variant="outline" size="sm" className="mt-2" onClick={() => setDairyBrandFilter("all")}>
                      {t("incomeExpense.allBrands")}
                    </Button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-xs sm:text-sm">Date</TableHead>
                          {dairyBrandFilter === "all" && (
                            <TableHead className="text-xs sm:text-sm">{t("incomeExpense.brand")}</TableHead>
                          )}
                          <TableHead className="text-xs sm:text-sm text-right">{t("entry.morning")}</TableHead>
                          <TableHead className="text-xs sm:text-sm text-right">{t("entry.evening")}</TableHead>
                          <TableHead className="text-xs sm:text-sm text-right">{t("entry.total")}</TableHead>
                          <TableHead className="text-xs sm:text-sm text-right">Price/L</TableHead>
                          <TableHead className="text-xs sm:text-sm text-right">Amount</TableHead>
                          <TableHead className="text-xs sm:text-sm">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredDairyPurchases.map((purchase) => (
                          <TableRow key={purchase.id}>
                            <TableCell className="text-xs sm:text-sm whitespace-nowrap">
                              {format(new Date(purchase.date + "T12:00:00"), "dd MMM yyyy")}
                            </TableCell>
                            {dairyBrandFilter === "all" && (
                              <TableCell className="text-xs sm:text-sm">
                                {t(`incomeExpense.brand.${purchase.brand}`)}
                              </TableCell>
                            )}
                            <TableCell className="text-xs sm:text-sm text-right">
                              {formatDecimal(purchase.morningLtr || 0, language)} L
                            </TableCell>
                            <TableCell className="text-xs sm:text-sm text-right">
                              {formatDecimal(purchase.eveningLtr || 0, language)} L
                            </TableCell>
                            <TableCell className="text-xs sm:text-sm text-right font-medium">
                              {formatDecimal(purchase.liters, language)} L
                            </TableCell>
                            <TableCell className="text-xs sm:text-sm text-right">
                              ₹{formatNumber(purchase.pricePerLiter, language)}
                            </TableCell>
                            <TableCell className="text-xs sm:text-sm text-right font-medium text-orange-600">
                              ₹{formatNumber(purchase.totalAmount, language)}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1 sm:gap-2">
                                <Button variant="ghost" size="sm" onClick={() => handleDairyEdit(purchase)} className="h-7 w-7 sm:h-8 sm:w-8 p-0">
                                  <Edit className="h-3 w-3 sm:h-4 sm:w-4" />
                                </Button>
                                <Button variant="ghost" size="sm" onClick={() => setDeleteDairyId(purchase.id)} className="h-7 w-7 sm:h-8 sm:w-8 p-0 text-destructive">
                                  <Trash2 className="h-3 w-3 sm:h-4 sm:w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                        <TableRow className="bg-orange-500/10 font-semibold border-t-2">
                          <TableCell colSpan={dairyBrandFilter === "all" ? 2 : 1} className="text-xs sm:text-sm">
                            {dairyBrandFilter === "all"
                              ? t("incomeExpense.dairyTableTotal")
                              : `${t(`incomeExpense.brand.${dairyBrandFilter}`)} ${t("incomeExpense.brandBillTotal")}`}
                          </TableCell>
                          <TableCell className="text-xs sm:text-sm text-right">
                            {formatDecimal(dairyFilteredTotals.morning, language)} L
                          </TableCell>
                          <TableCell className="text-xs sm:text-sm text-right">
                            {formatDecimal(dairyFilteredTotals.evening, language)} L
                          </TableCell>
                          <TableCell className="text-xs sm:text-sm text-right">
                            {formatDecimal(dairyFilteredTotals.liters, language)} L
                          </TableCell>
                          <TableCell />
                          <TableCell className="text-xs sm:text-sm text-right text-orange-600">
                            ₹{formatNumber(dairyFilteredTotals.amount, language)}
                          </TableCell>
                          <TableCell />
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Other Expense Tab */}
          <TabsContent value="other" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <TrendingDown className="h-5 w-5 text-red-600" />
                    {t("incomeExpense.tabOtherExpense")}
                  </CardTitle>
                  <Button 
                    size="sm" 
                    onClick={() => {
                      resetForm();
                      setEditEntry(null);
                      setDialogOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    {t("incomeExpense.addExpense")}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                  <div className="space-y-1.5 flex-1 sm:max-w-xs">
                    <Label className="text-xs sm:text-sm">{t("incomeExpense.filterByCategory")}</Label>
                    <Select
                      value={otherCategoryFilter}
                      onValueChange={setOtherCategoryFilter}
                    >
                      <SelectTrigger className="h-10">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">{t("incomeExpense.allCategories")}</SelectItem>
                        {expenseCategories.map((cat) => (
                          <SelectItem key={cat.value} value={cat.value}>
                            {t(`incomeExpense.category.${cat.value}`) || cat.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {otherCategoryFilter !== "all" && filteredOtherExpenses.length > 0 && (
                    <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/30 px-4 py-3 flex-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div>
                        <p className="text-xs text-muted-foreground">{periodLabel}</p>
                        <p className="font-heading font-semibold text-foreground">
                          {getCategoryLabel(otherCategoryFilter)} — {t("incomeExpense.categoryBillTotal")}
                        </p>
                        <p className="text-xl sm:text-2xl font-bold text-red-600">
                          ₹{formatNumber(otherFilteredTotal, language)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {filteredOtherExpenses.length} {t("incomeExpense.purchaseEntries")}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="shrink-0 gap-2 border-red-300"
                        disabled={downloadingOtherCategory === otherCategoryFilter}
                        onClick={() => handleDownloadOtherCategoryPdf(otherCategoryFilter)}
                      >
                        {downloadingOtherCategory === otherCategoryFilter ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Download className="h-4 w-4" />
                        )}
                        {t("incomeExpense.downloadCategoryBill")}
                      </Button>
                    </div>
                  )}
                </div>

                {otherCategoryFilter === "all" && otherCategoryBillSummary.length > 0 && (
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {otherCategoryBillSummary.map(({ category, amount, count }) => (
                      <div key={category} className="rounded-lg border p-3 hover:border-red-400 transition-colors">
                        <button
                          type="button"
                          onClick={() => setOtherCategoryFilter(category)}
                          className="text-left w-full hover:bg-red-50/50 dark:hover:bg-red-950/20 rounded-md p-1 -m-1"
                        >
                          <p className="text-sm font-medium">{getCategoryLabel(category)}</p>
                          <p className="text-lg font-bold text-red-600">₹{formatNumber(amount, language)}</p>
                          <p className="text-xs text-muted-foreground">
                            {periodLabel} · {count} {t("incomeExpense.purchaseEntries")}
                          </p>
                        </button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="w-full mt-2 gap-2 h-8 text-xs"
                          disabled={downloadingOtherCategory === category}
                          onClick={() => handleDownloadOtherCategoryPdf(category)}
                        >
                          {downloadingOtherCategory === category ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Download className="h-3.5 w-3.5" />
                          )}
                          {t("incomeExpense.downloadCategoryBill")}
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {loading ? (
                  <div className="text-center py-8 text-muted-foreground">Loading...</div>
                ) : periodOtherExpenses.length === 0 ? (
                  <div className="text-center py-8">
                    <Wallet className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                    <p className="text-sm font-medium text-foreground mb-1">{t("incomeExpense.noEntries")}</p>
                    <p className="text-xs text-muted-foreground">{t("incomeExpense.noEntriesDesc")}</p>
                  </div>
                ) : filteredOtherExpenses.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-sm text-muted-foreground">{t("incomeExpense.noCategoryExpenses")}</p>
                    <Button variant="outline" size="sm" className="mt-2" onClick={() => setOtherCategoryFilter("all")}>
                      {t("incomeExpense.allCategories")}
                    </Button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-xs sm:text-sm">Date</TableHead>
                          {otherCategoryFilter === "all" && (
                            <TableHead className="text-xs sm:text-sm">{t("incomeExpense.category")}</TableHead>
                          )}
                          <TableHead className="text-xs sm:text-sm text-right">Amount</TableHead>
                          <TableHead className="text-xs sm:text-sm">Payment</TableHead>
                          <TableHead className="text-xs sm:text-sm">Note</TableHead>
                          <TableHead className="text-xs sm:text-sm">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredOtherExpenses.map((entry) => (
                          <TableRow key={entry.id}>
                            <TableCell className="text-xs sm:text-sm whitespace-nowrap">
                              {format(new Date(entry.date + "T12:00:00"), "dd MMM yyyy")}
                            </TableCell>
                            {otherCategoryFilter === "all" && (
                              <TableCell className="text-xs sm:text-sm">
                                {getCategoryLabel(entry.category)}
                              </TableCell>
                            )}
                            <TableCell className="text-xs sm:text-sm text-right font-medium text-red-600">
                              ₹{formatNumber(entry.amount, language)}
                            </TableCell>
                            <TableCell className="text-xs sm:text-sm capitalize">
                              {getPaymentMethodLabel(entry.paymentMethod)}
                            </TableCell>
                            <TableCell className="text-xs sm:text-sm max-w-[200px] truncate" title={entry.note || ""}>
                              {entry.note || "-"}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1 sm:gap-2">
                                <Button variant="ghost" size="sm" onClick={() => handleEdit(entry)} className="h-7 w-7 sm:h-8 sm:w-8 p-0">
                                  <Edit className="h-3 w-3 sm:h-4 sm:w-4" />
                                </Button>
                                <Button variant="ghost" size="sm" onClick={() => setDeleteId(entry.id)} className="h-7 w-7 sm:h-8 sm:w-8 p-0 text-destructive">
                                  <Trash2 className="h-3 w-3 sm:h-4 sm:w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                        <TableRow className="bg-red-500/10 font-semibold border-t-2">
                          <TableCell colSpan={otherCategoryFilter === "all" ? 2 : 1} className="text-xs sm:text-sm">
                            {otherCategoryFilter === "all"
                              ? t("incomeExpense.dairyTableTotal")
                              : `${getCategoryLabel(otherCategoryFilter)} ${t("incomeExpense.categoryBillTotal")}`}
                          </TableCell>
                          <TableCell className="text-xs sm:text-sm text-right text-red-600">
                            ₹{formatNumber(otherFilteredTotal, language)}
                          </TableCell>
                          <TableCell colSpan={3} />
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
            
            {/* Dialog for Add/Edit Other Expense */}
            <Dialog open={dialogOpen} onOpenChange={handleDialogClose}>
              <DialogContent className="max-w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto mx-2 sm:mx-0 p-4 sm:p-6">
                <DialogHeader>
                  <DialogTitle>{editEntry ? t("incomeExpense.edit") : t("incomeExpense.addExpense")}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <Label>{t("incomeExpense.category")}</Label>
                    <Select value={category} onValueChange={setCategory} required>
                      <SelectTrigger>
                        <SelectValue placeholder={t("incomeExpense.category.select")} />
                      </SelectTrigger>
                      <SelectContent>
                        {expenseCategories.map((cat) => (
                          <SelectItem key={cat.value} value={cat.value}>
                            {t(`incomeExpense.category.${cat.value}`) || cat.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>{t("incomeExpense.amount")}</Label>
                    <Input type="number" step="0.01" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("incomeExpense.date")}</Label>
                    <DateInputField value={date} onChange={setDate} required />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("incomeExpense.paymentMethod")}</Label>
                    <Select value={paymentMethod} onValueChange={(v: any) => setPaymentMethod(v)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cash">{t("incomeExpense.paymentMethod.cash")}</SelectItem>
                        <SelectItem value="online">{t("incomeExpense.paymentMethod.online")}</SelectItem>
                        <SelectItem value="card">{t("incomeExpense.paymentMethod.card")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>{t("incomeExpense.note")}</Label>
                    <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} />
                  </div>
                  <div className="flex gap-2 pt-2">
                    <Button type="button" variant="outline" onClick={() => handleDialogClose(false)} className="flex-1">
                      {t("incomeExpense.cancel")}
                    </Button>
                    <Button type="submit" className="flex-1">{t("incomeExpense.save")}</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </TabsContent>
        </Tabs>

        {/* Delete Confirmation Dialog for Other Expenses */}
        <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
          <AlertDialogContent className="max-w-[95vw] sm:max-w-md mx-2 sm:mx-0">
            <AlertDialogHeader>
              <AlertDialogTitle>{t("incomeExpense.deleteConfirm")}</AlertDialogTitle>
              <AlertDialogDescription>{t("incomeExpense.deleteConfirmDesc")}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="text-xs sm:text-sm">{t("incomeExpense.cancel")}</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90 text-xs sm:text-sm"
              >
                {t("incomeExpense.delete")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Delete Confirmation Dialog for Dairy Purchases */}
        <AlertDialog open={!!deleteDairyId} onOpenChange={(open) => !open && setDeleteDairyId(null)}>
          <AlertDialogContent className="max-w-[95vw] sm:max-w-md mx-2 sm:mx-0">
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Dairy Purchase?</AlertDialogTitle>
              <AlertDialogDescription>Are you sure you want to delete this dairy purchase? This action cannot be undone.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="text-xs sm:text-sm">{t("incomeExpense.cancel")}</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDairyDelete}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90 text-xs sm:text-sm"
              >
                {t("incomeExpense.delete")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </main>
    </div>
  );
};

export default IncomeExpensePage;
