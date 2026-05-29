import { useState, useEffect } from "react";
import { DailyEntryForm } from "@/types/milk";
import { DailyEntryField } from "@/lib/dualMilkUtils";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { User } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatNumber, formatDecimal } from "@/lib/numberUtils";
import { Link } from "react-router-dom";

interface DailyEntryRowProps {
  entry: DailyEntryForm;
  onUpdate: (customerId: string, field: DailyEntryField, value: number) => void;
  showMorning?: boolean;
  showEvening?: boolean;
}

const DailyEntryRow = ({
  entry,
  onUpdate,
  showMorning = true,
  showEvening = true,
}: DailyEntryRowProps) => {
  const { t, language } = useLanguage();
  const total =
    (showMorning ? entry.morningLtr : 0) + (showEvening ? entry.eveningLtr : 0);
  
  // Local state to track input values while typing (allows "0.", "0.5", etc.)
  const [morningInput, setMorningInput] = useState<string>(entry.morningLtr === 0 ? "0" : String(entry.morningLtr));
  const [eveningInput, setEveningInput] = useState<string>(entry.eveningLtr === 0 ? "0" : String(entry.eveningLtr));
  
  // Sync local state when entry changes from outside
  useEffect(() => {
    setMorningInput(entry.morningLtr === 0 ? "0" : String(entry.morningLtr));
  }, [entry.morningLtr]);
  
  useEffect(() => {
    setEveningInput(entry.eveningLtr === 0 ? "0" : String(entry.eveningLtr));
  }, [entry.eveningLtr]);

  return (
    <div
      className={`flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 rounded-lg border p-3 sm:p-4 transition-all ${
        entry.isModified
          ? "border-primary/30 bg-accent/30"
          : "border-border bg-card"
      }`}
    >
      <div className="flex items-center gap-3 flex-1 min-w-0 w-full sm:w-auto">
        <div className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full bg-secondary">
          <User className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />
        </div>
        <div className="min-w-0 flex-1 flex items-center gap-2">
          <Link
            to={`/customer/${entry.customerId}`}
            className="truncate font-medium text-sm sm:text-base text-foreground hover:text-primary transition-colors cursor-pointer underline-offset-2 hover:underline"
          >
            {entry.customerName}
          </Link>
          {entry.isOnVacation && (
            <Badge variant="secondary" className="text-xs flex-shrink-0">
              🏖️ {t("entry.onVacation") || "On Vacation"}
            </Badge>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto justify-between sm:justify-start">
        {showMorning && (
        <div className="flex-1 sm:flex-initial sm:w-20">
          <Input
            type="text"
            inputMode="decimal"
            value={morningInput}
            onChange={(e) => {
              let val = e.target.value.trim();
              
              // Allow empty, single "0", or valid decimal numbers (including "0.", "0.5", etc.)
              // Regex: allows digits, optional single decimal point, optional digits after decimal
              if (val === "" || val === "0" || /^\d*\.?\d*$/.test(val)) {
                // Remove leading zeros (except for "0" or "0." or "0.5" etc)
                if (val.length > 1 && val.startsWith("0") && val[1] !== ".") {
                  val = val.replace(/^0+/, "");
                  if (val === "") val = "0";
                }
                
                // Update local state immediately for smooth typing
                setMorningInput(val);
                
                // Update parent state with parsed value (allows intermediate states like "0.")
                if (val === "" || val === ".") {
                  onUpdate(entry.customerId, "morningLtr", 0);
                } else if (val.endsWith(".")) {
                  // Allow "0." or "1." while typing
                  const numPart = val.slice(0, -1);
                  const numVal = numPart === "" ? 0 : parseFloat(numPart);
                  if (!isNaN(numVal) && numVal >= 0) {
                    onUpdate(entry.customerId, "morningLtr", numVal);
                  }
                } else {
                  const numVal = parseFloat(val);
                  if (!isNaN(numVal) && numVal >= 0) {
                    onUpdate(entry.customerId, "morningLtr", numVal);
                  }
                }
              }
            }}
            onBlur={(e) => {
              const val = e.target.value.trim();
              if (val === "" || val === "." || isNaN(parseFloat(val)) || parseFloat(val) < 0) {
                setMorningInput("0");
                onUpdate(entry.customerId, "morningLtr", 0);
              } else {
                const numVal = parseFloat(val);
                setMorningInput(numVal === 0 ? "0" : String(numVal));
                onUpdate(entry.customerId, "morningLtr", numVal);
              }
            }}
            className="h-9 sm:h-10 text-center text-sm sm:text-base"
            placeholder="AM"
          />
          <p className="mt-1 text-center text-xs text-muted-foreground hidden sm:block">{t("entry.morning")}</p>
        </div>
        )}

        {showEvening && (
        <div className="flex-1 sm:flex-initial sm:w-20">
          <Input
            type="text"
            inputMode="decimal"
            value={eveningInput}
            onChange={(e) => {
              let val = e.target.value.trim();
              
              // Allow empty, single "0", or valid decimal numbers (including "0.", "0.5", etc.)
              // Regex: allows digits, optional single decimal point, optional digits after decimal
              if (val === "" || val === "0" || /^\d*\.?\d*$/.test(val)) {
                // Remove leading zeros (except for "0" or "0." or "0.5" etc)
                if (val.length > 1 && val.startsWith("0") && val[1] !== ".") {
                  val = val.replace(/^0+/, "");
                  if (val === "") val = "0";
                }
                
                // Update local state immediately for smooth typing
                setEveningInput(val);
                
                // Update parent state with parsed value (allows intermediate states like "0.")
                if (val === "" || val === ".") {
                  onUpdate(entry.customerId, "eveningLtr", 0);
                } else if (val.endsWith(".")) {
                  // Allow "0." or "1." while typing
                  const numPart = val.slice(0, -1);
                  const numVal = numPart === "" ? 0 : parseFloat(numPart);
                  if (!isNaN(numVal) && numVal >= 0) {
                    onUpdate(entry.customerId, "eveningLtr", numVal);
                  }
                } else {
                  const numVal = parseFloat(val);
                  if (!isNaN(numVal) && numVal >= 0) {
                    onUpdate(entry.customerId, "eveningLtr", numVal);
                  }
                }
              }
            }}
            onBlur={(e) => {
              const val = e.target.value.trim();
              if (val === "" || val === "." || isNaN(parseFloat(val)) || parseFloat(val) < 0) {
                setEveningInput("0");
                onUpdate(entry.customerId, "eveningLtr", 0);
              } else {
                const numVal = parseFloat(val);
                setEveningInput(numVal === 0 ? "0" : String(numVal));
                onUpdate(entry.customerId, "eveningLtr", numVal);
              }
            }}
            className="h-9 sm:h-10 text-center text-sm sm:text-base"
            placeholder="PM"
          />
          <p className="mt-1 text-center text-xs text-muted-foreground hidden sm:block">{t("entry.evening")}</p>
        </div>
        )}

        <div className="w-auto sm:w-16 text-center flex-shrink-0">
          <p className="text-base sm:text-lg font-semibold text-primary whitespace-nowrap">{formatDecimal(total, language)}L</p>
          <p className="text-xs text-muted-foreground hidden sm:block">{t("entry.total")}</p>
        </div>
      </div>
    </div>
  );
};

export default DailyEntryRow;
