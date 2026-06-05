import { useState, useEffect } from "react";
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
import { Undo2 } from "lucide-react";
import { Customer } from "@/types/milk";
import { updateCustomer } from "@/lib/storage";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { isDualMilkCustomer } from "@/lib/dualMilkUtils";

interface BulkClearScheduledPriceDialogProps {
  customers: Customer[];
  onUpdated: () => void;
}

const isStandardCustomer = (c: Customer): boolean => !isDualMilkCustomer(c);

const hasScheduledIncrease = (c: Customer): boolean => {
  if (!isStandardCustomer(c)) return false;
  if (c.scheduledPricePerLtr == null) return false;
  if (c.scheduledPriceFrom) return true;
  return c.scheduledPricePerLtr > (c.pricePerLtr || 60);
};

const BulkClearScheduledPriceDialog = ({
  customers,
  onUpdated,
}: BulkClearScheduledPriceDialogProps) => {
  const [open, setOpen] = useState(false);
  const [decreaseBy, setDecreaseBy] = useState("2");
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const { t } = useLanguage();

  const standard = customers.filter(isStandardCustomer);
  const scheduled = standard.filter(hasScheduledIncrease);

  useEffect(() => {
    if (open) onUpdated();
  }, [open]);

  const handleClearSchedule = async () => {
    if (scheduled.length === 0) return;

    setSaving(true);
    try {
      for (const c of scheduled) {
        await updateCustomer({
          ...c,
          scheduledPricePerLtr: undefined,
          scheduledPriceFrom: undefined,
        });
      }
      onUpdated();
      toast({
        title: t("price.bulkClearSaved"),
        description: t("price.bulkClearSavedDesc").replace(
          "{count}",
          String(scheduled.length)
        ),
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

  const handleDecreaseAll = async (e: React.FormEvent) => {
    e.preventDefault();
    const dec = parseFloat(decreaseBy);
    if (isNaN(dec) || dec <= 0) {
      toast({
        title: t("price.error"),
        description: t("price.errorInvalid"),
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      for (const c of standard) {
        const base = c.pricePerLtr || 60;
        const newPrice = Math.max(1, base - dec);
        await updateCustomer({
          ...c,
          pricePerLtr: newPrice,
          scheduledPricePerLtr: undefined,
          scheduledPriceFrom: undefined,
        });
      }
      onUpdated();
      toast({
        title: t("price.bulkDecreaseSaved"),
        description: t("price.bulkDecreaseSavedDesc")
          .replace("{count}", String(standard.length))
          .replace("{amount}", String(dec)),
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

  if (standard.length === 0) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2 shrink-0">
          <Undo2 className="h-4 w-4" />
          {t("price.bulkClear")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("price.bulkUndoTitle")}</DialogTitle>
          <DialogDescription>{t("price.bulkUndoSubtitle")}</DialogDescription>
        </DialogHeader>

        {scheduled.length > 0 ? (
          <div className="space-y-4">
            <p className="text-sm">
              {t("price.bulkClearDesc").replace("{count}", String(scheduled.length))}
            </p>
            <Button
              type="button"
              className="w-full"
              disabled={saving}
              onClick={handleClearSchedule}
            >
              {saving ? t("price.saving") : t("price.bulkClearConfirm")}
            </Button>
          </div>
        ) : (
          <form onSubmit={handleDecreaseAll} className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {t("price.bulkDecreaseDesc").replace("{count}", String(standard.length))}
            </p>
            <div className="space-y-2">
              <Label>{t("price.decreaseBy")}</Label>
              <Input
                type="number"
                min="0.5"
                step="0.5"
                value={decreaseBy}
                onChange={(e) => setDecreaseBy(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">{t("price.bulkDecreaseExample")}</p>
            </div>
            <Button type="submit" disabled={saving} className="w-full">
              {saving ? t("price.saving") : t("price.bulkDecreaseConfirm")}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default BulkClearScheduledPriceDialog;
