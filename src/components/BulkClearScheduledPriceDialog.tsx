import { useState } from "react";
import { Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Customer } from "@/types/milk";
import { updateCustomer } from "@/lib/storage";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { isDualMilkCustomer } from "@/lib/dualMilkUtils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface BulkClearScheduledPriceDialogProps {
  customers: Customer[];
  onUpdated: () => void;
}

const hasScheduledIncrease = (c: Customer): boolean =>
  !isDualMilkCustomer(c) &&
  c.scheduledPricePerLtr != null &&
  Boolean(c.scheduledPriceFrom);

const BulkClearScheduledPriceDialog = ({
  customers,
  onUpdated,
}: BulkClearScheduledPriceDialogProps) => {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const { t } = useLanguage();

  const eligible = customers.filter(hasScheduledIncrease);

  const handleConfirm = async () => {
    if (eligible.length === 0) return;

    setSaving(true);
    try {
      for (const c of eligible) {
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
          String(eligible.length)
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

  if (eligible.length === 0) return null;

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Undo2 className="h-4 w-4" />
          <span className="hidden sm:inline">{t("price.bulkClear")}</span>
          <span className="sm:hidden">{t("price.bulkClearShort")}</span>
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("price.bulkClearTitle")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("price.bulkClearDesc").replace("{count}", String(eligible.length))}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={saving}>{t("customers.cancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirm} disabled={saving}>
            {saving ? t("price.saving") : t("price.bulkClearConfirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default BulkClearScheduledPriceDialog;
