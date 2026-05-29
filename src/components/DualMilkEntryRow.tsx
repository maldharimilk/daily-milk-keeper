import { useState, useEffect } from "react";
import { DailyEntryForm } from "@/types/milk";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { User } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatDecimal } from "@/lib/numberUtils";
import { Link } from "react-router-dom";
import { DailyEntryField, syncFormEntryTotals } from "@/lib/dualMilkUtils";

interface DualMilkEntryRowProps {
  entry: DailyEntryForm;
  onUpdate: (customerId: string, field: DailyEntryField, value: number) => void;
  showMorning?: boolean;
  showEvening?: boolean;
}

const MilkQtyInput = ({
  value,
  onChange,
  placeholder,
}: {
  value: number;
  onChange: (n: number) => void;
  placeholder: string;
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
      placeholder={placeholder}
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
      className="h-9 text-center text-sm"
    />
  );
};

const DualMilkEntryRow = ({
  entry,
  onUpdate,
  showMorning = true,
  showEvening = true,
}: DualMilkEntryRowProps) => {
  const { t, language } = useLanguage();
  const synced = syncFormEntryTotals(entry);
  const total =
    (showMorning ? synced.morningLtr ?? 0 : 0) +
    (showEvening ? synced.eveningLtr ?? 0 : 0);

  const setField = (field: DailyEntryField, value: number) => {
    onUpdate(entry.customerId, field, value);
  };

  return (
    <div
      className={`rounded-lg border p-3 sm:p-4 space-y-3 ${
        entry.isModified ? "border-primary/30 bg-accent/30" : "border-border bg-card"
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary">
          <User className="h-4 w-4 text-muted-foreground" />
        </div>
        <Link
          to={`/customer/${entry.customerId}`}
          className="truncate font-medium text-sm sm:text-base hover:text-primary underline-offset-2 hover:underline"
        >
          {entry.customerName}
        </Link>
        {entry.isOnVacation && (
          <Badge variant="secondary" className="text-xs">
            🏖️ {t("entry.onVacation")}
          </Badge>
        )}
        <span className="ml-auto text-sm font-semibold text-primary whitespace-nowrap">
          {formatDecimal(total, language)}L
        </span>
      </div>

      <div className="grid gap-2 text-xs">
        <div
          className={`grid gap-2 items-center ${
            showMorning && showEvening
              ? "grid-cols-[4.5rem_1fr_1fr]"
              : "grid-cols-[4.5rem_1fr]"
          }`}
        >
          <span className="font-medium text-muted-foreground">{t("customer.cowMilk")}</span>
          {showMorning && (
            <MilkQtyInput
              value={entry.cowMorningLtr ?? 0}
              onChange={(n) => setField("cowMorningLtr", n)}
              placeholder="AM"
            />
          )}
          {showEvening && (
            <MilkQtyInput
              value={entry.cowEveningLtr ?? 0}
              onChange={(n) => setField("cowEveningLtr", n)}
              placeholder="PM"
            />
          )}
        </div>
        <div
          className={`grid gap-2 items-center ${
            showMorning && showEvening
              ? "grid-cols-[4.5rem_1fr_1fr]"
              : "grid-cols-[4.5rem_1fr]"
          }`}
        >
          <span className="font-medium text-muted-foreground">{t("customer.buffaloMilk")}</span>
          {showMorning && (
            <MilkQtyInput
              value={entry.buffaloMorningLtr ?? 0}
              onChange={(n) => setField("buffaloMorningLtr", n)}
              placeholder="AM"
            />
          )}
          {showEvening && (
            <MilkQtyInput
              value={entry.buffaloEveningLtr ?? 0}
              onChange={(n) => setField("buffaloEveningLtr", n)}
              placeholder="PM"
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default DualMilkEntryRow;
