import { useState } from "react";
import { format, addDays } from "date-fns";
import { Truck, Copy, Check, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { supabase, getCurrentUserMobile } from "@/lib/supabase";
import { saveUser } from "@/lib/storage";
import { supabaseUserService } from "@/lib/supabaseService";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";

interface DeliveryAccessDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const DeliveryAccessDialog = ({ open, onOpenChange }: DeliveryAccessDialogProps) => {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const [fromDate, setFromDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [toDate, setToDate] = useState(format(addDays(new Date(), 2), "yyyy-MM-dd"));
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async () => {
    if (!user) return;

    // Validate dates
    if (fromDate > toDate) {
      toast({
        title: t("delivery.invalidDates") || "Invalid Dates",
        description: t("delivery.invalidDatesDesc") || "From date must be before or equal to To date.",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    try {
      const headerMobile = getCurrentUserMobile();
      if (!headerMobile) {
        throw new Error(
          "Login session not ready. Close this dialog, wait a moment, then try again."
        );
      }

      // Sync profile to Supabase (best effort)
      await saveUser({
        mobile: user.mobile,
        name: user.name,
        email: user.email,
        registeredAt: user.registeredAt || new Date().toISOString(),
        language: user.language || "en",
        subscriptionStatus: user.subscriptionStatus || "inactive",
        subscriptionPlan: user.subscriptionPlan,
        subscriptionExpiry: user.subscriptionExpiry,
        subscriptionStartDate: user.subscriptionStartDate,
        authProvider: user.authProvider,
      });

      // Get/create users.id via RPC (works even when users table RLS blocks direct SELECT)
      const userId = await supabaseUserService.ensureUserIdForDelivery();
      if (!userId) {
        throw new Error(
          "Could not register your account on the server. Run ensure_user_id_for_delivery in FIX_DELIVERY_ACCESS_RLS.sql in Supabase, then try again."
        );
      }

      const token = crypto.randomUUID();

      const { error } = await supabase.from("delivery_access").insert({
        user_id: userId,
        access_token: token,
        valid_from: fromDate,
        valid_to: toDate,
      });

      if (error) {
        if (error.code === "42883") {
          throw new Error(
            "Database setup incomplete. Run FIX_DELIVERY_ACCESS_RLS.sql in Supabase SQL Editor."
          );
        }
        throw error;
      }

      // Generate link
      const baseUrl = window.location.origin;
      const link = `${baseUrl}/delivery/${token}`;
      setGeneratedLink(link);

      toast({
        title: t("delivery.linkGenerated") || "Link Generated",
        description: t("delivery.linkGeneratedDesc") || "Share this link with your delivery boy via WhatsApp.",
      });
    } catch (error: any) {
      console.error("Error generating delivery access:", error);
      toast({
        title: t("delivery.error") || "Error",
        description: error.message || t("delivery.errorGenerateDesc") || "Failed to generate delivery link. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyLink = async () => {
    if (!generatedLink) return;

    try {
      await navigator.clipboard.writeText(generatedLink);
      setCopied(true);
      toast({
        title: t("delivery.linkCopied") || "Link Copied",
        description: t("delivery.linkCopiedDesc") || "Share this link with your delivery boy via WhatsApp.",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast({
        title: t("delivery.copyError") || "Error",
        description: t("delivery.copyErrorDesc") || "Failed to copy link. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleClose = () => {
    setGeneratedLink(null);
    setFromDate(format(new Date(), "yyyy-MM-dd"));
    setToDate(format(addDays(new Date(), 2), "yyyy-MM-dd"));
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5 text-primary" />
            {t("delivery.generateLink") || "Generate Delivery Boy Link"}
          </DialogTitle>
          <DialogDescription>
            {t("delivery.generateLinkDesc") || "Create a temporary access link for your delivery boy. The link will only work for selected dates."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="fromDate" className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              {t("delivery.fromDate") || "From Date"}
            </Label>
            <Input
              id="fromDate"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              min={format(new Date(), "yyyy-MM-dd")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="toDate" className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              {t("delivery.toDate") || "To Date"}
            </Label>
            <Input
              id="toDate"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              min={fromDate}
            />
            <p className="text-xs text-muted-foreground">
              {t("delivery.dateRangeHint") || "Link will work from selected dates. After To Date, the link will expire."}
            </p>
          </div>

          {generatedLink ? (
            <Alert>
              <AlertDescription>
                <div className="space-y-3">
                  <p className="font-medium text-sm">
                    {t("delivery.linkGenerated") || "Link Generated Successfully!"}
                  </p>
                  <div className="flex items-center gap-2">
                    <Input
                      value={generatedLink}
                      readOnly
                      className="flex-1 text-xs font-mono bg-muted"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={handleCopyLink}
                      className="flex-shrink-0"
                    >
                      {copied ? (
                        <Check className="h-4 w-4 text-green-600" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t("delivery.shareWhatsApp") || "Share this link with your delivery boy via WhatsApp. Link expires on "}
                    <span className="font-medium">{format(new Date(toDate), "dd MMM yyyy")}</span>.
                  </p>
                </div>
              </AlertDescription>
            </Alert>
          ) : null}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            {generatedLink ? t("delivery.close") || "Close" : t("delivery.cancel") || "Cancel"}
          </Button>
          {!generatedLink && (
            <Button onClick={handleGenerate} disabled={isGenerating}>
              {isGenerating ? t("delivery.generating") || "Generating..." : t("delivery.generate") || "Generate Link"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default DeliveryAccessDialog;
