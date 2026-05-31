export type MilkMode = "standard" | "cow_buffalo";

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  /** standard = one milk type; cow_buffalo = separate cow & buffalo defaults/prices */
  milkMode?: MilkMode;
  defaultMorningLtr: number;
  defaultEveningLtr: number;
  pricePerLtr: number;
  cowDefaultMorningLtr?: number;
  cowDefaultEveningLtr?: number;
  cowPricePerLtr?: number;
  buffaloDefaultMorningLtr?: number;
  buffaloDefaultEveningLtr?: number;
  buffaloPricePerLtr?: number;
  /** New price starting on scheduledPriceFrom (YYYY-MM-DD), usually 1st of next month */
  scheduledPricePerLtr?: number;
  scheduledPriceFrom?: string;
  createdAt: string;
  viewToken?: string; // Unique token for public bill viewing
  isOnVacation?: boolean; // Vacation mode - when true, daily entries default to 0
  openingBalance?: number; // Baki Rakam - remaining balance from old notebook, included in total bill
  order?: number; // Location order/number (1, 2, 3...) for delivery route sorting
  deletedAt?: string; // Soft delete timestamp - if set, customer is deleted (can be restored)
}

export interface DailyEntry {
  id: string;
  customerId: string;
  date: string; // YYYY-MM-DD format
  morningLtr: number;
  eveningLtr: number;
  totalLtr: number;
  cowMorningLtr?: number;
  cowEveningLtr?: number;
  buffaloMorningLtr?: number;
  buffaloEveningLtr?: number;
  createdAt: string;
}

export interface DailyEntryForm {
  customerId: string;
  customerName: string;
  milkMode?: MilkMode;
  morningLtr: number;
  eveningLtr: number;
  cowMorningLtr?: number;
  cowEveningLtr?: number;
  buffaloMorningLtr?: number;
  buffaloEveningLtr?: number;
  isModified: boolean;
  isOnVacation?: boolean; // Vacation mode indicator
}

export interface Payment {
  id: string;
  customerId: string;
  amount: number;
  date: string;
  note?: string;
  createdAt: string;
}

export interface IncomeExpense {
  id: string;
  type: "income" | "expense";
  category?: string; // For expenses: 'feed', 'labor', 'transport', 'medicine', 'utilities', 'maintenance', 'other'
  amount: number;
  date: string; // YYYY-MM-DD format
  paymentMethod: "cash" | "online" | "card";
  note?: string;
  createdAt: string;
}

export interface BillItem {
  id: string;
  customerId: string;
  itemName: string; // e.g., "Ghee", "Butter", "Curd"
  quantity: number;
  unit: string; // e.g., "kg", "liters", "pieces"
  pricePerUnit: number;
  totalAmount: number; // quantity * pricePerUnit
  date: string; // YYYY-MM-DD format
  note?: string;
  createdAt: string;
}

export interface DairyPurchase {
  id: string;
  date: string; // YYYY-MM-DD format
  brand:
    | "tabelethi"
    | "amul_gold"
    | "tabelo_2"
    | "amul_gold_2"
    | "mother_dairy"
    | "vijay_dairy"
    | "other"
    | "taza"
    | "cow";
  morningLtr: number;
  eveningLtr: number;
  liters: number; // Total: morningLtr + eveningLtr (calculated)
  pricePerLiter: number;
  totalAmount: number; // liters × pricePerLiter
  note?: string;
  createdAt: string;
  updatedAt?: string;
}
