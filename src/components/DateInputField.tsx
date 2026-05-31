import { useRef } from "react";
import { addDays, format } from "date-fns";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatDateDDMMYYYY, parseLocalDate } from "@/lib/dateDisplay";

type DateInputFieldProps = {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  required?: boolean;
  id?: string;
};

/** Date picker with dd/MM/yyyy display (avoids US MM/dd/yyyy in native input). */
const DateInputField = ({
  value,
  onChange,
  className,
  required,
  id,
}: DateInputFieldProps) => {
  const hiddenRef = useRef<HTMLInputElement>(null);

  const shiftDays = (delta: number) => {
    const next = addDays(parseLocalDate(value), delta);
    onChange(format(next, "yyyy-MM-dd"));
  };

  const openPicker = () => {
    const el = hiddenRef.current;
    if (!el) return;
    try {
      el.showPicker?.();
    } catch {
      el.focus();
      el.click();
    }
  };

  return (
    <div className={cn("flex items-center gap-1.5 sm:gap-2", className)}>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="h-10 w-10 shrink-0 sm:h-11 sm:w-11"
        onClick={() => shiftDays(-1)}
        aria-label="Previous day"
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>

      <button
        type="button"
        onClick={openPicker}
        className={cn(
          "flex h-10 min-w-0 flex-1 items-center justify-center gap-2 rounded-md border border-input bg-background px-3 text-sm font-medium sm:h-11 sm:text-base",
          "hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        )}
      >
        <Calendar className="h-4 w-4 shrink-0 text-muted-foreground" />
        <span className="tabular-nums">{formatDateDDMMYYYY(value)}</span>
      </button>

      <input
        ref={hiddenRef}
        id={id}
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
      />

      <Button
        type="button"
        variant="outline"
        size="icon"
        className="h-10 w-10 shrink-0 sm:h-11 sm:w-11"
        onClick={() => shiftDays(1)}
        aria-label="Next day"
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
};

export default DateInputField;
