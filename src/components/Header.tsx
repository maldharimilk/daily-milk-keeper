import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import { Milk, Users, CalendarDays, LogOut, Phone, Receipt, Mail, Crown, CheckCircle2, XCircle, Clock, BarChart3, Wallet, Shield, Settings, Truck, Upload, Trash2, Loader2 } from "lucide-react";
import DeliveryAccessDialog from "@/components/DeliveryAccessDialog";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { getUser, getUserAsync, saveUser, saveUserAsync } from "@/lib/storage";
import { readAndCompressQrImage } from "@/lib/upiQrImageUtils";
import { useToast } from "@/hooks/use-toast";

const Header = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, isAdmin, login: authLogin } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [deliveryDialogOpen, setDeliveryDialogOpen] = useState(false);
  const [businessName, setBusinessName] = useState(user?.businessName || "");
  const [upiId, setUpiId] = useState(user?.upiId || "");
  const [upiQrImage, setUpiQrImage] = useState<string | undefined>(user?.upiQrImage);
  const [qrUploading, setQrUploading] = useState(false);
  const qrInputRef = useRef<HTMLInputElement>(null);

  const navItems = [
    { path: "/dashboard", label: t("header.dailyEntry"), icon: CalendarDays },
    { path: "/customers", label: t("header.customers"), icon: Users },
    { path: "/billing", label: t("header.billing"), icon: Receipt },
    { path: "/income-expense", label: t("header.incomeExpense"), icon: Wallet },
    // Only show Admin link to owner
    ...(isAdmin ? [{ path: "/admin", label: "Admin", icon: BarChart3 }] : []),
  ];

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  // Update business name and UPI ID when user changes
  useEffect(() => {
    if (user?.businessName) {
      setBusinessName(user.businessName);
    } else {
      setBusinessName("");
    }
    if (user?.upiId) {
      setUpiId(user.upiId);
    } else {
      setUpiId("");
    }
    setUpiQrImage(user?.upiQrImage);
  }, [user?.businessName, user?.upiId, user?.upiQrImage]);

  // Reload user data from Supabase when settings dialog opens to ensure latest data
  useEffect(() => {
    if (settingsOpen && user) {
      const reloadUserData = async () => {
        try {
          const { getUserAsync } = await import("@/lib/storage");
          const latestUser = await getUserAsync();
          if (latestUser) {
            setBusinessName(latestUser.businessName || "");
            setUpiId(latestUser.upiId || "");
            setUpiQrImage(latestUser.upiQrImage);
          }
        } catch (error) {
          console.error("Error reloading user data for settings:", error);
        }
      };
      reloadUserData();
    }
  }, [settingsOpen, user]);

  const handleQrFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setQrUploading(true);
    try {
      const compressed = await readAndCompressQrImage(file);
      setUpiQrImage(compressed);
      toast({
        title: t("settings.qrUploaded"),
        description: t("settings.qrUploadedDesc"),
      });
    } catch (error) {
      toast({
        title: t("settings.qrUploadError"),
        description: (error as Error).message || t("settings.qrUploadErrorDesc"),
        variant: "destructive",
      });
    } finally {
      setQrUploading(false);
    }
  };

  const handleSaveSettings = async () => {
    if (!user) return;
    
    try {
      const updatedUser = {
        ...user,
        businessName: businessName.trim() || undefined,
        upiId: upiId.trim() || undefined,
        upiQrImage: upiQrImage || undefined,
      };
      
      await saveUserAsync(updatedUser);
      
      await authLogin(updatedUser.mobile, updatedUser.name, updatedUser.language, updatedUser.email);
      
      toast({
        title: t("settings.saved"),
        description: t("settings.savedDesc"),
      });
      
      setSettingsOpen(false);
    } catch (error: any) {
      // This should rarely happen now since saveUserAsync doesn't throw
      // But keep it for safety
      console.error("Error saving settings:", error);
      toast({
        title: t("settings.savedLocal"),
        description: t("settings.savedLocalDesc"),
        variant: "default",
      });
      // Still close the dialog and update local state
      setSettingsOpen(false);
    }
  };

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <div className="container flex h-14 sm:h-16 items-center justify-between px-2 sm:px-4">
        <Link to={user ? "/dashboard" : "/"} className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1 sm:flex-initial">
          <div className="flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-soft flex-shrink-0">
            <Milk className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <span className="font-heading text-base sm:text-xl font-bold text-foreground truncate">
            <span className="hidden xs:inline">Maldhari Milk Management</span>
            <span className="xs:hidden">Maldhari</span>
          </span>
        </Link>

        <div className="flex items-center gap-1 sm:gap-4 flex-shrink-0">
          {user && (
            <Button
              variant="outline"
              onClick={() => setDeliveryDialogOpen(true)}
              className="flex items-center gap-1 sm:gap-2 h-8 sm:h-10 px-2 sm:px-3 text-xs sm:text-sm"
              title={t("header.deliveryBoy") || "Delivery Boy"}
            >
              <Truck className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
              <span className="hidden sm:inline">{t("header.deliveryBoy") || "Delivery Boy"}</span>
            </Button>
          )}
          <nav className="flex items-center gap-0.5 sm:gap-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-1 sm:gap-2 rounded-lg px-2 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium transition-all ${
                    isActive
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                  title={item.label}
                >
                  <item.icon className="h-4 w-4 flex-shrink-0" />
                  <span className="hidden sm:inline">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {user && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="flex items-center gap-1 sm:gap-2 h-8 sm:h-10 px-2 sm:px-3 text-xs sm:text-sm">
                  {user.email ? (
                    <Mail className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                  ) : (
                    <Phone className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                  )}
                  <span className="hidden sm:inline truncate max-w-[120px]">
                    {user.email || user.mobile}
                  </span>
                  {user.subscriptionStatus === "active" && (
                    <Crown className="h-3 w-3 sm:h-4 sm:w-4 text-yellow-500 flex-shrink-0" />
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64 sm:w-72">
                <DropdownMenuLabel>
                  <div className="flex flex-col space-y-2">
                    <div>
                      <p className="text-sm font-medium leading-none truncate">
                        {user.name || "User"}
                      </p>
                      <p className="text-xs leading-none text-muted-foreground truncate mt-1">
                        {user.email || user.mobile}
                      </p>
                    </div>
                    {/* Hide subscription status for admin users */}
                    {user.subscriptionStatus && !isAdmin && (
                      <div className="pt-2 border-t space-y-1.5">
                        <div className="flex items-center gap-2">
                          {user.subscriptionStatus === "active" ? (
                            <CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0" />
                          ) : user.subscriptionStatus === "expired" ? (
                            <XCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
                          ) : (
                            <Clock className="h-4 w-4 text-gray-500 flex-shrink-0" />
                          )}
                          <span className="text-xs font-medium capitalize break-words">
                            {user.subscriptionStatus === "active" ? "Active Subscription" : 
                             user.subscriptionStatus === "expired" ? "Expired" : "Inactive"}
                          </span>
                        </div>
                        {user.subscriptionPlan && (
                          <Badge variant={user.subscriptionStatus === "active" ? "default" : "secondary"} className="text-xs">
                            {user.subscriptionPlan === "monthly" ? "Monthly Plan" : "Yearly Plan"}
                          </Badge>
                        )}
                        {user.subscriptionExpiry && (
                          <p className="text-xs text-muted-foreground break-words">
                            <span className="font-medium">{user.subscriptionStatus === "active" ? "Expires: " : "Expired: "}</span>
                            {format(new Date(user.subscriptionExpiry), "dd MMM yyyy")}
                          </p>
                        )}
                        {user.subscriptionStartDate && user.subscriptionStatus === "active" && (
                          <p className="text-xs text-muted-foreground break-words">
                            <span className="font-medium">Started: </span>
                            {format(new Date(user.subscriptionStartDate), "dd MMM yyyy")}
                          </p>
                        )}
                      </div>
                    )}
                    {/* Show admin badge for admin users */}
                    {isAdmin && (
                      <div className="pt-2 border-t space-y-1.5">
                        <div className="flex items-center gap-2">
                          <Shield className="h-4 w-4 text-blue-500 flex-shrink-0" />
                          <span className="text-xs font-medium break-words text-blue-600">
                            Administrator
                          </span>
                        </div>
                        <Badge variant="default" className="text-xs bg-blue-500">
                          Full Access
                        </Badge>
                      </div>
                    )}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setSettingsOpen(true)} className="cursor-pointer">
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Settings</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="cursor-pointer">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>{t("header.logout")}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {/* Settings Dialog */}
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("settings.title")}</DialogTitle>
            <DialogDescription>
              {t("settings.desc")}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="businessName">{t("settings.businessName")}</Label>
              <Input
                id="businessName"
                placeholder={t("settings.businessNamePlaceholder")}
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                maxLength={50}
              />
              <p className="text-xs text-muted-foreground">
                {t("settings.businessNameHint")}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="upiId">{t("settings.upiId")}</Label>
              <Input
                id="upiId"
                placeholder={t("settings.upiIdPlaceholder")}
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                maxLength={50}
              />
              <p className="text-xs text-muted-foreground">
                {t("settings.upiIdHint")}
              </p>
            </div>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">{t("settings.or")}</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label>{t("settings.upiQrUpload")}</Label>
              <p className="text-xs text-muted-foreground">
                {t("settings.upiQrUploadHint")}
              </p>
              <input
                ref={qrInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/*"
                className="hidden"
                onChange={handleQrFileChange}
              />
              {upiQrImage ? (
                <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-muted/30 p-4">
                  <img
                    src={upiQrImage}
                    alt={t("settings.upiQrPreview")}
                    className="h-36 w-36 object-contain rounded-md bg-white border"
                  />
                  <div className="flex gap-2 w-full">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="flex-1 gap-1.5"
                      disabled={qrUploading}
                      onClick={() => qrInputRef.current?.click()}
                    >
                      {qrUploading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Upload className="h-4 w-4" />
                      )}
                      {t("settings.changeQr")}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-1.5 text-destructive hover:text-destructive"
                      onClick={() => setUpiQrImage(undefined)}
                    >
                      <Trash2 className="h-4 w-4" />
                      {t("settings.removeQr")}
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full gap-2 h-auto py-4 flex-col"
                  disabled={qrUploading}
                  onClick={() => qrInputRef.current?.click()}
                >
                  {qrUploading ? (
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  ) : (
                    <Upload className="h-6 w-6 text-muted-foreground" />
                  )}
                  <span className="text-sm font-medium">{t("settings.uploadQr")}</span>
                  <span className="text-xs text-muted-foreground font-normal">
                    {t("settings.uploadQrSub")}
                  </span>
                </Button>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSettingsOpen(false)}>
              {t("settings.cancel")}
            </Button>
            <Button onClick={handleSaveSettings} disabled={qrUploading}>
              {t("settings.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delivery Access Dialog */}
      <DeliveryAccessDialog open={deliveryDialogOpen} onOpenChange={setDeliveryDialogOpen} />
    </header>
  );
};

export default Header;
