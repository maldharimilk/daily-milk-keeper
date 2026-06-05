import { useEffect, useMemo, useState } from "react";
import { format, getDaysInMonth, startOfMonth, addDays } from "date-fns";
import { CalendarRange, Loader2, Save } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Customer, DailyEntry, DailyEntryForm } from "@/types/milk";
import { saveCustomerMonthEntries } from "@/lib/storage";
import { normalizeEntryDateStr } from "@/lib/storage";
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
import { translateDayName, translateMonthName } from "@/lib/dayUtils";
import { formatDecimal, formatNumber } from "@/lib/numberUtils";
import { Input } from "@/components/ui/input";

type DayFormRow = {
  dateStr: string;
  day: number;
  dayName: string;
  form: DailyEntryForm;
  existing?: DailyEntry;
};

interface EditMonthEntriesDialogProps {
  customer: Customer;
  year: number;
  month: number;
  existingEntries: DailyEntry[];
  onSaved: () => void;
}

const LitersInput = ({
  value,
  onChange,
  className,
}: {
  value: number;
  onChange: (n: number) => void;
  className?: string;
}) => {
  const [local, setLocal] = useState(value === 0 ? "0" : String(value));
  useEffect(() => {
    setLocal(value === 0 ? "0" : String(value));
  }, [value]);

  return (
    <Input
      type="text"
      inputMode="decimal"
      value={local}
      onChange={(e) => {
        let val = e.target.value.trim();
        if (val === "" || val === "0" || /^\d*\.?\d*$/.test(val)) {
          if (val.length > 1 && val.startsWith("0") && val[1] !== ".") {
            val = val.replace(/^0+/, "") || "0";
          }
          setLocal(val);
          if (val === "" || val === ".") onChange(0);
          else if (!val.endsWith(".")) {
            const n = parseFloat(val);
            if (!isNaN(n) && n >= 0) onChange(n);
          }
        }
      }}
      onBlur={(e) => {
        const val = e.target.value.trim();
        const n =
          val === "" || val === "." || isNaN(parseFloat(val)) ? 0 : parseFloat(val);
        setLocal(n === 0 ? "0" : String(n));
        onChange(n);
      }}
      className={`h-8 w-14 sm:w-16 text-center text-xs sm:text-sm px-1 ${className ?? ""}`}
    />
  );
};

