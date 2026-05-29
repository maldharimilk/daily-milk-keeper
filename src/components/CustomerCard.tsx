import { Customer } from "@/types/milk";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { User, Phone, MapPin, Droplets, Eye, Trash2, IndianRupee } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatNumber } from "@/lib/numberUtils";
import { hasUpcomingPriceChange } from "@/lib/priceUtils";
import { isDualMilkCustomer } from "@/lib/dualMilkUtils";
import { format } from "date-fns";

interface CustomerCardProps {
  customer: Customer;
  onDelete: (id: string) => void;
}

const CustomerCard = ({ customer, onDelete }: CustomerCardProps) => {
  const { t, language } = useLanguage();
  return (
    <Card className="group overflow-hidden transition-all hover:shadow-soft animate-fade-in">
      <CardContent className="p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-start justify-between gap-3 sm:gap-4">
          <div className="flex items-start gap-2 sm:gap-3 flex-1 min-w-0">
            <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-accent text-accent-foreground flex-shrink-0">
              <User className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex items-center gap-2">
                {customer.order && (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-semibold flex-shrink-0">
                    {customer.order}
                  </span>
                )}
                <h3 className="font-heading text-base sm:text-lg font-semibold text-foreground break-words">
                  <Link 
                    to={`/customer/${customer.id}`} 
                    className="hover:text-primary transition-colors cursor-pointer"
                  >
                    {customer.name}
                  </Link>
                </h3>
              </div>
              {customer.phone && (
                <div className="flex items-center gap-1.5 text-xs sm:text-sm text-muted-foreground">
                  <Phone className="h-3.5 w-3.5 flex-shrink-0" />
                  <span className="break-words truncate">{customer.phone}</span>
                </div>
              )}
              {customer.address && (
                <div className="flex items-start gap-1.5 text-xs sm:text-sm text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
                  <span className="break-words line-clamp-2">{customer.address}</span>
                </div>
              )}
            </div>
          </div>
          
          <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 sm:gap-2 w-full sm:w-auto sm:text-right border-t sm:border-t-0 pt-3 sm:pt-0">
            <div className="flex items-center gap-2 sm:gap-2 rounded-lg bg-accent/50 px-2 sm:px-3 py-1.5 sm:py-2">
              <Droplets className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary flex-shrink-0" />
              {isDualMilkCustomer(customer) ? (
                <span className="text-[10px] sm:text-xs text-left leading-tight max-w-[140px] sm:max-w-none">
                  {t("customer.cowMilk")}: {formatNumber(customer.cowDefaultMorningLtr ?? 0, language)}/
                  {formatNumber(customer.cowDefaultEveningLtr ?? 0, language)}L · {t("customer.buffaloMilk")}:{" "}
                  {formatNumber(customer.buffaloDefaultMorningLtr ?? 0, language)}/
                  {formatNumber(customer.buffaloDefaultEveningLtr ?? 0, language)}L
                </span>
              ) : (
                <span className="text-xs sm:text-sm whitespace-nowrap">
                  <span className="font-medium text-foreground">
                    {formatNumber(customer.defaultMorningLtr, language)}L
                  </span>
                  <span className="text-muted-foreground"> / </span>
                  <span className="font-medium text-foreground">
                    {formatNumber(customer.defaultEveningLtr, language)}L
                  </span>
                </span>
              )}
            </div>
            <div className="flex flex-col items-end gap-0.5 rounded-lg bg-primary/10 px-2 sm:px-3 py-1 sm:py-1.5">
              <div className="flex items-center gap-2">
                <IndianRupee className="h-3.5 w-3.5 text-primary flex-shrink-0" />
                <span className="text-xs sm:text-sm font-medium text-foreground whitespace-nowrap">
                  {formatNumber(customer.pricePerLtr || 60, language)}/{t("entry.liters")}
                </span>
              </div>
              {hasUpcomingPriceChange(customer) && customer.scheduledPricePerLtr != null && (
                <span className="text-[10px] sm:text-xs text-muted-foreground whitespace-nowrap">
                  → {formatNumber(customer.scheduledPricePerLtr, language)}{" "}
                  {format(new Date(customer.scheduledPriceFrom! + "T12:00:00"), "MMM")}
                </span>
              )}
            </div>
            <div className="flex gap-1.5 sm:gap-2 sm:mb-3">
              <Button
                variant="ghost"
                size="sm"
                asChild
                className="text-primary hover:bg-accent h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm"
              >
                <Link to={`/customer/${customer.id}`} className="flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4 flex-shrink-0" />
                  <span className="hidden sm:inline">{t("customer.view")}</span>
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onDelete(customer.id)}
                className="text-destructive hover:bg-destructive/10 h-8 sm:h-9 w-8 sm:w-9 p-0"
              >
                <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default CustomerCard;
