import { useState } from "react";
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
import { TrendingUp } from "lucide-react";
import { Customer } from "@/types/milk";
import { updateCustomer } from "@/lib/storage";
import {
  getFirstDayOfNextMonth,
  monthInputToFirstDay,
} from "@/lib/priceUtils";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { format } from "date-fns";
import { isDualMilkCustomer } from "@/lib/dualMilkUtils";

type IncreaseWhen = "next_month" | "pick_month" | "now";

interface BulkPriceIncreaseDialogProps {
  customers: Customer[];
  onUpdated: () => void;
}

const BulkPriceIncreaseDialog = ({
  customers,
  onUpdated,
}: BulkPriceIncreaseDialogProps) => {
  const [open, setOpen] = useState(false);
  const [increaseBy, setIncreaseBy] = useState("2");
  const [when, setWhen] = useState<IncreaseWhen>("next_month");
  const [fromMonth, setFromMonth] = useState(() => {
    const d = new Date();
    return format(new Date(d.getFullYear(), d.getMonth() + 1, 1), "yyyy-MM");
  });
  const [onlyWithoutSchedule, setOnlyWithoutSchedule] = useState(false);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const { t } = useLanguage();

  const eligible = customers.filter((c) => !isDualMilkCustomer(c));
  const targets = onlyWithoutSchedule
    ? eligible.filter((c) => !c.scheduledPricePerLtr || !c.scheduledPriceFrom)
    : eligible;

  const nextMonthDate = getFirstDayOfNextMonth();
  const nextMonthLabel = format(new Date(nextMonthDate + "T12:00:00"), "MMMM yyyy");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const inc = parseFloat(increaseBy);
    if (isNaN(inc) || inc <= 0) {
      toast({
        title: t("price.error"),
        description: t("price.errorInvalid"),
        variant: "destructive",
      });
      return;
    }

    if (targets.length === 0) {
      toast({
        title: t("price.error"),
        description: t("price.bulkNoTargets"),
        variant: "destructive",
      });
      return;
    }

    let effectiveFrom: string | null = nextMonthDate;
    if (when === "now") {
      effectiveFrom = null;
    } else if (when === "pick_month") {
      effectiveFrom = monthInputToFirstDay(fromMonth);
      if (!effectiveFrom) {
        toast({
          title: t("price.error"),
          description: t("price.errorInvalid"),
          variant: "destructive",
        });
        return;
      }
    }

    setSaving(true);
    try {
      for (const c of targets) {
        const base = c.pricePerLtr || 60;
        const newPrice = base + inc;
        if (when === "now") {
          await updateCustomer({
            ...c,
            pricePerLtr: newPrice,
            scheduledPricePerLtr: undefined,
            scheduledPriceFrom: undefined,
          });
        } else {
          await updateCustomer({
            ...c,
            scheduledPricePerLtr: newPrice,
            scheduledPriceFrom: effectiveFrom!,
          });
        }
      }
      onUpdated();
      const dateLabel =
        when === "now"
          ? t("price.bulkNowLabel")
          : when === "next_month"
            ? nextMonthLabel
            : format(new Date(effectiveFrom! + "T12:00:00"), "MMMM yyyy");

      toast({
        title: t("price.bulkSaved"),
        description: t(
          when === "now" ? "price.bulkSavedNowDesc" : "price.bulkSavedDesc"
        )
          .replace("{count}", String(targets.length))
          .replace("{date}", dateLabel)
          .replace("{amount}", String(inc)),
      });
      setOpen(false);
    } catch {
      toast({
        title: t("price.error"),
        description: t("price.errorSave"),
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (eligible.length === 0) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <TrendingUp className="h-4 w-4" />
          {t("price.bulkIncrease")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("price.bulkTitle")}</DialogTitle>
          <DialogDescription>{t("price.bulkSubtitleNew")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>{t("price.increaseBy")}</Label>
            <Input
              type="number"
              min="0.5"
              step="0.5"
              value={increaseBy}
              onChange={(e) => setIncreaseBy(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">{t("price.bulkExample")}</p>
          </div>

          <div className="space-y-2">
            <Label>{t("price.bulkWhen")}</Label>
            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="bulk-when"
                  checked={when === "next_month"}
                  onChange={() => setWhen("next_month")}
                />
                {t("price.bulkWhenNextMonth").replace("{date}", nextMonthLabel)}
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="bulk-when"
                  checked={when === "pick_month"}
                  onChange={() => setWhen("pick_month")}
                />
                {t("price.bulkWhenPickMonth")}
              </label>
              {when === "pick_month" && (
                <Input
                  type="month"
                  value={fromMonth}
                  onChange={(e) => setFromMonth(e.target.value)}
                  className="ml-6"
                />
              )}
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="bulk-when"
                  checked={when === "now"}
                  onChange={() => setWhen("now")}
                />
                {t("price.bulkWhenNow")}
              </label>
            </div>
            <p className="text-xs text-muted-foreground">{t("price.bulkWhenHint")}</p>
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={onlyWithoutSchedule}
              onChange={(e) => setOnlyWithoutSchedule(e.target.checked)}
            />
            {t("price.bulkOnlyUnscheduled")}
          </label>

          <p className="text-xs text-muted-foreground">
            {t("price.bulkTargetCount")
              .replace("{count}", String(targets.length))
              .replace("{total}", String(eligible.length))}
          </p>

          <Button type="submit" disabled={saving || targets.length === 0} className="w-full">
            {saving ? t("price.saving") : t("price.bulkConfirm")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default BulkPriceIncreaseDialog;