const EditMonthEntriesDialog = ({
  customer,
  year,
  month,
  existingEntries,
  onSaved,
}: EditMonthEntriesDialogProps) => {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<DayFormRow[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const dual = isDualMilkCustomer(customer);

  const monthLabel = useMemo(() => {
    const d = new Date(year, month, 1);
    const m = translateMonthName(format(d, "MMMM"), language, true);
    return `${m} ${formatNumber(year, language)}`;
  }, [year, month, language]);

  const initRows = () => {
    const daysInMonth = getDaysInMonth(new Date(year, month));
    const monthStart = startOfMonth(new Date(year, month));
    const next: DayFormRow[] = [];

    for (let i = 0; i < daysInMonth; i++) {
      const date = addDays(monthStart, i);
      const dateStr = format(date, "yyyy-MM-dd");
      const existing = existingEntries.find(
        (e) => normalizeEntryDateStr(e.date) === dateStr
      );

      if (dual) {
        next.push({
          dateStr,
          day: i + 1,
          dayName: translateDayName(format(date, "EEE"), language),
          existing,
          form: {
            customerId: customer.id,
            customerName: customer.name,
            isModified: false,
            isOnVacation: customer.isOnVacation,
            milkMode: "cow_buffalo",
            ...buildDualFormEntry(customer, existing),
          },
        });
      } else {
        const base = existing
          ? normalizeEntry(existing, customer)
          : buildDefaultDailyEntry(customer, dateStr);
        next.push({
          dateStr,
          day: i + 1,
          dayName: translateDayName(format(date, "EEE"), language),
          existing,
          form: {
            customerId: customer.id,
            customerName: customer.name,
            isModified: false,
            isOnVacation: customer.isOnVacation,
            milkMode: "standard",
            morningLtr: base.morningLtr,
            eveningLtr: base.eveningLtr,
          },
        });
      }
    }
    setRows(next);
  };

  useEffect(() => {
    if (open) initRows();
  }, [open, customer.id, year, month, existingEntries.length]);

  const updateField = (dateStr: string, field: DailyEntryField, value: number) => {
    setRows((prev) =>
      prev.map((row) => {
        if (row.dateStr !== dateStr) return row;
        const nextForm = syncFormEntryTotals({
          ...row.form,
          [field]: value,
          isModified: true,
        });
        return { ...row, form: nextForm };
      })
    );
  };

  const rowToEntry = (row: DayFormRow): DailyEntry => {
    if (dual) {
      return formEntryToDailyEntry(row.form, row.dateStr, row.existing);
    }
    return {
      id: row.existing?.id ?? crypto.randomUUID(),
      customerId: customer.id,
      date: row.dateStr,
      morningLtr: row.form.morningLtr,
      eveningLtr: row.form.eveningLtr,
      totalLtr: row.form.morningLtr + row.form.eveningLtr,
      createdAt: row.existing?.createdAt ?? new Date().toISOString(),
    };
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const toSave = rows.map(rowToEntry).map((e) => ({
        ...e,
        date: normalizeEntryDateStr(e.date),
      }));
      await saveCustomerMonthEntries(customer.id, year, month, toSave);
      toast({
        title: t("detail.editMonthSaved"),
        description: t("detail.editMonthSavedDesc").replace(
          "{count}",
          String(toSave.length)
        ),
      });
      setOpen(false);
      onSaved();
    } catch (error) {
      console.error("Edit month error:", error);
      toast({
        title: t("entry.error"),
        description: (error as Error)?.message || t("entry.errorDesc"),
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const modifiedCount = rows.filter((r) => r.form.isModified).length;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5 h-8 sm:h-9 text-xs sm:text-sm">
          <CalendarRange className="h-4 w-4" />
          {t("detail.editMonth")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-[98vw] sm:max-w-3xl max-h-[92vh] flex flex-col p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle>{t("detail.editMonth")}</DialogTitle>
          <DialogDescription>
            {customer.name} — {monthLabel}. {t("detail.editMonthDesc")}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-auto min-h-0 border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="w-10 text-center text-xs">{t("detail.day")}</TableHead>
                <TableHead className="w-12 text-center text-xs">{t("entry.selectedDate")}</TableHead>
                {dual ? (
                  <>
                    <TableHead className="text-center text-xs">{t("customer.cowMilk")} AM</TableHead>
                    <TableHead className="text-center text-xs">{t("customer.cowMilk")} PM</TableHead>
                    <TableHead className="text-center text-xs">{t("customer.buffaloMilk")} AM</TableHead>
                    <TableHead className="text-center text-xs">{t("customer.buffaloMilk")} PM</TableHead>
                  </>
                ) : (
                  <>
                    <TableHead className="text-center text-xs">{t("entry.morning")}</TableHead>
                    <TableHead className="text-center text-xs">{t("entry.evening")}</TableHead>
                  </>
                )}
                <TableHead className="text-center text-xs">{t("entry.total")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const synced = syncFormEntryTotals(row.form);
                const total = dual
                  ? synced.totalLtr ?? 0
                  : row.form.morningLtr + row.form.eveningLtr;
                return (
                  <TableRow
                    key={row.dateStr}
                    className={row.form.isModified ? "bg-primary/5" : undefined}
                  >
                    <TableCell className="text-center text-xs font-medium p-1">
                      {formatNumber(row.day, language)}
                    </TableCell>
                    <TableCell className="text-center text-xs text-muted-foreground p-1">
                      {row.dayName}
                    </TableCell>
                    {dual ? (
                      <>
                        <TableCell className="p-1">
                          <LitersInput
                            value={synced.cowMorningLtr ?? 0}
                            onChange={(v) => updateField(row.dateStr, "cowMorningLtr", v)}
                          />
                        </TableCell>
                        <TableCell className="p-1">
                          <LitersInput
                            value={synced.cowEveningLtr ?? 0}
                            onChange={(v) => updateField(row.dateStr, "cowEveningLtr", v)}
                          />
                        </TableCell>
                        <TableCell className="p-1">
                          <LitersInput
                            value={synced.buffaloMorningLtr ?? 0}
                            onChange={(v) => updateField(row.dateStr, "buffaloMorningLtr", v)}
                          />
                        </TableCell>
                        <TableCell className="p-1">
                          <LitersInput
                            value={synced.buffaloEveningLtr ?? 0}
                            onChange={(v) => updateField(row.dateStr, "buffaloEveningLtr", v)}
                          />
                        </TableCell>
                      </>
                    ) : (
                      <>
                        <TableCell className="p-1">
                          <LitersInput
                            value={row.form.morningLtr}
                            onChange={(v) => updateField(row.dateStr, "morningLtr", v)}
                          />
                        </TableCell>
                        <TableCell className="p-1">
                          <LitersInput
                            value={row.form.eveningLtr}
                            onChange={(v) => updateField(row.dateStr, "eveningLtr", v)}
                          />
                        </TableCell>
                      </>
                    )}
                    <TableCell className="text-center text-xs font-medium text-primary p-1 whitespace-nowrap">
                      {formatDecimal(total, language)}L
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {modifiedCount > 0 && (
          <p className="text-xs text-muted-foreground">
            {t("detail.editMonthModified").replace("{count}", String(modifiedCount))}
          </p>
        )}

        <div className="flex gap-2 pt-1 shrink-0">
          <Button type="button" variant="outline" className="flex-1" onClick={() => setOpen(false)}>
            {t("incomeExpense.cancel")}
          </Button>
          <Button type="button" className="flex-1" disabled={isSaving} onClick={handleSave}>
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            {t("detail.editMonthSave")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EditMonthEntriesDialog;
