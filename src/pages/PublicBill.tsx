import { useState, useEffect } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { format, subMonths, addMonths } from "date-fns";
import {
  dateBelongsToMonth,
  monthDateRange,
  monthFromQueryParam,
  monthToQueryParam,
  parseDateLocal,
} from "@/lib/dayUtils";
import { computeMonthMilkAmount } from "@/lib/dualMilkUtils";
import { supabase } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Droplets, IndianRupee, Wallet, AlertCircle, Calendar, Package } from "lucide-react";
import { formatNumber, formatDecimal } from "@/lib/numberUtils";
import { getCustomerPriceForMonth, getCustomerPriceForDate } from "@/lib/priceUtils";
import { Customer as MilkCustomer } from "@/types/milk";

interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  price_per_ltr: number;
  scheduled_price_per_ltr?: number;
  scheduled_price_from?: string;
}

const toMilkCustomer = (c: Customer): MilkCustomer => ({
  id: c.id,
  name: c.name,
  phone: c.phone,
  address: c.address,
  defaultMorningLtr: 0,
  defaultEveningLtr: 0,
  pricePerLtr: c.price_per_ltr,
  scheduledPricePerLtr: c.scheduled_price_per_ltr,
  scheduledPriceFrom: c.scheduled_price_from,
  createdAt: "",
});

interface DailyEntry {
  id: string;
  date: string;
  morning_ltr: number;
  evening_ltr: number;
  total_ltr: number;
}

interface Payment {
  id: string;
  date: string;
  amount: number;
  note: string | null;
}

interface BillItem {
  id: string;
  date: string;
  item_name: string;
  quantity: number;
  unit: string;
  price_per_unit: number;
  total_amount: number;
  note: string | null;
}

