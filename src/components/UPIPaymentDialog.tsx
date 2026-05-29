import { useState, useEffect } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Copy, Check, QrCode, Smartphone, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatNumber } from "@/lib/numberUtils";

interface UPIPaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  amount: number;
  plan: "monthly" | "yearly";
  onPaymentComplete: (transactionId: string) => void;
}

// Get UPI ID from environment variable or use default
const getUPIId = (): string => {
  return import.meta.env.VITE_UPI_ID || "your-upi@paytm"; // Default - user should set this
};

// Generate UPI payment URL
const generateUPIUrl = (upiId: string, amount: number, merchantName: string = "Maldhari Milk Management"): string => {
  // UPI payment URL format: upi://pay?pa=<UPI_ID>&pn=<MERCHANT_NAME>&am=<AMOUNT>&cu=INR
  const encodedName = encodeURIComponent(merchantName);
  return `upi://pay?pa=${upiId}&pn=${encodedName}&am=${amount.toFixed(2)}&cu=INR`;
};

export const UPIPaymentDialog = ({
  open,
  onOpenChange,
  amount,
  plan,
  onPaymentComplete,
}: UPIPaymentDialogProps) => {
  const [transactionId, setTransactionId] = useState("");
  const [isVerified, setIsVerified] = useState(false);
  const [copied, setCopied] = useState(false);
  const { t, language } = useLanguage();
  const { toast } = useToast();

  const upiId = getUPIId();
  const upiUrl = generateUPIUrl(upiId, amount);
  const formattedAmount = formatNumber(amount, language);

  useEffect(() => {
    if (!open) {
      // Reset when dialog closes
      setTransactionId("");
      setIsVerified(false);
      setCopied(false);
    }
  }, [open]);

  const handleCopyUPI = () => {
    navigator.clipboard.writeText(upiId);
    setCopied(true);
    toast({
      title: t("payment.upi.copied"),
      description: t("payment.upi.copiedDesc"),
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleVerifyPayment = async () => {
    if (!transactionId.trim()) {
      toast({
        title: t("payment.upi.transactionRequired"),
        description: t("payment.upi.transactionRequiredDesc"),
        variant: "destructive",
      });
      return;
    }

    // Verify transaction (for now, auto-approve if transaction ID is entered)
    // In production, you should verify with payment gateway or check your UPI app
    setIsVerified(true);
    
    // Wait a moment then complete payment
    setTimeout(() => {
      onPaymentComplete(transactionId);
      onOpenChange(false);
    }, 1000);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg sm:text-xl">
            <QrCode className="h-5 w-5 flex-shrink-0" />
            <span className="break-words">{t("payment.upi.title")}</span>
          </DialogTitle>
          <DialogDescription className="text-sm">
            {t("payment.upi.subtitle")} ₹{formattedAmount}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 sm:space-y-6 py-2 sm:py-4">
          {/* Amount Display */}
          <div className="rounded-lg bg-primary/10 p-3 sm:p-4 text-center">
            <p className="text-xs sm:text-sm text-muted-foreground mb-1">{t("payment.upi.amount")}</p>
            <p className="text-2xl sm:text-3xl font-bold text-primary break-words">₹{formattedAmount}</p>
            <p className="text-xs text-muted-foreground mt-1 break-words">
              {plan === "monthly" ? t("subscription.monthly") : t("subscription.yearly")}
            </p>
          </div>

          {/* QR Code - Responsive */}
          <div className="flex flex-col items-center space-y-3 sm:space-y-4">
            <div className="rounded-lg border-2 border-primary p-2 sm:p-4 bg-white mx-auto">
              <QRCodeSVG
                value={upiUrl}
                size={180}
                level="H"
                includeMargin={true}
                className="w-[180px] h-[180px] sm:w-[200px] sm:h-[200px] max-w-full max-h-full"
              />
            </div>
            <p className="text-xs text-center text-muted-foreground px-2 break-words">
              {t("payment.upi.scanQR")}
            </p>
          </div>

          {/* UPI ID */}
          <div className="space-y-2">
            <Label className="text-sm">{t("payment.upi.upiId")}</Label>
            <div className="flex items-center gap-2">
              <Input
                value={upiId}
                readOnly
                className="font-mono text-xs sm:text-sm flex-1 min-w-0"
              />
              <Button
                variant="outline"
                size="icon"
                onClick={handleCopyUPI}
                className="flex-shrink-0 h-10 w-10"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-green-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground break-words">
              {t("payment.upi.copyUPI")}
            </p>
          </div>

          {/* Transaction ID Input */}
          <div className="space-y-2">
            <Label htmlFor="transactionId" className="text-sm">
              {t("payment.upi.transactionId")} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="transactionId"
              placeholder={t("payment.upi.transactionIdPlaceholder")}
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value.toUpperCase())}
              disabled={isVerified}
              className="h-10 sm:h-11 text-sm"
            />
            <p className="text-xs text-muted-foreground break-words">
              {t("payment.upi.transactionIdDesc")}
            </p>
          </div>

          {/* Steps */}
          <div className="rounded-lg bg-muted p-3 sm:p-4 space-y-2">
            <p className="text-xs sm:text-sm font-semibold mb-2 break-words">{t("payment.upi.steps")}:</p>
            <ol className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm text-muted-foreground list-decimal list-inside break-words">
              <li>{t("payment.upi.step1")}</li>
              <li>{t("payment.upi.step2")}</li>
              <li>{t("payment.upi.step3")}</li>
              <li>{t("payment.upi.step4")}</li>
            </ol>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isVerified}
              className="flex-1 h-10 sm:h-11 text-sm sm:text-base"
            >
              <X className="h-4 w-4 mr-2 flex-shrink-0" />
              <span className="truncate">{t("payment.upi.cancel")}</span>
            </Button>
            <Button
              onClick={handleVerifyPayment}
              disabled={isVerified || !transactionId.trim()}
              className="flex-1 h-10 sm:h-11 text-sm sm:text-base"
            >
              {isVerified ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin flex-shrink-0" />
                  <span className="truncate">{t("payment.upi.verifying")}</span>
                </>
              ) : (
                <>
                  <Smartphone className="h-4 w-4 mr-2 flex-shrink-0" />
                  <span className="truncate">{t("payment.upi.verify")}</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
