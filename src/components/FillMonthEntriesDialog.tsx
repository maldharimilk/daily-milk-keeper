import { useEffect, useMemo, useState } from "react";
import { format, getDaysInMonth, startOfMonth, addDays } from "date-fns";
import { CalendarPlus, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Customer, DailyEntry } from "@/types/milk";
import { saveCustomerMonthEntries, normalizeEntryDateStr } from "@/lib/storage";
import {
  buildDefaultDailyEntry,
  buildDualFormEntry,
  formEntryToDailyEntry,
  isDualMilkCustomer,
  normalizeEntry,
} from "@/lib/dualMilkUtils";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import { translateDayName, translateMonthName } from "@/lib/dayUtils";
import { formatDecimal, formatNumber } from "@/lib/numberUtils";

type MonthDayRow = {
  dateStr: string;
  day: number;
  dayName: string;
  morningLtr: number;
  eveningLtr: number;
  isHoliday: boolean;
  hadExisting: boolean;
};

interface FillMonthEntriesDialogProps {
  customer: Customer;
  year: number;
  month: number;
  existingEntries: DailyEntry[];
  onSaved: () => void;
}

const FillMonthEntriesDialog = ({
  customer,
  year,
  month,
  existingEntries,
  onSaved,
}: FillMonthEntriesDialogProps) => {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<MonthDayRow[]>([]);
  const [fillOnlyEmpty, setFillOnlyEmpty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { t, language } = useLanguage();
  const { toast } = useToast();

  const defaultMorning = customer.isOnVacation
    ? 0
    : isDualMilkCustomer(customer)
      ? (customer.cowDefaultMorningLtr ?? 0) + (customer.buffaloDefaultMorningLtr ?? 0)
      : customer.defaultMorningLtr ?? 0;
  const defaultEvening = customer.isOnVacation
    ? 0
    : isDualMilkCustomer(customer)
      ? (customer.cowDefaultEveningLtr ?? 0) + (customer.buffaloDefaultEveningLtr ?? 0)
      : customer.defaultEveningLtr ?? 0;

  const monthLabel = useMemo(() => {
    const d = new Date(year, month, 1);
    const m = translateMonthName(format(d, "MMMM"), language, true);
    return `${m} ${formatNumber(year, language)}`;
  }, [year, month, language]);

  const initRows = (onlyEmpty: boolean) => {
    const daysInMonth = getDaysInMonth(new Date(year, month));
    const monthStart = startOfMonth(new Date(year, month));
    const next: MonthDayRow[] = [];

    for (let i = 0; i < daysInMonth; i++) {
      const date = addDays(monthStart, i);
      const dateStr = format(date, "yyyy-MM-dd");
      const existing = existingEntries.find(
        (e) => normalizeEntryDateStr(e.date) === dateStr
      );

      if (existing && onlyEmpty) {
        const n = normalizeEntry(existing, customer);
        next.push({
          dateStr,
          day: i + 1,
          dayName: translateDayName(format(date, "EEE"), language),
          morningLtr: n.morningLtr,
          eveningLtr: n.eveningLtr,
          isHoliday: n.totalLtr === 0,
          hadExisting: true,
        });
      } else if (existing && !onlyEmpty) {
        const n = normalizeEntry(existing, customer);
        const isHoliday = n.totalLtr === 0;
        next.push({
          dateStr,
          day: i + 1,
          dayName: translateDayName(format(date, "EEE"), language),
          morningLtr: isHoliday ? 0 : defaultMorning,
          eveningLtr: isHoliday ? 0 : defaultEvening,
          isHoliday,
          hadExisting: true,
        });
      } else {
        next.push({
          dateStr,
          day: i + 1,
          dayName: translateDayName(format(date, "EEE"), language),
          morningLtr: defaultMorning,
          eveningLtr: defaultEvening,
          isHoliday: false,
          hadExisting: false,
        });
      }
    }
    setRows(next);
  };

  useEffect(() => {
    if (open) initRows(fillOnlyEmpty);
  }, [open, customer.id, year, month, existingEntries.length]);

  const applyDefaultToAllDays = () => {
    setFillOnlyEmpty(false);
    initRows(false);
  };

  const toggleHoliday = (dateStr: string) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.dateStr !== dateStr) return r;
        if (r.isHoliday) {
          return {
            ...r,
            isHoliday: false,
            morningLtr: defaultMorning,
            eveningLtr: defaultEvening,
          };
        }
        return { ...r, isHoliday: true, morningLtr: 0, eveningLtr: 0 };
      })
    );
  };

  const rowToEntry = (row: MonthDayRow): DailyEntry => {
    const existing = existingEntries.find(
      (e) => normalizeEntryDateStr(e.date) === row.dateStr
    );
    if (row.isHoliday) {
      if (isDualMilkCustomer(customer)) {
        return formEntryToDailyEntry(
          {
            customerId: customer.id,
            customerName: customer.name,
            milkMode: "cow_buffalo",
            cowMorningLtr: 0,
            cowEveningLtr: 0,
            buffaloMorningLtr: 0,
            buffaloEveningLtr: 0,
            morningLtr: 0,
            eveningLtr: 0,
            isModified: true,
            isOnVacation: false,
          },
          row.dateStr,
          existing
        );
      }
      const base = buildDefaultDailyEntry(customer, row.dateStr, existing);
      return { ...base, morningLtr: 0, eveningLtr: 0, totalLtr: 0 };
    }

    if (isDualMilkCustomer(customer)) {
      return formEntryToDailyEntry(
        {
          customerId: customer.id,
          customerName: customer.name,
          milkMode: "cow_buffalo",
          cowMorningLtr: row.morningLtr,
          cowEveningLtr: row.eveningLtr,
          buffaloMorningLtr: 0,
          buffaloEveningLtr: 0,
          morningLtr: row.morningLtr,
          eveningLtr: row.eveningLtr,
          isModified: true,
          isOnVacation: false,
        },
        row.dateStr,
        existing
      );
    }

    const entry = buildDefaultDailyEntry(customer, row.dateStr, existing);
    return {
      ...entry,
      morningLtr: row.morningLtr,
      eveningLtr: row.eveningLtr,
      totalLtr: row.morningLtr + row.eveningLtr,
    };
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const entryByDate = new Map<string, DailyEntry>();

      if (fillOnlyEmpty) {
        existingEntries.forEach((e) => {
          entryByDate.set(
            normalizeEntryDateStr(e.date),
            normalizeEntry(e, customer)
          );
        });
        for (const row of rows) {
          if (row.hadExisting) continue;
          entryByDate.set(row.dateStr, rowToEntry(row));
        }
      } else {
        for (const row of rows) {
          entryByDate.set(row.dateStr, rowToEntry(row));
        }
      }

      const toSave = Array.from(entryByDate.values());
      await saveCustomerMonthEntries(customer.id, year, month, toSave);

      toast({
        title: t("detail.fillMonthSaved"),
        description: t("detail.fillMonthSavedDesc").replace(
          "{count}",
          String(toSave.length)
        ),
      });
      setOpen(false);
      onSaved();
    } catch (error) {
      console.error("Fill month error:", error);
      toast({
        title: t("entry.error"),
        description: (error as Error)?.message || t("entry.errorDesc"),
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const previewCount = rows.filter((r) => !fillOnlyEmpty || !r.hadExisting).length;
  const holidayCount = rows.filter((r) => r.isHoliday && (!fillOnlyEmpty || !r.hadExisting)).length;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5 h-8 sm:h-9 text-xs sm:text-sm">
          <CalendarPlus className="h-4 w-4" />
          {t("detail.fillMonth")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-[95vw] sm:max-w-lg max-h-[90vh] flex flex-col p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle>{t("detail.fillMonth")}</DialogTitle>
          <DialogDescription>
            {t("detail.fillMonthDesc")} — {monthLabel}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg bg-muted/50 px-3 py-2 text-xs sm:text-sm space-y-1">
          <p>
            {t("entry.morning")}: {formatDecimal(defaultMorning, language)}L · {t("entry.evening")}:{" "}
            {formatDecimal(defaultEvening, language)}L
          </p>
          <p className="text-muted-foreground">{t("detail.fillMonthTapHoliday")}</p>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="w-full"
          onClick={applyDefaultToAllDays}
        >
          {t("detail.fillApplyDefaultAll").replace(
            "{morning}",
            formatDecimal(defaultMorning, language)
          )}
        </Button>

        <div className="flex items-center gap-2">
          <Checkbox
            id="fill-only-empty"
            checked={fillOnlyEmpty}
            onCheckedChange={(v) => {
              const onlyEmpty = v === true;
              setFillOnlyEmpty(onlyEmpty);
              initRows(onlyEmpty);
            }}
          />
          <Label htmlFor="fill-only-empty" className="text-sm cursor-pointer">
            {t("detail.fillOnlyEmptyDays")}
          </Label>
        </div>
        {!fillOnlyEmpty && (
          <p className="text-xs text-amber-700 dark:text-amber-400">
            {t("detail.fillOverwriteHint")}
          </p>
        )}

        <div className="flex-1 overflow-y-auto min-h-0 border rounded-lg p-2">
          <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5">
            {rows.map((row) => (
              <button
                key={row.dateStr}
                type="button"
                onClick={() => toggleHoliday(row.dateStr)}
                className={`rounded-md border px-1 py-2 text-center text-xs transition-colors ${
                  row.isHoliday
                    ? "border-red-300 bg-red-50 text-red-700 dark:bg-red-950/40"
                    : fillOnlyEmpty && row.hadExisting
                      ? "border-primary/30 bg-primary/5"
                      : "border-border hover:bg-accent"
                }`}
                title={`${row.day} ${row.dayName}`}
              >
                <div className="font-semibold">{formatNumber(row.day, language)}</div>
                <div className="text-[10px] opacity-70 truncate">{row.dayName}</div>
                {row.isHoliday ? (
                  <div className="text-[10px] mt-0.5">{t("detail.holidayShort")}</div>
                ) : (
                  <div className="text-[10px] mt-0.5 text-muted-foreground">
                    {formatDecimal(row.morningLtr, language)}/
                    {formatDecimal(row.eveningLtr, language)}
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          {t("detail.fillMonthPreview")
            .replace("{days}", String(previewCount))
            .replace("{holidays}", String(holidayCount))}
        </p>

        <div className="flex gap-2 pt-1">
          <Button type="button" variant="outline" className="flex-1" onClick={() => setOpen(false)}>
            {t("incomeExpense.cancel")}
          </Button>
          <Button type="button" className="flex-1" disabled={isSaving} onClick={handleSave}>
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            {t("detail.fillMonthSave")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default FillMonthEntriesDialog;
