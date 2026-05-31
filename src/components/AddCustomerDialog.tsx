import { useState, useEffect } from "react";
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
import { Plus, User } from "lucide-react";
import { Customer } from "@/types/milk";
import { addCustomer, getCustomersAsync } from "@/lib/storage";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import CustomerMilkFields, {
  applyMilkFieldsToCustomer,
  MilkFieldsState,
} from "@/components/CustomerMilkFields";
import { DEFAULT_PRICE_PER_LTR } from "@/lib/milkDefaults";

interface AddCustomerDialogProps {
  onCustomerAdded: () => void;
}

const AddCustomerDialog = ({ onCustomerAdded }: AddCustomerDialogProps) => {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [milkFields, setMilkFields] = useState<MilkFieldsState>({
    dualMilk: false,
    morningLtr: "1",
    eveningLtr: "0",
    pricePerLtr: String(DEFAULT_PRICE_PER_LTR),
    cowMorningLtr: "1",
    cowEveningLtr: "0",
    cowPricePerLtr: String(DEFAULT_PRICE_PER_LTR),
    buffaloMorningLtr: "0",
    buffaloEveningLtr: "0",
    buffaloPricePerLtr: "70",
  });
  const [openingBalance, setOpeningBalance] = useState("");
  const [position, setPosition] = useState("");
  const [existingCustomers, setExistingCustomers] = useState<Customer[]>([]);
  const { toast } = useToast();
  const { t } = useLanguage();

  // Load existing customers when dialog opens to show max position
  useEffect(() => {
    if (open) {
      const loadCustomers = async () => {
        const customers = await getCustomersAsync();
        // Sort by order to get max
        const sorted = customers.filter(c => c.order).sort((a, b) => (a.order || 0) - (b.order || 0));
        setExistingCustomers(sorted);
        // Set default position to max + 1
        const maxOrder = sorted.length > 0 ? (sorted[sorted.length - 1].order || 0) : 0;
        setPosition(String(maxOrder + 1));
      };
      loadCustomers();
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast({
        title: t("customer.error"),
        description: t("customer.errorName"),
        variant: "destructive",
      });
      return;
    }

    const customer = applyMilkFieldsToCustomer(
      {
        id: crypto.randomUUID(),
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        defaultMorningLtr: 0,
        defaultEveningLtr: 0,
        pricePerLtr: DEFAULT_PRICE_PER_LTR,
        createdAt: new Date().toISOString(),
        openingBalance: parseFloat(openingBalance) || 0,
      },
      milkFields
    );

    try {
      const positionNum = position ? parseInt(position) : undefined;
      await addCustomer(customer, positionNum);
      onCustomerAdded();

      toast({
        title: t("customer.success"),
        description: `${customer.name} ${t("customer.successDesc")}`,
      });

      setName("");
      setPhone("");
      setAddress("");
      setMilkFields({
        dualMilk: false,
        morningLtr: "1",
        eveningLtr: "0",
        pricePerLtr: String(DEFAULT_PRICE_PER_LTR),
        cowMorningLtr: "1",
        cowEveningLtr: "0",
        cowPricePerLtr: String(DEFAULT_PRICE_PER_LTR),
        buffaloMorningLtr: "0",
        buffaloEveningLtr: "0",
        buffaloPricePerLtr: "70",
      });
      setOpeningBalance("");
      setPosition("");
      setOpen(false);
    } catch (error) {
      console.error("Error adding customer:", error);
      const message =
        error instanceof Error ? error.message : "Failed to add customer. Please try again.";
      toast({
        title: t("customer.error") || "Error",
        description: message,
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 shadow-soft">
          <Plus className="h-4 w-4" />
          {t("customers.addCustomer")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading text-base sm:text-lg">
            <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground flex-shrink-0">
              <User className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
            <span className="break-words">{t("customer.addNew")}</span>
          </DialogTitle>
          <DialogDescription>
            {t("customer.addNewDesc") || "Add a new customer to your milk management system"}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4 pt-2">
          <div className="space-y-2">
            <Label htmlFor="name" className="text-sm">{t("customer.name")} {t("common.required")}</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("customer.namePlaceholder")}
              className="h-10 sm:h-11 text-sm sm:text-base"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone" className="text-sm">{t("customer.phone")}</Label>
            <Input
              id="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t("customer.phonePlaceholder")}
              className="h-10 sm:h-11 text-sm sm:text-base"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="address" className="text-sm">{t("customer.address")}</Label>
            <Input
              id="address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={t("customer.addressPlaceholder")}
              className="h-10 sm:h-11 text-sm sm:text-base"
            />
          </div>

          <CustomerMilkFields
            state={milkFields}
            onChange={(patch) => setMilkFields((s) => ({ ...s, ...patch }))}
          />

          <div className="space-y-2">
            <Label htmlFor="openingBalance" className="text-sm">{t("customer.openingBalance") || "Opening Balance (Optional)"}</Label>
            <Input
              id="openingBalance"
              type="number"
              step="0.01"
              min="0"
              value={openingBalance}
              onChange={(e) => setOpeningBalance(e.target.value)}
              placeholder={t("customer.openingBalancePlaceholder") || "Enter remaining balance from old notebook"}
              className="h-10 sm:h-11 text-sm sm:text-base"
            />
            <p className="text-xs text-muted-foreground">
              {t("customer.openingBalanceDesc") || "If this customer has a balance from your old notebook, enter it here"}
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="position" className="text-sm">{t("customer.position") || "Position Number (Optional)"}</Label>
            <Input
              id="position"
              type="number"
              step="1"
              min="1"
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              placeholder={t("customer.positionPlaceholder") || "Enter position (1, 2, 3...) or leave empty for end"}
              className="h-10 sm:h-11 text-sm sm:text-base"
            />
            <p className="text-xs text-muted-foreground">
              {t("customer.positionDesc") || "Enter position number for your delivery route. Customers at this position and after will shift by 1."}
            </p>
          </div>

          <Button type="submit" className="w-full h-10 sm:h-11 mt-2 text-sm sm:text-base">
            {t("customer.addButton")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddCustomerDialog;
