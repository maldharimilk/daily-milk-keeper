import { useEffect, useState } from "react";
import { Settings2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DAIRY_BRANDS,
  DAIRY_BRAND_DEFAULT_PRICES,
  DairyBrand,
  DairyBrandPriceMap,
  resolveDairyBrandDefaultPrice,
} from "@/lib/dairyBrands";
import { saveDairyBrandDefaultPrices } from "@/lib/storage";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";

type Props = {
  userPrices: DairyBrandPriceMap;
  lastPurchaseByBrand: DairyBrandPriceMap;
  onSaved: (prices: DairyBrandPriceMap) => void;
};

const DairyBrandDefaultPricesDialog = ({
  userPrices,
  lastPurchaseByBrand,
  onSaved,
}: Props) => {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const { t } = useLanguage();
  const { toast } = useToast();

  useEffect(() => {
    if (!open) return;
    const next: Record<string, string> = {};
    for (const brand of DAIRY_BRANDS) {
      next[brand] = resolveDairyBrandDefaultPrice(brand, {
        userPrices,
        lastPurchaseByBrand,
      });
    }
    setDraft(next);
  }, [open, userPrices, lastPurchaseByBrand]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const parsed: Record<string, number> = {};
      for (const brand of DAIRY_BRANDS) {
        const raw = draft[brand]?.trim();
        if (!raw) continue;
        const n = parseFloat(raw);
        if (!Number.isNaN(n) && n > 0) parsed[brand] = n;
      }
      const updated = await saveDairyBrandDefaultPrices(parsed);
      onSaved(updated?.dairyBrandDefaultPrices || parsed);
      toast({
        title: t("incomeExpense.dairyDefaultsSaved"),
        description: t("incomeExpense.dairyDefaultsSavedDesc"),
      });
      setOpen(false);
    } catch (error) {
      console.error("Save dairy defaults error:", error);
      toast({
        title: t("entry.error"),
        description: t("incomeExpense.dairyDefaultsSaveError"),
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="gap-1.5">
          <Settings2 className="h-4 w-4" />
          {t("incomeExpense.dairyDefaultPrices")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("incomeExpense.dairyDefaultPrices")}</DialogTitle>
          <DialogDescription>{t("incomeExpense.dairyDefaultPricesDesc")}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 py-2">
          {DAIRY_BRANDS.map((brand) => {
            const hint = DAIRY_BRAND_DEFAULT_PRICES[brand as DairyBrand];
            return (
              <div key={brand} className="grid grid-cols-[1fr_88px] gap-2 items-center">
                <Label htmlFor={`dairy-default-${brand}`} className="text-sm font-normal">
                  {t(`incomeExpense.brand.${brand}`)}
                </Label>
                <Input
                  id={`dairy-default-${brand}`}
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder={hint != null ? String(hint) : "₹/L"}
                  value={draft[brand] ?? ""}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, [brand]: e.target.value }))
                  }
                />
              </div>
            );
          })}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            {t("incomeExpense.cancel")}
          </Button>
          <Button type="button" onClick={handleSave} disabled={saving}>
            {t("incomeExpense.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default DairyBrandDefaultPricesDialog;
