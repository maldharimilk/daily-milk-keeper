import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useLanguage } from "@/contexts/LanguageContext";
import { DEFAULT_PRICE_PER_LTR } from "@/lib/milkDefaults";

export interface MilkFieldsState {
  dualMilk: boolean;
  morningLtr: string;
  eveningLtr: string;
  pricePerLtr: string;
  cowMorningLtr: string;
  cowEveningLtr: string;
  cowPricePerLtr: string;
  buffaloMorningLtr: string;
  buffaloEveningLtr: string;
  buffaloPricePerLtr: string;
}

interface CustomerMilkFieldsProps {
  state: MilkFieldsState;
  onChange: (patch: Partial<MilkFieldsState>) => void;
}

const CustomerMilkFields = ({ state, onChange }: CustomerMilkFieldsProps) => {
  const { t } = useLanguage();

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3 rounded-lg border p-3">
        <Checkbox
          id="dualMilk"
          checked={state.dualMilk}
          onCheckedChange={(v) => onChange({ dualMilk: v === true })}
        />
        <div>
          <Label htmlFor="dualMilk" className="cursor-pointer font-medium text-sm">
            {t("customer.dualMilk")}
          </Label>
          <p className="text-xs text-muted-foreground mt-0.5">{t("customer.dualMilkDesc")}</p>
        </div>
      </div>

      {!state.dualMilk ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-2">
            <Label htmlFor="morning">{t("customer.morning")}</Label>
            <Input
              id="morning"
              type="number"
              step="0.5"
              min="0"
              value={state.morningLtr}
              onChange={(e) => onChange({ morningLtr: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="evening">{t("customer.evening")}</Label>
            <Input
              id="evening"
              type="number"
              step="0.5"
              min="0"
              value={state.eveningLtr}
              onChange={(e) => onChange({ eveningLtr: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="price">{t("customer.price")}</Label>
            <Input
              id="price"
              type="number"
              step="1"
              min="0"
              value={state.pricePerLtr}
              onChange={(e) => onChange({ pricePerLtr: e.target.value })}
            />
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-lg border p-3 space-y-3 bg-accent/20">
            <p className="text-sm font-medium">{t("customer.cowMilk")}</p>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">{t("customer.morning")}</Label>
                <Input
                  type="number"
                  step="0.5"
                  min="0"
                  value={state.cowMorningLtr}
                  onChange={(e) => onChange({ cowMorningLtr: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">{t("customer.evening")}</Label>
                <Input
                  type="number"
                  step="0.5"
                  min="0"
                  value={state.cowEveningLtr}
                  onChange={(e) => onChange({ cowEveningLtr: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">{t("customer.price")}</Label>
                <Input
                  type="number"
                  step="1"
                  min="0"
                  value={state.cowPricePerLtr}
                  onChange={(e) => onChange({ cowPricePerLtr: e.target.value })}
                />
              </div>
            </div>
          </div>
          <div className="rounded-lg border p-3 space-y-3 bg-primary/5">
            <p className="text-sm font-medium">{t("customer.buffaloMilk")}</p>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">{t("customer.morning")}</Label>
                <Input
                  type="number"
                  step="0.5"
                  min="0"
                  value={state.buffaloMorningLtr}
                  onChange={(e) => onChange({ buffaloMorningLtr: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">{t("customer.evening")}</Label>
                <Input
                  type="number"
                  step="0.5"
                  min="0"
                  value={state.buffaloEveningLtr}
                  onChange={(e) => onChange({ buffaloEveningLtr: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">{t("customer.price")}</Label>
                <Input
                  type="number"
                  step="1"
                  min="0"
                  value={state.buffaloPricePerLtr}
                  onChange={(e) => onChange({ buffaloPricePerLtr: e.target.value })}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerMilkFields;

export function milkFieldsFromCustomer(customer: import("@/types/milk").Customer): MilkFieldsState {
  const dual = customer.milkMode === "cow_buffalo";
  return {
    dualMilk: dual,
    morningLtr: String(customer.defaultMorningLtr),
    eveningLtr: String(customer.defaultEveningLtr),
    pricePerLtr: String(customer.pricePerLtr || DEFAULT_PRICE_PER_LTR),
    cowMorningLtr: String(customer.cowDefaultMorningLtr ?? customer.defaultMorningLtr ?? 0),
    cowEveningLtr: String(customer.cowDefaultEveningLtr ?? customer.defaultEveningLtr ?? 0),
    cowPricePerLtr: String(customer.cowPricePerLtr ?? customer.pricePerLtr ?? DEFAULT_PRICE_PER_LTR),
    buffaloMorningLtr: String(customer.buffaloDefaultMorningLtr ?? 0),
    buffaloEveningLtr: String(customer.buffaloDefaultEveningLtr ?? 0),
    buffaloPricePerLtr: String(customer.buffaloPricePerLtr ?? 70),
  };
}

export function applyMilkFieldsToCustomer(
  base: import("@/types/milk").Customer,
  fields: MilkFieldsState
): import("@/types/milk").Customer {
  if (!fields.dualMilk) {
    const morning = parseFloat(fields.morningLtr) || 0;
    const evening = parseFloat(fields.eveningLtr) || 0;
    const price = parseFloat(fields.pricePerLtr) || DEFAULT_PRICE_PER_LTR;
    return {
      ...base,
      milkMode: "standard",
      defaultMorningLtr: morning,
      defaultEveningLtr: evening,
      pricePerLtr: price,
      cowDefaultMorningLtr: undefined,
      cowDefaultEveningLtr: undefined,
      cowPricePerLtr: undefined,
      buffaloDefaultMorningLtr: undefined,
      buffaloDefaultEveningLtr: undefined,
      buffaloPricePerLtr: undefined,
    };
  }

  const cowM = parseFloat(fields.cowMorningLtr) || 0;
  const cowE = parseFloat(fields.cowEveningLtr) || 0;
  const bufM = parseFloat(fields.buffaloMorningLtr) || 0;
  const bufE = parseFloat(fields.buffaloEveningLtr) || 0;
  const cowPrice = parseFloat(fields.cowPricePerLtr) || DEFAULT_PRICE_PER_LTR;
  const bufPrice = parseFloat(fields.buffaloPricePerLtr) || 70;

  return {
    ...base,
    milkMode: "cow_buffalo",
    defaultMorningLtr: cowM + bufM,
    defaultEveningLtr: cowE + bufE,
    pricePerLtr: cowPrice,
    cowDefaultMorningLtr: cowM,
    cowDefaultEveningLtr: cowE,
    cowPricePerLtr: cowPrice,
    buffaloDefaultMorningLtr: bufM,
    buffaloDefaultEveningLtr: bufE,
    buffaloPricePerLtr: bufPrice,
  };
}
