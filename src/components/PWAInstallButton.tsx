import { useState, useEffect } from "react";
import { Download, Smartphone, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const PWAInstallButton = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallButton, setShowInstallButton] = useState(true); // Show by default
  const [isInstalled, setIsInstalled] = useState(false);
  const { t } = useLanguage();
  const { toast } = useToast();

  useEffect(() => {
    // Check if app is already installed
    if (window.matchMedia("(display-mode: standalone)").matches || (window.navigator as any).standalone) {
      setIsInstalled(true);
      return;
    }

    // Show button by default (will work with manual install if beforeinstallprompt doesn't fire)
    setShowInstallButton(true);

    // Listen for beforeinstallprompt event (for automatic install)
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      // Fallback for iOS Safari
      if (/iPad|iPhone|iPod/.test(navigator.userAgent)) {
        toast({
          title: t("pwa.install.ios.title"),
          description: t("pwa.install.ios.description"),
        });
      } else {
        toast({
          title: t("pwa.install.manual.title"),
          description: t("pwa.install.manual.description"),
        });
      }
      return;
    }

    // Show the install prompt
    deferredPrompt.prompt();

    // Wait for the user to respond
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === "accepted") {
      setShowInstallButton(false);
      setIsInstalled(true);
    }

    // Clear the deferred prompt
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setShowInstallButton(false);
    setDeferredPrompt(null);
  };

  // Don't show if already installed
  if (isInstalled) {
    return null;
  }

  // Always show the button (even if beforeinstallprompt hasn't fired yet)
  // It will show manual instructions if automatic install isn't available

  return (
    <div className="w-full border rounded-lg p-3 bg-accent/50 space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Smartphone className="h-4 w-4 text-primary" />
          <span className="text-sm font-medium">{t("pwa.install.title")}</span>
        </div>
        <button
          onClick={handleDismiss}
          className="text-muted-foreground hover:text-foreground"
          aria-label="Dismiss"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <p className="text-xs text-muted-foreground">{t("pwa.install.description")}</p>
      <Button
        onClick={handleInstallClick}
        variant="outline"
        size="sm"
        className="w-full h-9 text-xs sm:text-sm"
      >
        <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-2" />
        {t("pwa.install.button")}
      </Button>
    </div>
  );
};

export default PWAInstallButton;
