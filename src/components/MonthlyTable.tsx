import type { KeyboardEvent } from "react";
import { Customer, DailyEntry } from "@/types/milk";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { format, getDaysInMonth, startOfMonth, addDays } from "date-fns";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatNumber, formatDecimal } from "@/lib/numberUtils";
import { translateDayName } from "@/lib/dayUtils";
import {
  computeEntryDayAmount,
  isDualMilkCustomer,
  normalizeEntry,
} from "@/lib/dualMilkUtils";
import { normalizeEntryDateStr } from "@/lib/storage";

export type MonthlyDayClick = {
  day: number;
  dateStr: string;
  entry?: DailyEntry;
};

interface MonthlyTableProps {
  entries: DailyEntry[];
  year: number;
  month: number;
  pricePerLtr: number;
  customer?: Customer;
  onDayClick?: (payload: MonthlyDayClick) => void;
}

const MonthlyTable = ({ entries, year, month, pricePerLtr, customer, onDayClick }: MonthlyTableProps) => {
  const { t, language } = useLanguage();
  const dual = customer ? isDualMilkCustomer(customer) : false;
  const daysInMonth = getDaysInMonth(new Date(year, month));
  const firstDay = startOfMonth(new Date(year, month));

  const rowClickProps = (dateStr: string, dayNum: number, entry?: DailyEntry) =>
    onDayClick
      ? {
          role: "button" as const,
          tabIndex: 0,
          className: "cursor-pointer hover:bg-primary/10",
          onClick: () => onDayClick({ day: dayNum, dateStr, entry }),
          onKeyDown: (e: KeyboardEvent) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onDayClick({ day: dayNum, dateStr, entry });
            }
          },
        }
      : {};

  const days = Array.from({ length: daysInMonth }, (_, i) => {
    const date = addDays(firstDay, i);
    const dateStr = format(date, "yyyy-MM-dd");
    // Compare by normalized yyyy-MM-dd to handle entries that store date with time.
    const raw = entries.find((e) => normalizeEntryDateStr(e.date) === dateStr);
    const entry = raw && customer ? normalizeEntry(raw, customer) : raw;
    const dayAbbr = format(date, "EEE");

    if (dual && customer) {
      if (entry) {
        const normalized = normalizeEntry(entry, customer);
        const amount = computeEntryDayAmount(normalized, customer);
        return {
          day: i + 1,
          dateStr,
          dayName: translateDayName(dayAbbr, language),
          cowM: normalized.cowMorningLtr ?? 0,
          cowE: normalized.cowEveningLtr ?? 0,
          bufM: normalized.buffaloMorningLtr ?? 0,
          bufE: normalized.buffaloEveningLtr ?? 0,
          total: normalized.totalLtr,
          amount,
          hasEntry: true,
        };
      }
      return {
        day: i + 1,
        dateStr,
        dayName: translateDayName(dayAbbr, language),
        cowM: 0,
        cowE: 0,
        bufM: 0,
        bufE: 0,
        total: 0,
        amount: 0,
        hasEntry: false,
      };
    }

    const total = entry ? entry.morningLtr + entry.eveningLtr : 0;
    return {
      day: i + 1,
      dateStr,
      dayName: translateDayName(dayAbbr, language),
      morning: entry?.morningLtr ?? "-",
      rawEntry: raw,
      evening: entry?.eveningLtr ?? "-",
      total: entry ? total : "-",
      amount:
        entry && customer
          ? computeEntryDayAmount(entry, customer)
          : entry
            ? total * pricePerLtr
            : "-",
      hasEntry: !!entry,
    };
  });

  if (dual && customer) {
    const totalCowM = entries.reduce((s, e) => s + (normalizeEntry(e, customer).cowMorningLtr ?? 0), 0);
    const totalCowE = entries.reduce((s, e) => s + (normalizeEntry(e, customer).cowEveningLtr ?? 0), 0);
    const totalBufM = entries.reduce((s, e) => s + (normalizeEntry(e, customer).buffaloMorningLtr ?? 0), 0);
    const totalBufE = entries.reduce((s, e) => s + (normalizeEntry(e, customer).buffaloEveningLtr ?? 0), 0);
    const grandTotal = entries.reduce((s, e) => s + e.totalLtr, 0);
    const totalAmount = computeMonthTotal(entries, customer);

    return (
      <div className="rounded-lg border border-border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="text-center text-xs">{t("detail.day")}</TableHead>
              <TableHead className="text-center text-xs">{t("customer.cowMilk")} AM</TableHead>
              <TableHead className="text-center text-xs">{t("customer.cowMilk")} PM</TableHead>
              <TableHead className="text-center text-xs">{t("customer.buffaloMilk")} AM</TableHead>
              <TableHead className="text-center text-xs">{t("customer.buffaloMilk")} PM</TableHead>
              <TableHead className="text-center text-xs">{t("entry.total")}</TableHead>
              <TableHead className="text-center text-xs">{t("detail.totalBill")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {days.map((day) => (
              <TableRow
                key={day.day}
                {...rowClickProps(day.dateStr, day.day, entries.find((e) => e.date === day.dateStr))}
              >
                <TableCell className="text-center text-xs">{formatNumber(day.day, language)} {day.dayName}</TableCell>
                <TableCell className="text-center text-xs">{day.hasEntry ? formatDecimal(day.cowM!, language) : "-"}</TableCell>
                <TableCell className="text-center text-xs">{day.hasEntry ? formatDecimal(day.cowE!, language) : "-"}</TableCell>
                <TableCell className="text-center text-xs">{day.hasEntry ? formatDecimal(day.bufM!, language) : "-"}</TableCell>
                <TableCell className="text-center text-xs">{day.hasEntry ? formatDecimal(day.bufE!, language) : "-"}</TableCell>
                <TableCell className="text-center text-xs text-primary">{day.hasEntry ? formatDecimal(day.total as number, language) : "-"}</TableCell>
                <TableCell className="text-center text-xs text-green-600">{day.hasEntry ? `₹${formatNumber(day.amount as number, language)}` : "-"}</TableCell>
              </TableRow>
            ))}
            <TableRow className="bg-primary/5 font-semibold">
              <TableCell className="text-center text-xs">{t("detail.monthlyRecord")}</TableCell>
              <TableCell className="text-center text-xs">{formatDecimal(totalCowM, language)}</TableCell>
              <TableCell className="text-center text-xs">{formatDecimal(totalCowE, language)}</TableCell>
              <TableCell className="text-center text-xs">{formatDecimal(totalBufM, language)}</TableCell>
              <TableCell className="text-center text-xs">{formatDecimal(totalBufE, language)}</TableCell>
              <TableCell className="text-center text-xs text-primary">{formatDecimal(grandTotal, language)}</TableCell>
              <TableCell className="text-center text-xs text-green-600">₹{formatNumber(totalAmount, language)}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    );
  }

  const totalMorning = entries.reduce((sum, e) => sum + e.morningLtr, 0);
  const totalEvening = entries.reduce((sum, e) => sum + e.eveningLtr, 0);
  const grandTotal = totalMorning + totalEvening;
  const totalAmount =
    customer != null
      ? entries.reduce((s, e) => s + computeEntryDayAmount(e, customer), 0)
      : grandTotal * pricePerLtr;

  return (
    <div className="rounded-lg border border-border overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead className="w-12 sm:w-16 text-center font-semibold text-xs sm:text-sm whitespace-nowrap">{t("detail.day")}</TableHead>
            <TableHead className="w-12 sm:w-16 text-center font-semibold text-xs sm:text-sm whitespace-nowrap">{t("entry.selectedDate")}</TableHead>
            <TableHead className="text-center font-semibold text-xs sm:text-sm whitespace-nowrap">{t("entry.morning")}</TableHead>
            <TableHead className="text-center font-semibold text-xs sm:text-sm whitespace-nowrap">{t("entry.evening")}</TableHead>
            <TableHead className="text-center font-semibold text-primary text-xs sm:text-sm whitespace-nowrap">{t("entry.total")}</TableHead>
            <TableHead className="text-center font-semibold text-green-600 text-xs sm:text-sm whitespace-nowrap">{t("detail.totalBill")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {days.map((day) => (
            <TableRow
              key={day.day}
              className={onDayClick ? "hover:bg-primary/10" : "hover:bg-muted/30"}
              {...rowClickProps(day.dateStr, day.day, day.rawEntry)}
            >
              <TableCell className="text-center font-medium text-xs sm:text-sm">{formatNumber(day.day, language)}</TableCell>
              <TableCell className="text-center text-muted-foreground text-xs sm:text-sm whitespace-nowrap">
                {day.dayName}
              </TableCell>
              <TableCell className="text-center text-xs sm:text-sm whitespace-nowrap">
                {day.morning !== "-" ? `${formatDecimal(day.morning as number, language)}L` : "-"}
              </TableCell>
              <TableCell className="text-center text-xs sm:text-sm whitespace-nowrap">
                {day.evening !== "-" ? `${formatDecimal(day.evening as number, language)}L` : "-"}
              </TableCell>
              <TableCell className="text-center font-medium text-primary text-xs sm:text-sm whitespace-nowrap">
                {day.total !== "-" ? `${formatDecimal(day.total as number, language)}L` : "-"}
              </TableCell>
              <TableCell className="text-center font-medium text-green-600 text-xs sm:text-sm whitespace-nowrap">
                {day.amount !== "-" ? `₹${formatNumber(day.amount as number, language)}` : "-"}
              </TableCell>
            </TableRow>
          ))}
          <TableRow className="bg-primary/5 font-semibold">
            <TableCell colSpan={2} className="text-center text-xs sm:text-sm">
              {t("detail.monthlyRecord")}
            </TableCell>
            <TableCell className="text-center text-xs sm:text-sm whitespace-nowrap">{formatDecimal(totalMorning, language)}L</TableCell>
            <TableCell className="text-center text-xs sm:text-sm whitespace-nowrap">{formatDecimal(totalEvening, language)}L</TableCell>
            <TableCell className="text-center text-primary text-sm sm:text-lg whitespace-nowrap">
              {formatDecimal(grandTotal, language)}L
            </TableCell>
            <TableCell className="text-center text-green-600 text-sm sm:text-lg whitespace-nowrap">
              ₹{formatNumber(totalAmount, language)}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  );
};

function computeMonthTotal(entries: DailyEntry[], customer: Customer): number {
  return entries.reduce((s, e) => s + computeEntryDayAmount(normalizeEntry(e, customer), customer), 0);
}

export default MonthlyTable;