const PublicBill = () => {
  const { token } = useParams<{ token: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [entries, setEntries] = useState<DailyEntry[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [billItems, setBillItems] = useState<BillItem[]>([]);
  const [currentDate, setCurrentDate] = useState(() => {
    const fromUrl = monthFromQueryParam(new URLSearchParams(window.location.search).get("m"));
    return fromUrl ?? new Date();
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fromUrl = monthFromQueryParam(searchParams.get("m"));
    if (fromUrl) {
      setCurrentDate(fromUrl);
    }
  }, [token, searchParams.get("m")]);

  useEffect(() => {
    loadBillData();
  }, [token, currentDate]);

  const setViewMonth = (date: Date) => {
    setCurrentDate(date);
    const next = new URLSearchParams(searchParams);
    next.set("m", monthToQueryParam(date));
    setSearchParams(next, { replace: true });
  };

  const loadBillData = async () => {
    if (!token) {
      setError("Invalid link");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Fetch customer by view_token
      const { data: customerData, error: customerError } = await supabase
        .from("customers")
        .select("*")
        .eq("view_token", token)
        .single();

      if (customerError || !customerData) {
        setError("Invalid or expired link");
        setLoading(false);
        return;
      }

      setCustomer({
        id: customerData.id,
        name: customerData.name,
        phone: customerData.phone,
        address: customerData.address,
        price_per_ltr: customerData.price_per_ltr || 60,
        scheduled_price_per_ltr: (customerData as any).scheduled_price_per_ltr ?? undefined,
        scheduled_price_from: (customerData as any).scheduled_price_from ?? undefined,
      });

      const year = currentDate.getFullYear();
      const month = currentDate.getMonth();
      const { start: monthStart, end: monthEnd } = monthDateRange(year, month);

      const { data: entriesData, error: entriesError } = await supabase
        .from("daily_entries")
        .select("*")
        .eq("customer_id", customerData.id)
        .gte("date", monthStart)
        .lte("date", monthEnd)
        .order("date", { ascending: true });

      if (!entriesError && entriesData) {
        setEntries(
          entriesData.filter((e) => dateBelongsToMonth(e.date, year, month))
        );
      }

      // Fetch all payments (for calculating total paid)
      const { data: paymentsData, error: paymentsError } = await supabase
        .from("payments")
        .select("*")
        .eq("customer_id", customerData.id)
        .order("date", { ascending: false });

      if (!paymentsError && paymentsData) {
        setPayments(paymentsData);
      }

      // Fetch bill items for current month
      const { data: billItemsData, error: billItemsError } = await supabase
        .from("bill_items")
        .select("*")
        .eq("customer_id", customerData.id)
        .gte("date", monthStart)
        .lte("date", monthEnd)
        .order("date", { ascending: true });

      if (!billItemsError && billItemsData) {
        setBillItems(
          billItemsData.filter((item) => dateBelongsToMonth(item.date, year, month))
        );
      }

      setLoading(false);
    } catch (err: any) {
      console.error("Error loading bill:", err);
      setError("Failed to load bill. Please try again later.");
      setLoading(false);
    }
  };

  const handlePrevMonth = () => {
    setViewMonth(subMonths(currentDate, 1));
  };

  const handleNextMonth = () => {
    setViewMonth(addMonths(currentDate, 1));
  };

  const viewYear = currentDate.getFullYear();
  const viewMonth = currentDate.getMonth();
  const milkCustomer = customer ? toMilkCustomer(customer) : null;

  const entriesForAmount = entries.map((e) => ({
    id: e.id,
    customerId: customer?.id ?? "",
    date: e.date,
    morningLtr: e.morning_ltr,
    eveningLtr: e.evening_ltr,
    totalLtr: e.total_ltr,
    createdAt: "",
  }));

  const totalLiters = entries.reduce((sum, e) => sum + e.total_ltr, 0);
  const milkAmount =
    milkCustomer && entriesForAmount.length > 0
      ? computeMonthMilkAmount(entriesForAmount, milkCustomer, viewYear, viewMonth)
      : 0;
  const billItemsTotal = billItems.reduce((sum, item) => sum + (parseFloat(item.total_amount.toString()) || 0), 0);
  const totalAmount = milkAmount + billItemsTotal;

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading your bill...</p>
        </div>
      </div>
    );
  }

  if (error || !customer) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-6 text-center">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Invalid Link</h2>
            <p className="text-muted-foreground">{error || "This bill link is invalid or has expired."}</p>
            <p className="text-sm text-muted-foreground mt-4">
              Please contact your milk supplier for a new link.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const monthName = format(currentDate, "MMMM yyyy");
  const monthPayments = payments.filter((p) =>
    dateBelongsToMonth(p.date, viewYear, viewMonth)
  );
  const monthPaid = monthPayments.reduce((sum, p) => sum + p.amount, 0);
  const remainingAmount = Math.max(0, totalAmount - monthPaid);

  return (
    <div className="min-h-screen bg-background">
      <div className="container py-4 sm:py-6 px-2 sm:px-4 max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6 text-center">
          <h1 className="text-2xl sm:text-3xl font-bold mb-2">{customer.name}</h1>
          <p className="text-muted-foreground text-sm sm:text-base">
            {customer.phone} {customer.address && `• ${customer.address}`}
          </p>
        </div>

        {/* Month Selector */}
        <Card className="mb-4 sm:mb-6">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                size="icon"
                onClick={handlePrevMonth}
                className="h-9 w-9 sm:h-10 sm:w-10"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                <span className="font-semibold text-base sm:text-lg">{monthName}</span>
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={handleNextMonth}
                className="h-9 w-9 sm:h-10 sm:w-10"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
          <Card className="border-0 bg-gradient-to-br from-primary/10 to-primary/5">
            <CardContent className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5">
              <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground flex-shrink-0">
                <Droplets className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm text-muted-foreground">Total Milk</p>
                <p className="font-heading text-lg sm:text-2xl font-bold">
                  {formatDecimal(totalLiters, "en")} L
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 bg-gradient-to-br from-green-500/10 to-green-500/5">
            <CardContent className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5">
              <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-green-600 text-white flex-shrink-0">
                <IndianRupee className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm text-muted-foreground">Total Bill</p>
                <p className="font-heading text-lg sm:text-2xl font-bold">
                  ₹{formatNumber(totalAmount, "en")}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 bg-gradient-to-br from-blue-500/10 to-blue-500/5">
            <CardContent className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5">
              <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-blue-600 text-white flex-shrink-0">
                <Wallet className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm text-muted-foreground">Paid This Month</p>
                <p className="font-heading text-lg sm:text-2xl font-bold text-blue-600">
                  ₹{formatNumber(monthPaid, "en")}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card
            className={`border-0 bg-gradient-to-br ${
              remainingAmount > 0 ? "from-red-500/10 to-red-500/5" : "from-green-500/10 to-green-500/5"
            }`}
          >
            <CardContent className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5">
              <div
                className={`flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl text-white flex-shrink-0 ${
                  remainingAmount > 0 ? "bg-red-500" : "bg-green-600"
                }`}
              >
                <AlertCircle className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm text-muted-foreground">Remaining</p>
                <p
                  className={`font-heading text-lg sm:text-2xl font-bold ${
                    remainingAmount > 0 ? "text-red-500" : "text-green-600"
                  }`}
                >
                  ₹{formatNumber(remainingAmount, "en")}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Daily Entries Table */}
        <Card className="mb-4 sm:mb-6">
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">Daily Milk Entries</CardTitle>
          </CardHeader>
          <CardContent className="p-2 sm:p-6">
            {entries.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p>No entries for this month</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm sm:text-base">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2 sm:p-3">Date</th>
                      <th className="text-right p-2 sm:p-3">Morning</th>
                      <th className="text-right p-2 sm:p-3">Evening</th>
                      <th className="text-right p-2 sm:p-3">Total</th>
                      <th className="text-right p-2 sm:p-3">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((entry) => {
                      const entryDate = parseDateLocal(entry.date);
                      const amount =
                        entry.total_ltr *
                        getCustomerPriceForDate(toMilkCustomer(customer), entry.date);
                      return (
                        <tr key={entry.id} className="border-b hover:bg-accent/50">
                          <td className="p-2 sm:p-3">
                            {format(entryDate, "dd MMM yyyy")}
                          </td>
                          <td className="text-right p-2 sm:p-3">
                            {formatDecimal(entry.morning_ltr, "en")} L
                          </td>
                          <td className="text-right p-2 sm:p-3">
                            {formatDecimal(entry.evening_ltr, "en")} L
                          </td>
                          <td className="text-right p-2 sm:p-3 font-semibold">
                            {formatDecimal(entry.total_ltr, "en")} L
                          </td>
                          <td className="text-right p-2 sm:p-3 font-semibold">
                            ₹{formatNumber(amount, "en")}
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="border-t-2 font-bold">
                      <td className="p-2 sm:p-3">Total</td>
                      <td colSpan={3} className="text-right p-2 sm:p-3">
                        {formatDecimal(totalLiters, "en")} L
                      </td>
                      <td className="text-right p-2 sm:p-3">
                        ₹{formatNumber(totalAmount, "en")}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Additional Items Section */}
        {billItems.length > 0 && (
          <Card className="mb-4 sm:mb-6">
            <CardHeader>
              <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                <Package className="h-4 w-4 sm:h-5 sm:w-5" />
                Additional Items
              </CardTitle>
            </CardHeader>
            <CardContent className="p-2 sm:p-6">
              <div className="overflow-x-auto">
                <table className="w-full text-sm sm:text-base">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2 sm:p-3">Date</th>
                      <th className="text-left p-2 sm:p-3">Item</th>
                      <th className="text-right p-2 sm:p-3">Quantity</th>
                      <th className="text-right p-2 sm:p-3">Price/Unit</th>
                      <th className="text-right p-2 sm:p-3">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {billItems.map((item) => {
                      const itemDate = parseDateLocal(item.date);
                      return (
                        <tr key={item.id} className="border-b hover:bg-accent/50">
                          <td className="p-2 sm:p-3">
                            {format(itemDate, "dd MMM yyyy")}
                          </td>
                          <td className="p-2 sm:p-3">
                            <div>
                              <p className="font-semibold">{item.item_name}</p>
                              {item.note && (
                                <p className="text-xs sm:text-sm text-muted-foreground">{item.note}</p>
                              )}
                            </div>
                          </td>
                          <td className="text-right p-2 sm:p-3">
                            {formatDecimal(parseFloat(item.quantity.toString()), "en")} {item.unit}
                          </td>
                          <td className="text-right p-2 sm:p-3">
                            ₹{formatNumber(parseFloat(item.price_per_unit.toString()), "en")}
                          </td>
                          <td className="text-right p-2 sm:p-3 font-semibold">
                            ₹{formatNumber(parseFloat(item.total_amount.toString()), "en")}
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="border-t-2 font-bold">
                      <td colSpan={4} className="p-2 sm:p-3">Total Additional Items</td>
                      <td className="text-right p-2 sm:p-3">
                        ₹{formatNumber(billItemsTotal, "en")}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Payments This Month */}
        {monthPayments.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">Payments This Month</CardTitle>
            </CardHeader>
            <CardContent className="p-2 sm:p-6">
              <div className="space-y-2">
                {monthPayments.map((payment) => {
                  const paymentDate = parseDateLocal(payment.date);
                  return (
                    <div
                      key={payment.id}
                      className="flex items-center justify-between p-3 border rounded-lg"
                    >
                      <div>
                        <p className="font-semibold text-sm sm:text-base">
                          {format(paymentDate, "dd MMM yyyy")}
                        </p>
                        {payment.note && (
                          <p className="text-xs sm:text-sm text-muted-foreground">{payment.note}</p>
                        )}
                      </div>
                      <p className="font-semibold text-sm sm:text-base text-green-600">
                        ₹{formatNumber(payment.amount, "en")}
                      </p>
                    </div>
                  );
                })}
                <div className="pt-2 border-t">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-sm sm:text-base">Total Paid</p>
                    <p className="font-semibold text-base sm:text-lg text-green-600">
                      ₹{formatNumber(monthPaid, "en")}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Footer Note */}
        <div className="mt-6 text-center text-xs sm:text-sm text-muted-foreground">
          <p>This link is permanent. Bookmark it to check your bill anytime.</p>
          <p className="mt-1">For corrections, please contact your milk supplier.</p>
        </div>
      </div>
    </div>
  );
};

export default PublicBill;
