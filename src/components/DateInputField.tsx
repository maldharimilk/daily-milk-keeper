import { useState } from "react";
import { addDays, format } from "date-fns";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { formatDateDDMMYYYY, parseLocalDate } from "@/lib/dateDisplay";

type DateInputFieldProps = {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  required?: boolean;
  id?: string;
};

/** Date picker with dd/MM/yyyy display and a full-month calendar to pick a day. */
const DateInputField = ({
  value,
  onChange,
  className,
  required,
  id,
}: DateInputFieldProps) => {
  const [open, setOpen] = useState(false);
  const selected = parseLocalDate(value);

  const shiftDays = (delta: number) => {
    const next = addDays(selected, delta);
    onChange(format(next, "yyyy-MM-dd"));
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

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            id={id}
            className={cn(
              "flex h-10 min-w-0 flex-1 items-center justify-center gap-2 rounded-md border border-input bg-background px-3 text-sm font-medium sm:h-11 sm:text-base",
              "hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            )}
          >
            <CalendarIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="tabular-nums">{formatDateDDMMYYYY(value)}</span>
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="center">
          <Calendar
            mode="single"
            selected={selected}
            onSelect={(date) => {
              if (!date) return;
              onChange(format(date, "yyyy-MM-dd"));
              setOpen(false);
            }}
            initialFocus
          />
        </PopoverContent>
      </Popover>

      {required && (
        <input
          type="date"
          value={value}
          required
          readOnly
          tabIndex={-1}
          className="sr-only"
          aria-hidden
        />
      )}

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
