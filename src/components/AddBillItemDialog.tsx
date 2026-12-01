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
import { Plus, Package } from "lucide-react";
import { BillItem } from "@/types/milk";
import { addBillItem } from "@/lib/storage";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatNumber } from "@/lib/numberUtils";

interface AddBillItemDialogProps {
  customerId: string;
  customerName: string;
  defaultDate: string;
  onItemAdded: () => void;
}

const AddBillItemDialog = ({
  customerId,
  customerName,
  defaultDate,
  onItemAdded,
}: AddBillItemDialogProps) => {
  const [open, setOpen] = useState(false);
  const [itemName, setItemName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("kg");
  const [pricePerUnit, setPricePerUnit] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(defaultDate);
  const { toast } = useToast();
  const { t, language } = useLanguage();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsedQuantity = parseFloat(quantity);
    const parsedPrice = parseFloat(pricePerUnit);

    if (!itemName.trim()) {
      toast({
        title: t("billItem.error"),
        description: t("billItem.errorName"),
        variant: "destructive",
      });
      return;
    }

    if (!parsedQuantity || parsedQuantity <= 0) {
      toast({
        title: t("billItem.error"),
        description: t("billItem.errorQuantity"),
        variant: "destructive",
      });
      return;
    }

    if (!parsedPrice || parsedPrice <= 0) {
      toast({
        title: t("billItem.error"),
        description: t("billItem.errorPrice"),
        variant: "destructive",
      });
      return;
    }

    const totalAmount = parsedQuantity * parsedPrice;

    const billItem: BillItem = {
      id: crypto.randomUUID(),
      customerId,
      itemName: itemName.trim(),
      quantity: parsedQuantity,
      unit: unit.trim() || "kg",
      pricePerUnit: parsedPrice,
      totalAmount,
      date,
      note: note.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    try {
      await addBillItem(billItem);
      onItemAdded();

      toast({
        title: t("billItem.success"),
        description: `${itemName} (${formatNumber(parsedQuantity, language)} ${unit}) ${t("billItem.successDesc")} ${customerName}`,
      });
    } catch (error) {
      console.error("Error adding bill item:", error);
      toast({
        title: t("billItem.error") || "Error",
        description: t("billItem.errorDesc") || "Failed to add item. Please try again.",
        variant: "destructive",
      });
    }

    setItemName("");
    setQuantity("");
    setUnit("kg");
    setPricePerUnit("");
    setNote("");
    setDate(defaultDate);
    setOpen(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) setDate(defaultDate);
        setOpen(nextOpen);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Plus className="h-4 w-4" />
          {t("billItem.add")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading text-base sm:text-lg">
            <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground flex-shrink-0">
              <Package className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
            <span className="break-words">{t("billItem.add")}</span>
          </DialogTitle>
          <DialogDescription>
            {t("billItem.addDesc") || "Add an additional item to this customer's bill"}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4 pt-2">
          <div className="rounded-lg bg-muted p-3 sm:p-4">
            <p className="text-xs sm:text-sm text-muted-foreground break-words">{t("billItem.customer")}</p>
            <p className="font-semibold text-sm sm:text-base break-words mt-1">{customerName}</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="bill-item-date" className="text-sm">{t("billing.date")}</Label>
            <Input
              id="bill-item-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="h-10 sm:h-11 text-sm sm:text-base"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="itemName" className="text-sm">{t("billItem.itemName")} {t("common.required")}</Label>
            <Input
              id="itemName"
              type="text"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder={t("billItem.itemNamePlaceholder")}
              className="h-10 sm:h-11 text-base sm:text-lg"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="quantity" className="text-sm">{t("billItem.quantity")} {t("common.required")}</Label>
              <Input
                id="quantity"
                type="number"
                min="0.01"
                step="0.01"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="0"
                className="h-10 sm:h-11 text-base sm:text-lg"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="unit" className="text-sm">{t("billItem.unit")}</Label>
              <Input
                id="unit"
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="kg"
                className="h-10 sm:h-11 text-sm sm:text-base"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="pricePerUnit" className="text-sm">{t("billItem.pricePerUnit")} {t("common.required")}</Label>
            <Input
              id="pricePerUnit"
              type="number"
              min="1"
              step="1"
              value={pricePerUnit}
              onChange={(e) => setPricePerUnit(e.target.value)}
              placeholder={t("billItem.pricePerUnitPlaceholder")}
              className="h-10 sm:h-11 text-base sm:text-lg"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="note" className="text-sm">{t("billItem.note")}</Label>
            <Input
              id="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t("billItem.notePlaceholder")}
              className="h-10 sm:h-11 text-sm sm:text-base"
            />
          </div>

          {quantity && pricePerUnit && parseFloat(quantity) > 0 && parseFloat(pricePerUnit) > 0 && (
            <div className="rounded-lg bg-primary/10 p-3 sm:p-4">
              <p className="text-xs sm:text-sm text-muted-foreground">{t("billItem.total")}</p>
              <p className="font-semibold text-lg sm:text-xl text-primary mt-1">
                ₹{formatNumber(parseFloat(quantity) * parseFloat(pricePerUnit), language)}
              </p>
            </div>
          )}

          <Button type="submit" className="w-full h-10 sm:h-11 mt-2 text-sm sm:text-base">
            {t("billItem.add")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddBillItemDialog;
