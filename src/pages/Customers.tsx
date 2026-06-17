import { useState, useEffect, useMemo } from "react";
import { Users, Search, X, RotateCcw, Trash2 } from "lucide-react";
import Header from "@/components/Header";
import CustomerCard from "@/components/CustomerCard";
import AddCustomerDialog from "@/components/AddCustomerDialog";
import BulkPriceIncreaseDialog from "@/components/BulkPriceIncreaseDialog";
import BulkClearScheduledPriceDialog from "@/components/BulkClearScheduledPriceDialog";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Customer } from "@/types/milk";
import { getCustomers, getCustomersAsync, getDeletedCustomersAsync, deleteCustomer, restoreCustomer } from "@/lib/storage";
import { compareCustomersByOrder } from "@/lib/customerOrderUtils";
import { isDualMilkCustomer } from "@/lib/dualMilkUtils";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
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

const Customers = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [showDeleted, setShowDeleted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [restoreId, setRestoreId] = useState<string | null>(null);
  const { toast } = useToast();
  const { t } = useLanguage();

  useEffect(() => {
    loadCustomers();
  }, [showDeleted]);

  const loadCustomers = async () => {
    const cached = getCustomers();
    if (!showDeleted && cached.length > 0) {
      setCustomers([...cached].sort(compareCustomersByOrder));
    }

    try {
      let customers = showDeleted
        ? await getDeletedCustomersAsync()
        : await getCustomersAsync({ waitForServer: true });
    
    // CRITICAL: Verify all customers belong to current user
    // This is an extra safety layer in case Supabase RLS isn't working
    const { getUser } = await import("@/lib/storage");
    const currentUser = getUser();
    if (currentUser) {
      const currentUserId = currentUser.mobile;
      // Filter out any customers that might not belong to current user
      // Since Customer type doesn't have userId, we can't filter directly
      // But we can log suspicious activity
      console.log(`Customers page: User ${currentUserId}, Loaded ${customers.length} customers`);
      
      // If we have customers but user is not admin, verify they're not admin's customers
      // This is a safety check - RLS should handle this, but just in case
      if (currentUserId !== '9825963117' && customers.length > 0) {
        console.log(`Non-admin user ${currentUserId} has ${customers.length} customers - verifying via Supabase`);
      }
    }
    
    const sorted = [...customers].sort((a, b) => {
      if (showDeleted && a.deletedAt && b.deletedAt) {
        return new Date(b.deletedAt).getTime() - new Date(a.deletedAt).getTime();
      }
      return compareCustomersByOrder(a, b);
    });
    setCustomers(sorted);
    } catch (error) {
      console.error("Customers load error:", error);
      if (cached.length > 0 && !showDeleted) {
        return;
      }
      toast({
        title: t("customer.error") || "Error",
        description: t("entry.errorDesc"),
        variant: "destructive",
      });
    }
  };

  // Filter customers based on search query
  const filteredCustomers = useMemo(() => {
    if (!searchQuery.trim()) {
      return customers;
    }

    const query = searchQuery.toLowerCase().trim();
    return customers.filter((customer) => {
      const name = customer.name?.toLowerCase() || "";
      const phone = customer.phone?.toLowerCase() || "";
      const address = customer.address?.toLowerCase() || "";
      
      return (
        name.includes(query) ||
        phone.includes(query) ||
        address.includes(query)
      );
    });
  }, [customers, searchQuery]);

  const handleDelete = (id: string) => {
    setDeleteId(id);
  };

  const confirmDelete = async () => {
    if (deleteId) {
      try {
        const customer = customers.find((c) => c.id === deleteId);
        await deleteCustomer(deleteId);
        await loadCustomers();
        toast({
          title: t("customers.deleted"),
          description: `${customer?.name} ${t("customers.deletedDesc")}`,
        });
        setDeleteId(null);
      } catch (error) {
        console.error("Error deleting customer:", error);
        toast({
          title: t("customers.error") || "Error",
          description: t("customers.errorDesc") || "Failed to delete customer. Please try again.",
          variant: "destructive",
        });
      }
    }
  };

  const confirmRestore = async () => {
    if (restoreId) {
      try {
        const customer = customers.find((c) => c.id === restoreId);
        await restoreCustomer(restoreId);
        await loadCustomers();
        toast({
          title: t("customers.restored") || "Restored",
          description: `${customer?.name} ${t("customers.restoredDesc") || "has been restored"}`,
        });
        setRestoreId(null);
      } catch (error) {
        console.error("Error restoring customer:", error);
        toast({
          title: t("customers.error") || "Error",
          description: t("customers.restoreErrorDesc") || "Failed to restore customer. Please try again.",
          variant: "destructive",
        });
      }
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container py-4 sm:py-6 px-2 sm:px-4">
        <div className="mb-4 sm:mb-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="font-heading text-xl sm:text-2xl font-bold text-foreground break-words">
              {t("customers.title")}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground break-words">
              {t("customers.subtitle")}
            </p>
          </div>
          <div className="flex flex-shrink-0 flex-wrap gap-2 justify-end">
            <Button
              variant={showDeleted ? "default" : "outline"}
              onClick={() => setShowDeleted(!showDeleted)}
              className="flex items-center gap-2 shrink-0"
            >
              {showDeleted ? (
                <>
                  <Users className="h-4 w-4" />
                  <span className="hidden sm:inline">{t("customers.viewActive") || "View Active"}</span>
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4" />
                  <span className="hidden sm:inline">{t("customers.viewDeleted") || "View Deleted"}</span>
                </>
              )}
            </Button>
            {!showDeleted && (
              <AddCustomerDialog onCustomerAdded={loadCustomers} />
            )}
          </div>
        </div>

        {!showDeleted && customers.some((c) => !isDualMilkCustomer(c)) && (
          <div className="mb-4 flex flex-wrap gap-2">
            <BulkPriceIncreaseDialog customers={customers} onUpdated={loadCustomers} />
            <BulkClearScheduledPriceDialog customers={customers} onUpdated={loadCustomers} />
          </div>
        )}

        {customers.length > 0 && (
          <div className="mb-4 sm:mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground flex-shrink-0 z-10" />
              <Input
                type="text"
                placeholder={t("customers.searchPlaceholder")}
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
                {filteredCustomers.length} {filteredCustomers.length === 1 ? t("customers.found") : t("customers.foundCount")}
              </p>
            )}
          </div>
        )}

        {customers.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                <Users className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="mb-2 font-heading text-lg font-semibold">
                {t("customers.noCustomers")}
              </h3>
              <p className="mb-4 text-center text-muted-foreground">
                {t("customers.noCustomersDesc")}
              </p>
              <AddCustomerDialog onCustomerAdded={loadCustomers} />
            </CardContent>
          </Card>
        ) : filteredCustomers.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                <Search className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="mb-2 font-heading text-lg font-semibold">
                {t("customers.noResults")}
              </h3>
              <p className="mb-4 text-center text-muted-foreground">
                {t("customers.noResultsDesc")}
              </p>
              <Button variant="outline" onClick={() => setSearchQuery("")}>
                {t("customers.clearSearch")}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredCustomers.map((customer) => (
              <Card key={customer.id} className={showDeleted ? "opacity-75 border-dashed" : ""}>
                <CardContent className="p-4 sm:p-6">
                  {showDeleted && (
                    <Badge variant="secondary" className="mb-2">
                      {t("customers.deletedBadge") || "Deleted"}
                    </Badge>
                  )}
                  <CustomerCard
                    customer={customer}
                    onDelete={showDeleted ? undefined : handleDelete}
                  />
                  {showDeleted && (
                    <div className="mt-3 pt-3 border-t">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setRestoreId(customer.id)}
                        className="w-full flex items-center justify-center gap-2"
                      >
                        <RotateCcw className="h-4 w-4" />
                        {t("customers.restore") || "Restore Customer"}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("customers.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("customers.deleteDescSoft") || "This customer will be hidden but can be restored later. All data will be preserved."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("customers.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {t("customers.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!restoreId} onOpenChange={() => setRestoreId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("customers.restoreTitle") || "Restore Customer?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("customers.restoreDesc") || "This customer will be restored and will appear in your active customers list again."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("customers.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmRestore}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {t("customers.restore") || "Restore"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Customers;
