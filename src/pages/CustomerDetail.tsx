import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { format, subMonths, addMonths } from "date-fns";
import {
  ChevronLeft,
  ChevronRight,
  User,
  Phone,
  MapPin,
  Droplets,
  IndianRupee,
  ArrowLeft,
  Wallet,
  AlertCircle,
  Download,
  Trash2,
  Package,
  Copy,
  MessageCircle,
  Check,
  Plane,
} from "lucide-react";
import Header from "@/components/Header";
import MonthlyTable from "@/components/MonthlyTable";
import AddPaymentDialog from "@/components/AddPaymentDialog";
import AddBillItemDialog from "@/components/AddBillItemDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Customer, DailyEntry, Payment, BillItem } from "@/types/milk";
import {
  getCustomersAsync,
  getEntriesByCustomer,
  getEntriesByCustomerAndMonth,
  getPaymentsByCustomer,
  getBillItemsByCustomer,
  getBillItemsByCustomerAndMonth,
  deleteBillItem,
  deletePayment,
  updateCustomer,
  syncAllUserDataToSupabase,
  findEntriesOnDuplicateProfile,
  reassignCustomerMilkEntries,
} from "@/lib/storage";
import { isSupabaseConfigured, supabaseCustomerService } from "@/lib/supabaseService";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatNumber, formatDecimal } from "@/lib/numberUtils";
import { monthToQueryParam, translateMonthName } from "@/lib/dayUtils";
import { downloadCustomerBillPDF, generateCustomerBillPDF } from "@/lib/pdfGenerator";
import { shareBillPdfOnWhatsApp } from "@/lib/shareBillPdf";
import EditCustomerDialog from "@/components/EditCustomerDialog";
import FillMonthEntriesDialog from "@/components/FillMonthEntriesDialog";
import EditMonthEntriesDialog from "@/components/EditMonthEntriesDialog";
import EditDayEntryDialog from "@/components/EditDayEntryDialog";
import type { MonthlyDayClick } from "@/components/MonthlyTable";
import { getCustomerPriceForMonth, hasUpcomingPriceChange } from "@/lib/priceUtils";
import {
  computeCarryForwardBeforeMonth,
  isFirstMonthWithData,
} from "@/lib/customerBillUtils";
import {
  getCustomerPeriodSummaryFromServer,
  type CustomerPeriodSummary,
} from "@/lib/billingAggregateService";
import {
  computeMonthMilkAmount,
  getBuffaloPrice,
  getCowPrice,
  isDualMilkCustomer,
} from "@/lib/dualMilkUtils";
import { useToast } from "@/hooks/use-toast";

const CustomerDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [entries, setEntries] = useState<DailyEntry[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [billItems, setBillItems] = useState<BillItem[]>([]);
  const [previousBalance, setPreviousBalance] = useState<number>(0);
  const [previousJama, setPreviousJama] = useState<number>(0);
  const [isOpeningMonth, setIsOpeningMonth] = useState(false);
  const [periodSummary, setPeriodSummary] = useState<CustomerPeriodSummary | null>(null);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [isSharingWhatsApp, setIsSharingWhatsApp] = useState(false);
  const [copied, setCopied] = useState(false);
  const [editDay, setEditDay] = useState<MonthlyDayClick | null>(null);
  const [duplicateRepair, setDuplicateRepair] = useState<{
    duplicateCustomer: Customer;
    entryCount: number;
  } | null>(null);
  const [isLinkingEntries, setIsLinkingEntries] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const loadCustomer = async () => {
      const customers = await getCustomersAsync();
      const found = customers.find((c) => c.id === id);
      if (!found) return;

      if (isSupabaseConfigured()) {
        const viewToken = await supabaseCustomerService.ensureViewToken(found.id);
        setCustomer(viewToken ? { ...found, viewToken } : found);
      } else {
        setCustomer(found);
      }
    };
    loadCustomer();
  }, [id]);

  const loadData = async () => {
    if (id) {
      syncAllUserDataToSupabase().catch(console.error);

      const monthEntries = await getEntriesByCustomerAndMonth(
        id,
        currentDate.getFullYear(),
        currentDate.getMonth()
      );
      setEntries(monthEntries);

      if (monthEntries.length === 0 && customer) {
        const dup = await findEntriesOnDuplicateProfile(
          customer,
          currentDate.getFullYear(),
          currentDate.getMonth()
        );
        setDuplicateRepair(dup);
      } else {
        setDuplicateRepair(null);
      }
      
      // Load all payments for this customer (not just current month)
      const customerPayments = await getPaymentsByCustomer(id);
      setPayments(customerPayments);

      // Load bill items for current month
      const monthBillItems = await getBillItemsByCustomerAndMonth(
        id,
        currentDate.getFullYear(),
        currentDate.getMonth()
      );
      setBillItems(monthBillItems);

      const summary = await getCustomerPeriodSummaryFromServer(
        id,
        currentDate.getFullYear(),
        currentDate.getMonth() + 1
      );
      setPeriodSummary(summary);

      if (summary) {
        setPreviousBalance(summary.openingBaki);
        setPreviousJama(summary.openingJama);
        setIsOpeningMonth(summary.firstMonthOpening > 0);
      } else {
        const allCustomerEntries = await getEntriesByCustomer(id);
        const allCustomerBillItems = await getBillItemsByCustomer(id);

        const currentYear = currentDate.getFullYear();
        const currentMonth = currentDate.getMonth();

        setIsOpeningMonth(
          isFirstMonthWithData(
            currentYear,
            currentMonth,
            allCustomerEntries,
            allCustomerBillItems
          )
        );

        const carry = computeCarryForwardBeforeMonth(
          customer!,
          currentYear,
          currentMonth,
          allCustomerEntries,
          allCustomerBillItems,
          customerPayments
        );
        setPreviousBalance(carry.previousBalance);
        setPreviousJama(carry.previousJama);
      }
    }
  };

  useEffect(() => {
    if (customer) {
      loadData();
    }
  }, [id, currentDate, customer]);

  const handleLinkDuplicateEntries = async () => {
    if (!id || !duplicateRepair) return;
    setIsLinkingEntries(true);
    try {
      const moved = await reassignCustomerMilkEntries(
        duplicateRepair.duplicateCustomer.id,
        id
      );
      setDuplicateRepair(null);
      await loadData();
      toast({
        title: t("detail.linkEntriesSuccess"),
        description: t("detail.linkEntriesSuccessDesc").replace(
          "{count}",
          String(moved)
        ),
      });
    } catch (error) {
      console.error("Link entries failed:", error);
      toast({
        title: t("detail.linkEntriesFailed"),
        variant: "destructive",
      });
    } finally {
      setIsLinkingEntries(false);
    }
  };

  const handlePrevMonth = () => {
    setCurrentDate((prev) => subMonths(prev, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate((prev) => addMonths(prev, 1));
  };

  const handleDownloadPDF = async () => {
    if (!customer) return;

    setIsGeneratingPDF(true);
    try {
      await downloadCustomerBillPDF({
        customer,
        entries,
        payments,
        billItems,
        year: currentDate.getFullYear(),
        month: currentDate.getMonth(),
        totalLiters,
        totalAmount,
        totalPaid,
        remainingAmount,
        jamaAmount,
        previousBalance: carryForwardForPdf,
        previousJama,
        includeOpeningBalance: isFirstMonth,
        language,
        t,
      });
      toast({
        title: t("billing.pdfGenerated"),
        description: t("billing.pdfGeneratedDesc"),
      });
    } catch (error: any) {
      toast({
        title: t("billing.pdfError"),
        description: error.message || t("billing.pdfErrorDesc"),
        variant: "destructive",
      });
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  if (!customer) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container py-6">
          <Card>
            <CardContent className="py-16 text-center">
              <p className="text-muted-foreground">{t("detail.notFound")}</p>
              <Button onClick={() => navigate("/customers")} className="mt-4">
                {t("detail.back")}
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  // Calculate totals — prefer precomputed period summary from DB
  const totalLiters = periodSummary
    ? periodSummary.totalMilkLiters
    : entries.reduce((sum, e) => sum + e.totalLtr, 0);
  const pricePerLtr = getCustomerPriceForMonth(
    customer,
    currentDate.getFullYear(),
    currentDate.getMonth()
  );
  const milkAmount = periodSummary
    ? periodSummary.milkAmount
    : computeMonthMilkAmount(
        entries,
        customer,
        currentDate.getFullYear(),
        currentDate.getMonth()
      );

  const billItemsTotal = periodSummary
    ? periodSummary.billItemsAmount
    : billItems.reduce((sum, item) => sum + item.totalAmount, 0);

  const openingBalance = periodSummary?.firstMonthOpening
    ? periodSummary.firstMonthOpening
    : customer?.openingBalance || 0;
  const isFirstMonth =
    periodSummary != null
      ? periodSummary.firstMonthOpening > 0
      : isOpeningMonth && (entries.length > 0 || billItems.length > 0);

  const totalAmount = periodSummary
    ? periodSummary.monthDue
    : Math.max(
        0,
        previousBalance +
          milkAmount +
          billItemsTotal +
          (isFirstMonth ? openingBalance : 0) -
          previousJama
      );

  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();
  const currentMonthPayments = payments.filter((p) => {
    const paymentDate = new Date(p.date.slice(0, 10) + "T12:00:00");
    return paymentDate.getFullYear() === currentYear && paymentDate.getMonth() === currentMonth;
  });

  const totalPaid = periodSummary
    ? periodSummary.paymentsAmount
    : currentMonthPayments.reduce((sum, p) => sum + p.amount, 0);

  const remainingAmount = periodSummary
    ? periodSummary.closingBaki
    : Math.max(0, totalAmount - totalPaid);
  const jamaAmount = periodSummary
    ? periodSummary.closingJama
    : Math.max(0, totalPaid - totalAmount);
  const carryForwardForPdf = periodSummary
    ? Math.max(
        0,
        periodSummary.openingBaki + periodSummary.firstMonthOpening - periodSummary.openingJama
      )
    : Math.max(0, previousBalance + (isFirstMonth ? openingBalance : 0) - previousJama);

  const handleDeleteBillItem = async (itemId: string) => {
    if (confirm(t("billItem.confirmDelete") || "Are you sure you want to delete this item?")) {
      try {
        await deleteBillItem(itemId);
        await loadData();
        toast({
          title: t("billItem.deleted"),
          description: t("billItem.deletedDesc"),
        });
      } catch (error) {
        console.error("Error deleting bill item:", error);
        toast({
          title: t("billItem.error") || "Error",
          description: t("billItem.errorDesc") || "Failed to delete item. Please try again.",
          variant: "destructive",
        });
      }
    }
  };

  const handleDeletePayment = async (paymentId: string) => {
    if (!confirm(t("payment.confirmDelete") || "Delete this payment entry?")) return;
    try {
      await deletePayment(paymentId);
      await loadData();
      toast({
        title: t("payment.deleted"),
        description: t("payment.deletedDesc"),
      });
    } catch (error) {
      console.error("Error deleting payment:", error);
      toast({
        title: t("payment.error"),
        description: t("payment.errorDelete") || "Failed to delete payment. Please try again.",
        variant: "destructive",
      });
    }
  };

  const getViewLink = (forMonth: Date = currentDate): string | null => {
    if (!customer?.viewToken) return null;
    const baseUrl = window.location.origin;
    return `${baseUrl}/view/bill/${customer.viewToken}?m=${monthToQueryParam(forMonth)}`;
  };

  const handleShareWhatsApp = async () => {
    if (!customer || entries.length === 0) return;

    setIsSharingWhatsApp(true);
    try {
      const { blob, fileName } = await generateCustomerBillPDF({
        customer,
        entries,
        payments,
        billItems,
        year: currentDate.getFullYear(),
        month: currentDate.getMonth(),
        totalLiters,
        totalAmount,
        totalPaid,
        remainingAmount,
        jamaAmount,
        previousBalance: carryForwardForPdf,
        previousJama,
        includeOpeningBalance: isFirstMonth,
        language,
        t,
      });

      const monthLabel = `${translateMonthName(format(currentDate, "MMMM"), language, true)} ${formatNumber(currentDate.getFullYear(), language)}`;
      const result = await shareBillPdfOnWhatsApp({
        blob,
        fileName,
        customerName: customer.name,
        customerPhone: customer.phone,
        monthLabel,
        viewLink: getViewLink(),
        messageText: t("billing.whatsappShareText"),
      });

      if (result === "cancelled") return;

      toast({
        title:
          result === "shared_file"
            ? t("billing.whatsappShared")
            : t("billing.whatsappOpened"),
        description:
          result === "shared_file"
            ? t("billing.whatsappSharedDesc")
            : t("billing.whatsappOpenedDesc"),
      });
    } catch (error: unknown) {
      console.error("WhatsApp share error:", error);
      toast({
        title: t("billing.pdfError"),
        description: (error as Error)?.message || t("billing.pdfErrorDesc"),
        variant: "destructive",
      });
    } finally {
      setIsSharingWhatsApp(false);
    }
  };

  const handleCopyLink = async () => {
    const link = getViewLink();
    if (!link) {
      toast({
        title: t("publicBill.noToken"),
        description: t("publicBill.noTokenDesc"),
        variant: "destructive",
      });
      return;
    }

    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      const monthLabel = `${translateMonthName(format(currentDate, "MMMM"), language, true)} ${formatNumber(currentDate.getFullYear(), language)}`;
      toast({
        title: t("publicBill.linkCopied"),
        description: t("publicBill.copyLinkDesc").replace("{month}", monthLabel),
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast({
        title: t("publicBill.copyError"),
        description: t("publicBill.copyErrorDesc"),
        variant: "destructive",
      });
    }
  };

  const handleToggleVacationMode = async () => {
    if (!customer) return;
    
    const updatedCustomer: Customer = {
      ...customer,
      isOnVacation: !customer.isOnVacation,
    };

    try {
      await updateCustomer(updatedCustomer);
      setCustomer(updatedCustomer);
      toast({
        title: updatedCustomer.isOnVacation ? t("detail.vacationModeEnabled") : t("detail.vacationModeDisabled"),
        description: t("detail.vacationModeDesc"),
      });
    } catch (error) {
      console.error("Error updating vacation mode:", error);
      toast({
        title: "Error",
        description: "Failed to update vacation mode. Please try again.",
        variant: "destructive",
      });
    }
  };
  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container py-4 sm:py-6 px-2 sm:px-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 mb-4">
          <Button
            variant="ghost"
            onClick={() => navigate("/customers")}
            className="gap-2 self-start sm:self-auto h-9 sm:h-10 text-sm sm:text-base"
          >
            <ArrowLeft className="h-4 w-4 flex-shrink-0" />
            <span className="truncate">{t("detail.back")}</span>
          </Button>
          
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <Button
              variant="outline"
              onClick={handleDownloadPDF}
              disabled={isGeneratingPDF || entries.length === 0}
              className="gap-2 h-9 sm:h-10 text-sm sm:text-base flex-1 sm:flex-initial"
            >
              <Download className="h-4 w-4 flex-shrink-0" />
              <span className="truncate hidden sm:inline">{isGeneratingPDF ? t("billing.generating") : t("billing.downloadBill")}</span>
              <span className="truncate sm:hidden">{isGeneratingPDF ? t("billing.generating") : t("billing.downloadBill").split(" ")[0]}</span>
            </Button>
            <Button
              variant="outline"
              onClick={handleShareWhatsApp}
              disabled={isSharingWhatsApp || entries.length === 0}
              className="gap-2 h-9 sm:h-10 text-sm sm:text-base border-green-600/40 text-green-700 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-950/40"
            >
              <MessageCircle className="h-4 w-4 flex-shrink-0" />
              <span className="truncate hidden sm:inline">
                {isSharingWhatsApp ? t("billing.generating") : t("billing.shareWhatsApp")}
              </span>
              <span className="truncate sm:hidden">WhatsApp</span>
            </Button>
            {getViewLink() && (
              <Button
                variant="outline"
                onClick={handleCopyLink}
                className="gap-2 h-9 sm:h-10 text-sm sm:text-base"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 flex-shrink-0" />
                    <span className="truncate hidden sm:inline">{t("publicBill.copied")}</span>
                    <span className="truncate sm:hidden">{t("publicBill.copied").split(" ")[0]}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 flex-shrink-0" />
                    <span className="truncate hidden sm:inline">{t("publicBill.copyLink")}</span>
                    <span className="truncate sm:hidden">{t("publicBill.copyLink").split(" ")[0]}</span>
                  </>
                )}
              </Button>
            )}
            <AddBillItemDialog
              customerId={customer.id}
              customerName={customer.name}
              defaultDate={format(currentDate, "yyyy-MM-dd")}
              onItemAdded={loadData}
            />
            <AddPaymentDialog
              customerId={customer.id}
              customerName={customer.name}
              remainingAmount={remainingAmount}
              defaultDate={format(currentDate, "yyyy-MM-dd")}
              onPaymentAdded={loadData}
            />
          </div>
        </div>
        {/* Customer Info Card */}
        <Card className="mb-4 sm:mb-6">
          <CardContent className="p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-6">
              <div className="flex h-12 w-12 sm:h-16 sm:w-16 items-center justify-center rounded-full bg-accent flex-shrink-0 mx-auto sm:mx-0">
                <User className="h-6 w-6 sm:h-8 sm:w-8 text-accent-foreground" />
              </div>
              <div className="flex-1 space-y-2 min-w-0 w-full text-center sm:text-left">
                <div className="flex flex-col sm:flex-row items-center sm:items-start justify-center sm:justify-between gap-2">
                  <h1 className="font-heading text-xl sm:text-2xl font-bold text-foreground break-words">
                    {customer.name}
                  </h1>
                  <EditCustomerDialog
                    customer={customer}
                    onUpdated={(c) => setCustomer(c)}
                    triggerClassName="gap-1.5 shrink-0"
                  />
                </div>
                {customer.phone && (
                  <div className="flex items-center gap-2 text-muted-foreground justify-center sm:justify-start text-sm sm:text-base">
                    <Phone className="h-4 w-4 flex-shrink-0" />
                    <span className="break-words">{customer.phone}</span>
                  </div>
                )}
                {customer.address && (
                  <div className="flex items-start gap-2 text-muted-foreground justify-center sm:justify-start text-sm sm:text-base">
                    <MapPin className="h-4 w-4 flex-shrink-0 mt-0.5" />
                    <span className="break-words text-left">{customer.address}</span>
                  </div>
                )}
              </div>
              <div className="text-center sm:text-right space-y-2 w-full sm:w-auto">
                <div className="rounded-lg bg-accent/50 px-3 sm:px-4 py-2 sm:py-3 w-full sm:w-auto">
                  <p className="text-xs sm:text-sm text-muted-foreground break-words">{t("detail.defaultDaily")}</p>
                  {isDualMilkCustomer(customer) ? (
                    <div className="text-left text-xs sm:text-sm space-y-1 mt-1">
                      <p>
                        {t("customer.cowMilk")}: {formatNumber(customer.cowDefaultMorningLtr ?? 0, language)}L / {formatNumber(customer.cowDefaultEveningLtr ?? 0, language)}L · ₹{formatNumber(getCowPrice(customer), language)}
                      </p>
                      <p>
                        {t("customer.buffaloMilk")}: {formatNumber(customer.buffaloDefaultMorningLtr ?? 0, language)}L / {formatNumber(customer.buffaloDefaultEveningLtr ?? 0, language)}L · ₹{formatNumber(getBuffaloPrice(customer), language)}
                      </p>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center sm:justify-start gap-2 mt-1">
                      <Droplets className="h-4 w-4 text-primary flex-shrink-0" />
                      <span className="font-semibold text-foreground text-sm sm:text-base whitespace-nowrap">
                        {formatNumber(customer.defaultMorningLtr, language)}L / {formatNumber(customer.defaultEveningLtr, language)}L
                      </span>
                    </div>
                  )}
                </div>
                <div className="rounded-lg bg-primary/10 px-3 sm:px-4 py-2 sm:py-3 w-full sm:w-auto">
                  <div className="flex items-center justify-center sm:justify-start gap-2">
                    <IndianRupee className="h-4 w-4 text-primary flex-shrink-0" />
                    <span className="font-semibold text-foreground text-sm sm:text-base whitespace-nowrap">
                      ₹{formatNumber(customer.pricePerLtr || 60, language)}/{t("entry.liters")}
                    </span>
                  </div>
                  {hasUpcomingPriceChange(customer) && customer.scheduledPricePerLtr != null && (
                    <p className="text-xs text-muted-foreground text-center sm:text-left mt-1">
                      {t("price.upcoming")
                        .replace("{price}", formatNumber(customer.scheduledPricePerLtr, language))
                        .replace(
                          "{date}",
                          format(new Date(customer.scheduledPriceFrom! + "T12:00:00"), "MMM yyyy")
                        )}
                    </p>
                  )}
                </div>
                <div className="rounded-lg border px-3 sm:px-4 py-2 sm:py-3 w-full sm:w-auto flex items-center justify-center sm:justify-start gap-2">
                  <Plane className={`h-4 w-4 flex-shrink-0 ${customer.isOnVacation ? "text-primary" : "text-muted-foreground"}`} />
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={customer.isOnVacation || false}
                      onCheckedChange={handleToggleVacationMode}
                      className="flex-shrink-0"
                    />
                    <span className="text-xs sm:text-sm font-medium text-foreground whitespace-nowrap">
                      {customer.isOnVacation ? t("detail.vacationModeOn") : t("detail.vacationModeOff")}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Monthly Stats */}
        <div className="mb-4 sm:mb-6 grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-0 bg-gradient-to-br from-primary/10 to-primary/5">
            <CardContent className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5">
              <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground flex-shrink-0">
                <Droplets className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm text-muted-foreground break-words">
                  {translateMonthName(format(currentDate, "MMMM"), language, true)} {t("detail.monthTotal")}
                </p>
                <p className="font-heading text-lg sm:text-2xl font-bold break-words">{formatDecimal(totalLiters, language)} {t("entry.liters")}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 bg-gradient-to-br from-green-500/10 to-green-500/5">
            <CardContent className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5">
              <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-green-600 text-white flex-shrink-0">
                <IndianRupee className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm text-muted-foreground break-words">{t("detail.totalBill")}</p>
                <p className="font-heading text-lg sm:text-2xl font-bold break-words">₹{formatNumber(totalAmount, language)}</p>
                {(previousBalance > 0 ||
                  previousJama > 0 ||
                  (isFirstMonth && openingBalance > 0)) && (
                  <p className="text-xs text-muted-foreground mt-1 break-words">
                    {previousBalance > 0 && (
                      <span>
                        {t("billing.previousBalance")}: ₹{formatNumber(previousBalance, language)}
                      </span>
                    )}
                    {previousBalance > 0 && previousJama > 0 && <span> · </span>}
                    {previousJama > 0 && (
                      <span className="text-green-700 dark:text-green-400">
                        {t("detail.jamaCarried")}: −₹{formatNumber(previousJama, language)}
                      </span>
                    )}
                    {(previousBalance > 0 || previousJama > 0) &&
                      isFirstMonth &&
                      openingBalance > 0 && <span> · </span>}
                    {isFirstMonth && openingBalance > 0 && (
                      <span>
                        {t("customer.openingBalanceLabel")}: ₹{formatNumber(openingBalance, language)}
                      </span>
                    )}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 bg-gradient-to-br from-blue-500/10 to-blue-500/5">
            <CardContent className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5">
              <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-blue-600 text-white flex-shrink-0">
                <Wallet className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm text-muted-foreground break-words">{t("detail.totalPaid")}</p>
                <p className="font-heading text-lg sm:text-2xl font-bold text-blue-600 break-words">₹{formatNumber(totalPaid, language)}</p>
              </div>
            </CardContent>
          </Card>

          <Card
            className={`border-0 bg-gradient-to-br ${
              jamaAmount > 0
                ? "from-emerald-500/15 to-emerald-500/5"
                : remainingAmount > 0
                  ? "from-red-500/10 to-red-500/5"
                  : "from-green-500/10 to-green-500/5"
            }`}
          >
            <CardContent className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5">
              <div
                className={`flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl text-white flex-shrink-0 ${
                  jamaAmount > 0 ? "bg-emerald-600" : remainingAmount > 0 ? "bg-red-500" : "bg-green-600"
                }`}
              >
                {jamaAmount > 0 ? (
                  <Wallet className="h-5 w-5 sm:h-6 sm:w-6" />
                ) : (
                  <AlertCircle className="h-5 w-5 sm:h-6 sm:w-6" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm text-muted-foreground break-words">
                  {jamaAmount > 0 ? t("detail.jama") : t("detail.remaining")}
                </p>
                <p
                  className={`font-heading text-lg sm:text-2xl font-bold break-words ${
                    jamaAmount > 0
                      ? "text-emerald-700 dark:text-emerald-400"
                      : remainingAmount > 0
                        ? "text-red-500"
                        : "text-green-600"
                  }`}
                >
                  ₹{formatNumber(jamaAmount > 0 ? jamaAmount : remainingAmount, language)}
                </p>
                {jamaAmount > 0 && (
                  <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                    {t("detail.jamaDesc")}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Additional Items Section */}
        {billItems.length > 0 && (
          <Card className="mb-4 sm:mb-6">
            <CardHeader className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-0 pb-3 px-4 sm:px-6 pt-4 sm:pt-6">
              <CardTitle className="font-heading text-base sm:text-lg text-center sm:text-left flex items-center gap-2">
                <Package className="h-4 w-4 sm:h-5 sm:w-5" />
                {t("billItem.additionalItems")}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-2 sm:p-6">
              <div className="space-y-2">
                {billItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 sm:p-4 border rounded-lg hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-sm sm:text-base break-words">{item.itemName}</p>
                        <span className="text-xs sm:text-sm text-muted-foreground">
                          ({formatNumber(item.quantity, language)} {item.unit} × ₹{formatNumber(item.pricePerUnit, language)})
                        </span>
                      </div>
                      {item.note && (
                        <p className="text-xs sm:text-sm text-muted-foreground mt-1 break-words">{item.note}</p>
                      )}
                      <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                        {format(new Date(item.date), "dd MMM yyyy")}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 ml-4">
                      <p className="font-semibold text-sm sm:text-base whitespace-nowrap">
                        ₹{formatNumber(item.totalAmount, language)}
                      </p>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteBillItem(item.id)}
                        className="h-8 w-8 sm:h-9 sm:w-9 text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
                <div className="pt-2 border-t">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-sm sm:text-base">{t("billItem.totalItems")}</p>
                    <p className="font-semibold text-base sm:text-lg text-primary">
                      ₹{formatNumber(billItemsTotal, language)}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Payment History (current month) */}
        {currentMonthPayments.length > 0 && (
          <Card className="mb-4 sm:mb-6">
            <CardHeader className="pb-3 px-4 sm:px-6 pt-4 sm:pt-6">
              <CardTitle className="font-heading text-base sm:text-lg">
                {t("billing.paymentHistory")}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-2 sm:p-6">
              <div className="space-y-2">
                {currentMonthPayments.map((payment) => (
                  <div
                    key={payment.id}
                    className="flex items-center justify-between p-3 sm:p-4 border rounded-lg hover:bg-accent/50 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm sm:text-base">
                        ₹{formatNumber(payment.amount, language)}
                      </p>
                      <p className="text-xs sm:text-sm text-muted-foreground">
                        {format(new Date(payment.date + "T12:00:00"), "dd MMM yyyy")}
                        {payment.note ? ` • ${payment.note}` : ""}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeletePayment(payment.id)}
                      className="h-8 w-8 sm:h-9 sm:w-9 text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {duplicateRepair && (
          <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-amber-900 dark:text-amber-100">
              {t("detail.duplicateEntriesFound")
                .replace("{name}", duplicateRepair.duplicateCustomer.name)
                .replace("{count}", String(duplicateRepair.entryCount))}
            </p>
            <Button
              type="button"
              variant="default"
              size="sm"
              disabled={isLinkingEntries}
              onClick={handleLinkDuplicateEntries}
              className="shrink-0"
            >
              {isLinkingEntries ? "..." : t("detail.linkEntries")}
            </Button>
          </div>
        )}

        {entries.length === 0 && !duplicateRepair && (
          <p className="mb-4 text-sm text-muted-foreground text-center px-2">
            {t("detail.noEntriesHint")}
          </p>
        )}

        {/* Monthly Table */}
        <Card>
          <CardHeader className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-0 pb-3 px-4 sm:px-6 pt-4 sm:pt-6">
            <CardTitle className="font-heading text-base sm:text-lg text-center sm:text-left">{t("detail.monthlyRecord")}</CardTitle>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 flex-wrap">
              <EditMonthEntriesDialog
                customer={customer}
                year={currentDate.getFullYear()}
                month={currentDate.getMonth()}
                existingEntries={entries}
                onSaved={loadData}
              />
              <FillMonthEntriesDialog
                customer={customer}
                year={currentDate.getFullYear()}
                month={currentDate.getMonth()}
                existingEntries={entries}
                onSaved={loadData}
              />
              <div className="flex items-center justify-center gap-2">
              <Button variant="outline" size="icon" onClick={handlePrevMonth} className="h-8 w-8 sm:h-10 sm:w-10">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="min-w-[140px] sm:min-w-32 text-center font-medium text-sm sm:text-base whitespace-nowrap px-2">
                {translateMonthName(format(currentDate, "MMMM"), language, true)} {formatNumber(currentDate.getFullYear(), language)}
              </span>
              <Button variant="outline" size="icon" onClick={handleNextMonth} className="h-8 w-8 sm:h-10 sm:w-10">
                <ChevronRight className="h-4 w-4" />
              </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-2 sm:p-6 space-y-2">
            <p className="text-xs text-muted-foreground text-center sm:text-left px-1">
              {t("detail.editMonthHint")}
            </p>
            <MonthlyTable
              entries={entries}
              year={currentDate.getFullYear()}
              month={currentDate.getMonth()}
              pricePerLtr={pricePerLtr}
              customer={customer}
              onDayClick={setEditDay}
            />
            {editDay && (
              <EditDayEntryDialog
                customer={customer}
                year={currentDate.getFullYear()}
                month={currentDate.getMonth()}
                day={editDay.day}
                dateStr={editDay.dateStr}
                existingEntry={editDay.entry}
                open={!!editDay}
                onOpenChange={(open) => !open && setEditDay(null)}
                onSaved={loadData}
              />
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default CustomerDetail;
