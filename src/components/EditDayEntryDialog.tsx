import { useEffect, useState } from "react";
import { format } from "date-fns";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Customer, DailyEntry, DailyEntryForm } from "@/types/milk";
import { saveDailyEntries } from "@/lib/storage";
import {
  buildDefaultDailyEntry,
  buildDualFormEntry,
  DailyEntryField,
  formEntryToDailyEntry,
  isDualMilkCustomer,
  normalizeEntry,
  syncFormEntryTotals,
} from "@/lib/dualMilkUtils";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import { translateDayName } from "@/lib/dayUtils";
import { formatNumber } from "@/lib/numberUtils";
import DailyEntryRow from "@/components/DailyEntryRow";
import DualMilkEntryRow from "@/components/DualMilkEntryRow";

interface EditDayEntryDialogProps {
  customer: Customer;
  year: number;
  month: number;
  day: number;
  dateStr: string;
  existingEntry?: DailyEntry;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

const EditDayEntryDialog = ({
  customer,
  year,
  month,
  day,
  dateStr,
  existingEntry,
  open,
  onOpenChange,
  onSaved,
}: EditDayEntryDialogProps) => {
  const [form, setForm] = useState<DailyEntryForm | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const dual = isDualMilkCustomer(customer);

  const dayLabel = (() => {
    const d = new Date(year, month, day);
    const name = translateDayName(format(d, "EEE"), language);
    return `${formatNumber(day, language)} ${name}`;
  })();

  useEffect(() => {
    if (!open) return;
    if (dual) {
      const dualFields = buildDualFormEntry(customer, existingEntry);
      setForm({
        customerId: customer.id,
        customerName: customer.name,
        isModified: false,
        isOnVacation: customer.isOnVacation,
        milkMode: "cow_buffalo",
        ...dualFields,
      });
    } else {
      const base = existingEntry
        ? normalizeEntry(existingEntry, customer)
        : buildDefaultDailyEntry(customer, dateStr);
      setForm({
        customerId: customer.id,
        customerName: customer.name,
        isModified: false,
        isOnVacation: customer.isOnVacation,
        morningLtr: base.morningLtr,
        eveningLtr: base.eveningLtr,
      });
    }
  }, [open, customer, existingEntry, dateStr, dual]);

  const handleUpdate = (_customerId: string, field: DailyEntryField, value: number) => {
    setForm((prev) => {
      if (!prev) return prev;
      const next = { ...prev, [field]: value, isModified: true };
      return dual ? syncFormEntryTotals(next) : next;
    });
  };

  const handleSave = async () => {
    if (!form) return;
    setIsSaving(true);
    try {
      const entry = dual
        ? formEntryToDailyEntry(form, dateStr, existingEntry)
        : {
            ...buildDefaultDailyEntry(customer, dateStr, existingEntry),
            date: dateStr,
            morningLtr: form.morningLtr,
            eveningLtr: form.eveningLtr,
            totalLtr: form.morningLtr + form.eveningLtr,
          };
      await saveDailyEntries(dateStr, [entry]);
      onSaved();
      onOpenChange(false);
      toast({
        title: t("detail.editDaySaved"),
        description: dayLabel,
      });
    } catch (error) {
      console.error("Edit day error:", error);
      toast({
        title: t("entry.error"),
        description: (error as Error)?.message || t("entry.errorDesc"),
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("detail.editDay")}</DialogTitle>
          <DialogDescription>
            {dayLabel} — {t("detail.editDayDesc")}
          </DialogDescription>
        </DialogHeader>

        {form && (
          <div className="py-1">
            {dual ? (
              <DualMilkEntryRow entry={form} onUpdate={handleUpdate} />
            ) : (
              <DailyEntryRow entry={form} onUpdate={handleUpdate} />
            )}
          </div>
        )}

        <div className="flex gap-2 pt-2">
          <Button type="button" variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>
            {t("incomeExpense.cancel")}
          </Button>
          <Button type="button" className="flex-1" disabled={isSaving || !form} onClick={handleSave}>
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            {t("detail.editDaySave")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EditDayEntryDialog;
