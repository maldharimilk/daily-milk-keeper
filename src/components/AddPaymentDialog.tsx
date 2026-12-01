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
import { IndianRupee, Plus } from "lucide-react";
import { Payment } from "@/types/milk";
import { addPayment } from "@/lib/storage";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatNumber } from "@/lib/numberUtils";

interface AddPaymentDialogProps {
  customerId: string;
  customerName: string;
  remainingAmount: number;
  defaultDate: string;
  onPaymentAdded: () => void;
}

const AddPaymentDialog = ({
  customerId,
  customerName,
  remainingAmount,
  defaultDate,
  onPaymentAdded,
}: AddPaymentDialogProps) => {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(defaultDate);
  const { toast } = useToast();
  const { t, language } = useLanguage();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsedAmount = parseFloat(amount);
    if (!parsedAmount || parsedAmount <= 0) {
      toast({
        title: t("payment.error"),
        description: t("payment.errorAmount"),
        variant: "destructive",
      });
      return;
    }

    const payment: Payment = {
      id: crypto.randomUUID(),
      customerId,
      amount: parsedAmount,
      date,
      note: note.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    try {
      await addPayment(payment);
      onPaymentAdded();

      toast({
        title: t("payment.success"),
        description: `₹${formatNumber(parsedAmount, language)} ${t("payment.successDesc")} ${customerName}`,
      });
    } catch (error) {
      console.error("Error adding payment:", error);
      toast({
        title: t("payment.error") || "Error",
        description: t("payment.errorDesc") || "Failed to add payment. Please try again.",
        variant: "destructive",
      });
    }

    setAmount("");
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
        <Button className="gap-2 bg-green-600 hover:bg-green-700">
          <Plus className="h-4 w-4" />
          {t("payment.add")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading text-base sm:text-lg">
            <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-green-600 text-white flex-shrink-0">
              <IndianRupee className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
            <span className="break-words">{t("payment.add")}</span>
          </DialogTitle>
          <DialogDescription>
            {t("payment.addDesc") || "Add a payment record for this customer"}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4 pt-2">
          <div className="rounded-lg bg-muted p-3 sm:p-4">
            <p className="text-xs sm:text-sm text-muted-foreground break-words">{t("payment.customer")}</p>
            <p className="font-semibold text-sm sm:text-base break-words mt-1">{customerName}</p>
            {remainingAmount > 0 && (
              <p className="text-xs sm:text-sm text-red-500 mt-1 break-words">
                {t("payment.pending")}: ₹{formatNumber(remainingAmount, language)}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="payment-date" className="text-sm">{t("billing.date")}</Label>
            <Input
              id="payment-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="h-10 sm:h-11 text-sm sm:text-base"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount" className="text-sm">{t("payment.amount")} {t("common.required")}</Label>
            <Input
              id="amount"
              type="number"
              min="1"
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={t("payment.amountPlaceholder")}
              className="h-10 sm:h-11 text-base sm:text-lg"
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="note" className="text-sm">{t("payment.note")}</Label>
            <Input
              id="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t("payment.notePlaceholder")}
              className="h-10 sm:h-11 text-sm sm:text-base"
            />
          </div>

          <Button type="submit" className="w-full h-10 sm:h-11 mt-2 bg-green-600 hover:bg-green-700 text-sm sm:text-base">
            {t("payment.add")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddPaymentDialog;