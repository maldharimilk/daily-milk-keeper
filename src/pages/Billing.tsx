import { useState, useEffect } from "react";
import { format } from "date-fns";
import DateInputField from "@/components/DateInputField";
import { Link } from "react-router-dom";
import { CalendarDays, IndianRupee, Receipt, Droplets, AlertCircle } from "lucide-react";
import Header from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Customer, DailyEntry } from "@/types/milk";
import {
  getCustomersForEntryLookup,
  getEntriesByDate,
  getEntriesByDateRangeAsync,
  getPendingPayments,
  PendingPayment,
} from "@/lib/storage";
import {
  getBillingPeriodTotalsFromServer,
  getPaymentsPeriodTotalFromServer,
  getBillingMonthTotalsFromPeriodSummaries,
  getBillingYearTotalsFromPeriodSummaries,
} from "@/lib/billingAggregateService";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatNumber, formatDecimal } from "@/lib/numberUtils";
import { monthDateRange, translateMonthName } from "@/lib/dayUtils";
import { getCustomerPriceForDate } from "@/lib/priceUtils";

interface BillingRow {
  customer: Customer;
  entry: DailyEntry | null;
  morningLtr: number;
  eveningLtr: number;
  totalLtr: number;
  amount: number;
}

const Billing = () => {
  const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [billingRows, setBillingRows] = useState<BillingRow[]>([]);
  const [monthlyTotal, setMonthlyTotal] = useState({ liters: 0, amount: 0 });
  const [yearlyTotal, setYearlyTotal] = useState({ liters: 0, amount: 0, payments: 0 });
  const [pendingPayments, setPendingPayments] = useState<PendingPayment[]>([]);
  const [showPendingPayments, setShowPendingPayments] = useState(false);
  const { t, language } = useLanguage();

  // Day + month totals for selected date
  useEffect(() => {
    loadBillingData();
    loadMonthlyData();
  }, [selectedDate]);

  // Year total only when year changes (avoids reloading full year on every day tap)
  useEffect(() => {
    loadYearlyData();
  }, [selectedDate.slice(0, 4)]);

  // Pending balances are heavy — load after main billing UI, not on every date change
  useEffect(() => {
    const timer = window.setTimeout(() => loadPendingPayments(), 2000);
    return () => clearTimeout(timer);
  }, []);

  const loadBillingData = async () => {
    const entries = await getEntriesByDate(selectedDate);
    const allCustomers = await getCustomersForEntryLookup(entries.map((e) => e.customerId));
    setCustomers(allCustomers);

    // Only include customers who have actual entries for this date
    const rows: BillingRow[] = entries.map((entry) => {
      const customer = allCustomers.find((c) => c.id === entry.customerId);
      if (!customer) return null;

      const morningLtr = entry.morningLtr;
      const eveningLtr = entry.eveningLtr;
      const totalLtr = entry.totalLtr;
      const amount = totalLtr * getCustomerPriceForDate(customer, selectedDate);

      return {
        customer,
        entry,
        morningLtr,
        eveningLtr,
        totalLtr,
        amount,
      };
    }).filter((row): row is BillingRow => row !== null);

    setBillingRows(rows);
  };

  const loadMonthlyData = async () => {
    const dateObj = new Date(selectedDate + "T12:00:00");
    const year = dateObj.getFullYear();
    const month = dateObj.getMonth();
    const { start, end } = monthDateRange(year, month);

    const fromPeriodSummaries = await getBillingMonthTotalsFromPeriodSummaries(year, month + 1);
    if (fromPeriodSummaries) {
      setMonthlyTotal({
        liters: fromPeriodSummaries.totalLiters,
        amount: fromPeriodSummaries.totalAmount,
      });
      return;
    }

    const fromServer = await getBillingPeriodTotalsFromServer(start, end);
    if (fromServer) {
      setMonthlyTotal({ liters: fromServer.totalLiters, amount: fromServer.totalAmount });
      return;
    }

    const monthEntries = await getEntriesByDateRangeAsync(start, end);
    const allCustomers = await getCustomersForEntryLookup(monthEntries.map((e) => e.customerId));
    let totalLiters = 0;
    let totalAmount = 0;

    monthEntries.forEach((entry) => {
      const customer = allCustomers.find((c) => c.id === entry.customerId);
      if (customer) {
        totalLiters += entry.totalLtr;
        totalAmount += entry.totalLtr * getCustomerPriceForDate(customer, entry.date);
      }
    });

    setMonthlyTotal({ liters: totalLiters, amount: totalAmount });
  };

  const loadYearlyData = async () => {
    const dateObj = new Date(selectedDate + "T12:00:00");
    const year = dateObj.getFullYear();
    const start = `${year}-01-01`;
    const end = `${year}-12-31`;

    const fromPeriodSummaries = await getBillingYearTotalsFromPeriodSummaries(year);
    if (fromPeriodSummaries) {
      setYearlyTotal(fromPeriodSummaries);
      return;
    }

    const [fromServer, paymentsFromServer] = await Promise.all([
      getBillingPeriodTotalsFromServer(start, end),
      getPaymentsPeriodTotalFromServer(start, end),
    ]);

    if (fromServer) {
      setYearlyTotal({
        liters: fromServer.totalLiters,
        amount: fromServer.totalAmount,
        payments: paymentsFromServer ?? 0,
      });
      if (paymentsFromServer != null) return;
    }

    const yearEntries = await getEntriesByDateRangeAsync(start, end);

    const allCustomers = await getCustomersForEntryLookup(yearEntries.map((e) => e.customerId));
    let totalLiters = 0;
    let totalAmount = 0;

    yearEntries.forEach((entry) => {
      const customer = allCustomers.find((c) => c.id === entry.customerId);
      if (customer) {
        totalLiters += entry.totalLtr;
        totalAmount += entry.totalLtr * getCustomerPriceForDate(customer, entry.date);
      }
    });

    // Get all payments for this year
    const { getPaymentsAsync } = await import("@/lib/storage");
    const allPayments = await getPaymentsAsync();
    const yearPayments = allPayments.filter((payment) => {
      const paymentDate = new Date(payment.date);
      return paymentDate.getFullYear() === year;
    });
    const totalPayments = yearPayments.reduce((sum, p) => sum + p.amount, 0);

    setYearlyTotal({ liters: totalLiters, amount: totalAmount, payments: totalPayments });
  };

  const loadPendingPayments = async () => {
    const pending = await getPendingPayments();
    setPendingPayments(pending);
  };

  const totalLiters = billingRows.reduce((sum, row) => sum + row.totalLtr, 0);
  const totalAmount = billingRows.reduce((sum, row) => sum + row.amount, 0);
  const totalCustomers = billingRows.filter((row) => row.totalLtr > 0).length;

  const dateObj = new Date(selectedDate);
  const day = formatNumber(dateObj.getDate(), language);
  const month = translateMonthName(format(dateObj, "MMM"), language, false);
  const year = formatNumber(dateObj.getFullYear(), language);
  const formattedDate = `${day} ${month} ${year}`;
  const monthName = translateMonthName(format(dateObj, "MMMM"), language, true);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container py-6">
        {/* Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl font-bold text-foreground">
              {t("billing.title")}
            </h1>
            <p className="text-muted-foreground">
              {t("billing.subtitle")}
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            <Button
              variant={showPendingPayments ? "default" : "outline"}
              onClick={() => {
                const next = !showPendingPayments;
                setShowPendingPayments(next);
                if (next) loadPendingPayments();
              }}
              className="flex items-center gap-2 h-10 text-xs sm:text-sm whitespace-nowrap"
            >
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              <span className="hidden sm:inline">{t("billing.pendingPayments")}</span>
              <span className="sm:hidden">{t("billing.pendingPayments") || "Pending"}</span>
              <span className="font-semibold">({pendingPayments.length})</span>
            </Button>
            <DateInputField
              value={selectedDate}
              onChange={setSelectedDate}
              className="w-full max-w-[280px] sm:w-auto"
            />
          </div>
        </div>

        {/* Pending Payments Dashboard */}
        {showPendingPayments && (
          <Card className="mb-6 border-2 border-orange-500/20 bg-gradient-to-br from-orange-500/10 to-orange-500/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-heading text-xl">
                <AlertCircle className="h-6 w-6 text-orange-600" />
                {t("billing.pendingPayments")}
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                {t("billing.pendingPaymentsDesc")}
              </p>
            </CardHeader>
            <CardContent>
              {pendingPayments.length === 0 ? (
                <div className="py-8 text-center">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 mx-auto">
                    <Receipt className="h-8 w-8 text-green-600" />
                  </div>
                  <h3 className="mb-2 font-heading text-lg font-semibold text-green-600">
                    {t("billing.noPendingPayments")}
                  </h3>
                  <p className="text-muted-foreground">
                    {t("billing.noPendingPaymentsDesc")}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead className="font-semibold text-xs sm:text-sm whitespace-nowrap">{t("billing.srNo")}</TableHead>
                        <TableHead className="font-semibold text-xs sm:text-sm whitespace-nowrap min-w-[150px]">{t("billing.customerName")}</TableHead>
                        <TableHead className="text-right font-semibold text-xs sm:text-sm whitespace-nowrap">{t("billing.totalBill")}</TableHead>
                        <TableHead className="text-right font-semibold text-green-600 text-xs sm:text-sm whitespace-nowrap">{t("billing.totalPaid")}</TableHead>
                        <TableHead className="text-right font-semibold text-orange-600 text-xs sm:text-sm whitespace-nowrap">{t("billing.remainingAmount")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pendingPayments.map((pending, index) => (
                        <TableRow key={pending.customer.id} className="hover:bg-muted/30">
                          <TableCell className="font-medium text-xs sm:text-sm">
                            {formatNumber(index + 1, language)}
                          </TableCell>
                          <TableCell className="font-medium text-xs sm:text-sm min-w-[150px] break-words">
                            <Link 
                              to={`/customer/${pending.customer.id}`}
                              className="hover:text-primary transition-colors cursor-pointer"
                            >
                              {pending.customer.name}
                            </Link>
                          </TableCell>
                          <TableCell className="text-right text-xs sm:text-sm whitespace-nowrap">
                            ₹{formatNumber(pending.totalBill, language)}
                          </TableCell>
                          <TableCell className="text-right text-green-600 text-xs sm:text-sm whitespace-nowrap">
                            ₹{formatNumber(pending.totalPaid, language)}
                          </TableCell>
                          <TableCell className="text-right font-semibold text-orange-600 text-xs sm:text-sm whitespace-nowrap">
                            ₹{formatNumber(pending.remainingAmount, language)}
                          </TableCell>
                        </TableRow>
                      ))}
                      <TableRow className="bg-orange-500/10 font-semibold">
                        <TableCell colSpan={2} className="text-right text-xs sm:text-sm">
                          {t("billing.grandTotal")}
                        </TableCell>
                        <TableCell className="text-right text-blue-600 text-sm sm:text-lg whitespace-nowrap">
                          ₹{formatNumber(pendingPayments.reduce((sum, p) => sum + p.totalBill, 0), language)}
                        </TableCell>
                        <TableCell className="text-right text-green-600 text-sm sm:text-lg whitespace-nowrap">
                          ₹{formatNumber(pendingPayments.reduce((sum, p) => sum + p.totalPaid, 0), language)}
                        </TableCell>
                        <TableCell className="text-right text-orange-600 text-sm sm:text-lg whitespace-nowrap">
                          ₹{formatNumber(pendingPayments.reduce((sum, p) => sum + p.remainingAmount, 0), language)}
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Stats Cards */}
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <Card className="border-0 bg-gradient-to-br from-primary/10 to-primary/5">
            <CardContent className="flex items-center gap-4 p-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <CalendarDays className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">{t("billing.date")}</p>
                <p className="font-heading text-lg font-bold">{formattedDate}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 bg-gradient-to-br from-accent to-accent/50">
            <CardContent className="flex items-center gap-4 p-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Droplets className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">{t("billing.totalLiters")}</p>
                <p className="font-heading text-lg font-bold">
                  {formatDecimal(totalLiters, language)} {t("entry.liters")}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 bg-gradient-to-br from-green-500/10 to-green-500/5">
            <CardContent className="flex items-center gap-4 p-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-600 text-white">
                <IndianRupee className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">{t("billing.totalAmount")}</p>
                <p className="font-heading text-lg font-bold text-green-600">
                  ₹{formatNumber(totalAmount, language)}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Monthly Summary */}
        <Card className="mb-6 border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-heading text-xl">
              <CalendarDays className="h-6 w-6 text-primary" />
              {t("billing.monthlySummary")} - {monthName} {year}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg bg-background/50 p-4 border border-border">
                <p className="text-sm text-muted-foreground mb-2">{t("billing.monthlyTotalMilk")}</p>
                <p className="font-heading text-3xl font-bold text-primary">
                  {formatDecimal(monthlyTotal.liters, language)} {t("entry.liters")}
                </p>
              </div>
              <div className="rounded-lg bg-background/50 p-4 border border-border">
                <p className="text-sm text-muted-foreground mb-2">{t("billing.monthlyTotalMoney")}</p>
                <p className="font-heading text-3xl font-bold text-green-600">
                  ₹{formatNumber(monthlyTotal.amount, language)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Yearly Summary */}
        <Card className="mb-6 border-2 border-blue-500/20 bg-gradient-to-br from-blue-500/5 to-blue-500/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-heading text-xl">
              <CalendarDays className="h-6 w-6 text-blue-600" />
              {t("billing.yearlySummary")} - {year}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg bg-background/50 p-4 border border-border">
                <p className="text-sm text-muted-foreground mb-2">{t("billing.yearlyTotalMilk")}</p>
                <p className="font-heading text-2xl sm:text-3xl font-bold text-blue-600">
                  {formatDecimal(yearlyTotal.liters, language)} {t("entry.liters")}
                </p>
              </div>
              <div className="rounded-lg bg-background/50 p-4 border border-border">
                <p className="text-sm text-muted-foreground mb-2">{t("billing.yearlyTotalMoney")}</p>
                <p className="font-heading text-2xl sm:text-3xl font-bold text-green-600">
                  ₹{formatNumber(yearlyTotal.amount, language)}
                </p>
              </div>
              <div className="rounded-lg bg-background/50 p-4 border border-border">
                <p className="text-sm text-muted-foreground mb-2">{t("billing.yearlyTotalPayments")}</p>
                <p className="font-heading text-2xl sm:text-3xl font-bold text-purple-600">
                  ₹{formatNumber(yearlyTotal.payments, language)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Billing Table */}
        {billingRows.length === 0 || totalLiters === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                <Receipt className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="mb-2 font-heading text-lg font-semibold">
                {t("billing.noData")}
              </h3>
              <p className="mb-4 text-center text-muted-foreground">
                {t("billing.noDataDesc")}
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-heading text-lg">
                <Receipt className="h-5 w-5 text-primary" />
                {t("billing.dailyBilling")} - {formattedDate}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 sm:p-6">
              <div className="rounded-lg border border-border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="font-semibold text-xs sm:text-sm whitespace-nowrap">{t("billing.srNo")}</TableHead>
                      <TableHead className="font-semibold text-xs sm:text-sm whitespace-nowrap min-w-[120px]">{t("customer.name")}</TableHead>
                      <TableHead className="text-center font-semibold text-xs sm:text-sm whitespace-nowrap">{t("entry.morning")}</TableHead>
                      <TableHead className="text-center font-semibold text-xs sm:text-sm whitespace-nowrap">{t("entry.evening")}</TableHead>
                      <TableHead className="text-center font-semibold text-xs sm:text-sm whitespace-nowrap">{t("entry.total")}</TableHead>
                      <TableHead className="text-center font-semibold text-xs sm:text-sm whitespace-nowrap">{t("customer.price")}</TableHead>
                      <TableHead className="text-right font-semibold text-green-600 text-xs sm:text-sm whitespace-nowrap">{t("billing.amount")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {billingRows.map((row, index) => (
                        <TableRow key={row.customer.id} className="hover:bg-muted/30">
                          <TableCell className="font-medium text-xs sm:text-sm">
                            {formatNumber(index + 1, language)}
                          </TableCell>
                          <TableCell className="font-medium text-xs sm:text-sm min-w-[120px] break-words">
                            <Link 
                              to={`/customer/${row.customer.id}`}
                              className="hover:text-primary transition-colors cursor-pointer"
                            >
                              {row.customer.name}
                            </Link>
                          </TableCell>
                          <TableCell className="text-center text-xs sm:text-sm whitespace-nowrap">
                            {formatDecimal(row.morningLtr, language)}L
                          </TableCell>
                          <TableCell className="text-center text-xs sm:text-sm whitespace-nowrap">
                            {formatDecimal(row.eveningLtr, language)}L
                          </TableCell>
                          <TableCell className="text-center font-medium text-primary text-xs sm:text-sm whitespace-nowrap">
                            {formatDecimal(row.totalLtr, language)}L
                          </TableCell>
                          <TableCell className="text-center text-muted-foreground text-xs sm:text-sm whitespace-nowrap">
                            ₹{formatNumber(row.customer.pricePerLtr || 60, language)}
                          </TableCell>
                          <TableCell className="text-right font-semibold text-green-600 text-xs sm:text-sm whitespace-nowrap">
                            ₹{formatNumber(row.amount, language)}
                          </TableCell>
                        </TableRow>
                      ))}
                    <TableRow className="bg-primary/5 font-semibold">
                      <TableCell colSpan={4} className="text-right text-xs sm:text-sm">
                        {t("billing.grandTotal")}
                      </TableCell>
                      <TableCell className="text-center text-primary text-sm sm:text-lg whitespace-nowrap">
                        {formatDecimal(totalLiters, language)}L
                      </TableCell>
                      <TableCell></TableCell>
                      <TableCell className="text-right text-green-600 text-sm sm:text-lg whitespace-nowrap">
                        ₹{formatNumber(totalAmount, language)}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
};

export default Billing;
