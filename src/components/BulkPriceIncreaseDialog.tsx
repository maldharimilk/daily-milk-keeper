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
import { getFirstDayOfNextMonth } from "@/lib/priceUtils";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { format } from "date-fns";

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
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const { t } = useLanguage();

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

    setSaving(true);
    try {
      for (const c of customers) {
        const base = c.pricePerLtr || 60;
        await updateCustomer({
          ...c,
          scheduledPricePerLtr: base + inc,
          scheduledPriceFrom: nextMonthDate,
        });
      }
      onUpdated();
      toast({
        title: t("price.bulkSaved"),
        description: t("price.bulkSavedDesc")
          .replace("{count}", String(customers.length))
          .replace("{date}", nextMonthLabel)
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

  if (customers.length === 0) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <TrendingUp className="h-4 w-4" />
          {t("price.bulkIncrease")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("price.bulkTitle")}</DialogTitle>
          <DialogDescription>
            {t("price.bulkSubtitle")
              .replace("{count}", String(customers.length))
              .replace("{date}", nextMonthLabel)}
          </DialogDescription>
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
          <Button type="submit" disabled={saving} className="w-full">
            {saving ? t("price.saving") : t("price.bulkConfirm")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default BulkPriceIncreaseDialog;
