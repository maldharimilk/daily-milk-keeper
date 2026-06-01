import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Pencil, User } from "lucide-react";
import { Customer } from "@/types/milk";
import { updateCustomer } from "@/lib/storage";
import {
  getFirstDayOfCurrentMonth,
  getFirstDayOfNextMonth,
  getCurrentCustomerPrice,
  hasUpcomingPriceChange,
} from "@/lib/priceUtils";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { format } from "date-fns";
import CustomerMilkFields, {
  applyMilkFieldsToCustomer,
  milkFieldsFromCustomer,
  MilkFieldsState,
} from "@/components/CustomerMilkFields";

interface EditCustomerDialogProps {
  customer: Customer;
  onUpdated: (customer: Customer) => void;
  triggerClassName?: string;
}

const EditCustomerDialog = ({
  customer,
  onUpdated,
  triggerClassName,
}: EditCustomerDialogProps) => {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(customer.name);
  const [phone, setPhone] = useState(customer.phone);
  const [address, setAddress] = useState(customer.address);
  const [milkFields, setMilkFields] = useState<MilkFieldsState>(() =>
    milkFieldsFromCustomer(customer)
  );
  const [openingBalance, setOpeningBalance] = useState(
    customer.openingBalance != null ? String(customer.openingBalance) : ""
  );
  const [position, setPosition] = useState(
    customer.order != null ? String(customer.order) : ""
  );
  const [scheduleChange, setScheduleChange] = useState(false);
  const [newPrice, setNewPrice] = useState("");
  const [increaseBy, setIncreaseBy] = useState("2");
  const { toast } = useToast();
  const { t } = useLanguage();

  const nextMonthDate = getFirstDayOfNextMonth();
  const nextMonthLabel = format(new Date(nextMonthDate + "T12:00:00"), "MMMM yyyy");

  useEffect(() => {
    if (!open) return;
    setName(customer.name);
    setPhone(customer.phone);
    setAddress(customer.address);
    setMilkFields(milkFieldsFromCustomer(customer));
    setOpeningBalance(
      customer.openingBalance != null ? String(customer.openingBalance) : ""
    );
    setPosition(customer.order != null ? String(customer.order) : "");
    const hasSchedule =
      customer.scheduledPricePerLtr != null && customer.scheduledPriceFrom;
    setScheduleChange(!!hasSchedule);
    if (hasSchedule) {
      setNewPrice(String(customer.scheduledPricePerLtr));
    } else {
      const base = customer.pricePerLtr || 60;
      setNewPrice(String(base + 2));
      setIncreaseBy("2");
    }
  }, [open, customer]);

  const applyIncrease = () => {
    const base =
      parseFloat(milkFields.pricePerLtr) ||
      getCurrentCustomerPrice(customer) ||
      customer.pricePerLtr ||
      60;
    const inc = parseFloat(increaseBy) || 0;
    setNewPrice(String(base + inc));
  };

  const applyPriceNow = async () => {
    const newPrice = parseFloat(milkFields.pricePerLtr);
    if (isNaN(newPrice) || newPrice <= 0) {
      toast({
        title: t("price.error"),
        description: t("price.errorInvalid"),
        variant: "destructive",
      });
      return;
    }
    const basePrice = customer.pricePerLtr || 60;
    try {
      const updated = applyMilkFieldsToCustomer(
        {
          ...customer,
          name: name.trim(),
          phone: phone.trim(),
          address: address.trim(),
          openingBalance: parseFloat(openingBalance) || 0,
          order: position ? parseInt(position, 10) : undefined,
          pricePerLtr: basePrice,
          scheduledPricePerLtr: newPrice,
          scheduledPriceFrom: getFirstDayOfCurrentMonth(),
        },
        milkFields
      );
      await updateCustomer(updated);
      onUpdated(updated);
      setScheduleChange(true);
      setNewPrice(String(newPrice));
      toast({
        title: t("price.saved"),
        description: t("price.savedFromThisMonth").replace(
          "{date}",
          format(new Date(getFirstDayOfCurrentMonth() + "T12:00:00"), "MMMM yyyy")
        ),
      });
    } catch {
      toast({
        title: t("price.error"),
        description: t("price.errorSave"),
        variant: "destructive",
      });
    }
  };

  const clearScheduledPrice = async () => {
    try {
      const updated = {
        ...customer,
        scheduledPricePerLtr: undefined,
        scheduledPriceFrom: undefined,
      };
      await updateCustomer(updated);
      onUpdated(updated);
      setScheduleChange(false);
      toast({
        title: t("price.saved"),
        description: t("price.clearedSchedule"),
      });
    } catch {
      toast({
        title: t("price.error"),
        description: t("price.errorSave"),
        variant: "destructive",
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast({
        title: t("customer.error"),
        description: t("customer.errorName"),
        variant: "destructive",
      });
      return;
    }

    let updated = applyMilkFieldsToCustomer(
      {
        ...customer,
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        openingBalance: parseFloat(openingBalance) || 0,
        order: position ? parseInt(position, 10) : undefined,
      },
      milkFields
    );

    if (!milkFields.dualMilk) {
      const price = updated.pricePerLtr;
      if (price <= 0) {
        toast({
          title: t("customer.error"),
          description: t("customer.errorInvalid"),
          variant: "destructive",
        });
        return;
      }
    } else {
      const cowP = updated.cowPricePerLtr ?? 0;
      const bufP = updated.buffaloPricePerLtr ?? 0;
      if (cowP <= 0 || bufP <= 0) {
        toast({
          title: t("customer.error"),
          description: t("customer.errorInvalid"),
          variant: "destructive",
        });
        return;
      }
    }

    if (scheduleChange && !milkFields.dualMilk) {
      const scheduled = parseFloat(newPrice);
      if (isNaN(scheduled) || scheduled <= 0) {
        toast({
          title: t("price.error"),
          description: t("price.errorInvalid"),
          variant: "destructive",
        });
        return;
      }
      const baseForPastMonths =
        parseFloat(milkFields.pricePerLtr) || customer.pricePerLtr || 60;
      updated = {
        ...updated,
        pricePerLtr: baseForPastMonths,
        scheduledPricePerLtr: scheduled,
        scheduledPriceFrom: nextMonthDate,
      };
    } else if (!milkFields.dualMilk) {
      updated = {
        ...updated,
        scheduledPricePerLtr: undefined,
        scheduledPriceFrom: undefined,
      };
    }

    try {
      await updateCustomer(updated);
      onUpdated(updated);
      toast({
        title: t("customer.editSaved"),
        description: t("customer.editSavedDesc"),
      });
      setOpen(false);
    } catch {
      toast({
        title: t("customer.error"),
        description: t("customer.errorSave"),
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={triggerClassName || "gap-1.5 h-8 text-xs"}
        >
          <Pencil className="h-3.5 w-3.5" />
          {t("customer.editDetails")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-[95vw] sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading text-base sm:text-lg">
            <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground flex-shrink-0">
              <User className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
            {t("customer.editTitle")}
          </DialogTitle>
          <DialogDescription>{t("customer.editSubtitle")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4 pt-2">
          <div className="space-y-2">
            <Label htmlFor="edit-name" className="text-sm">
              {t("customer.name")} {t("common.required")}
            </Label>
            <Input
              id="edit-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10 sm:h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-phone" className="text-sm">
              {t("customer.phone")}
            </Label>
            <Input
              id="edit-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-10 sm:h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-address" className="text-sm">
              {t("customer.address")}
            </Label>
            <Input
              id="edit-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="h-10 sm:h-11"
            />
          </div>

          <CustomerMilkFields
            state={milkFields}
            onChange={(patch) => setMilkFields((s) => ({ ...s, ...patch }))}
          />
          <p className="text-xs text-muted-foreground -mt-1">{t("daily.hint")}</p>

          {!milkFields.dualMilk && (
          <div className="rounded-lg border p-3 space-y-3">
            <p className="text-sm font-medium">{t("price.title")}</p>
            <div className="space-y-2">
              <Label htmlFor="edit-price">{t("price.current")}</Label>
              <Input
                id="edit-price"
                type="number"
                min="1"
                step="0.5"
                value={milkFields.pricePerLtr}
                onChange={(e) =>
                  setMilkFields((s) => ({ ...s, pricePerLtr: e.target.value }))
                }
              />
              <p className="text-xs text-muted-foreground">{t("price.currentBillHint")}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={applyPriceNow}>
                {t("price.applyNow")}
              </Button>
              {hasUpcomingPriceChange(customer) && (
                <Button type="button" variant="outline" size="sm" onClick={clearScheduledPrice}>
                  {t("price.clearSchedule")}
                </Button>
              )}
            </div>
            <div className="flex items-start gap-3">
              <Checkbox
                id="edit-schedule"
                checked={scheduleChange}
                onCheckedChange={(v) => setScheduleChange(v === true)}
              />
              <div className="space-y-2 flex-1">
                <Label htmlFor="edit-schedule" className="cursor-pointer font-medium text-sm">
                  {t("price.fromNextMonth")}
                </Label>
                <p className="text-xs text-muted-foreground">
                  {t("price.fromNextMonthHint").replace("{date}", nextMonthLabel)}
                </p>
                {scheduleChange && (
                  <div className="space-y-2">
                    <Input
                      type="number"
                      min="1"
                      step="0.5"
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <Input
                        type="number"
                        min="0"
                        step="0.5"
                        value={increaseBy}
                        onChange={(e) => setIncreaseBy(e.target.value)}
                        className="w-20"
                      />
                      <Button type="button" variant="secondary" size="sm" onClick={applyIncrease}>
                        {t("price.addAmount")}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="edit-opening">{t("customer.openingBalance")}</Label>
            <Input
              id="edit-opening"
              type="number"
              step="0.01"
              min="0"
              value={openingBalance}
              onChange={(e) => setOpeningBalance(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-position">{t("customer.position")}</Label>
            <Input
              id="edit-position"
              type="number"
              min="1"
              step="1"
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              placeholder={t("customer.positionPlaceholder")}
            />
          </div>

          <Button type="submit" className="w-full h-10 sm:h-11">
            {t("customer.editSave")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditCustomerDialog;
