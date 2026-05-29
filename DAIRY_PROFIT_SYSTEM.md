# Dairy Profit System Implementation

## ✅ Completed

1. **Database Table**: `dairy_purchases` table created with SQL migration
2. **TypeScript Interface**: `DairyPurchase` interface added
3. **Storage Functions**: CRUD functions in `storage.ts`:
   - `getDairyPurchases()`, `getDairyPurchasesAsync()`
   - `saveDairyPurchases()`, `addDairyPurchase()`
   - `updateDairyPurchase()`, `deleteDairyPurchase()`
   - `getDairyPurchasesByMonth()`, `getDairyPurchasesByYear()`
4. **Supabase Service**: `supabaseDairyPurchaseService` with all CRUD operations
5. **Translations**: Added EN + GU translations for profit system

## 🔄 In Progress

### IncomeExpense Page Refactoring

The page needs to be restructured to:

1. **Rename**: "Income & Expenses" → "Profit & Expense"
2. **Add Tabs**:
   - **Income Tab** (Read-only, auto-calculated)
     - Shows milk delivered (liters)
     - Shows total income (liters × selling price)
     - Data from `daily_entries` + `customers` tables
   - **Dairy Expense Tab** (Editable)
     - Add/edit/delete dairy purchases
     - Brand, liters, price per liter
     - Data from `dairy_purchases` table
   - **Other Expense Tab** (Editable)
     - Petrol, Salary, Pouch, etc.
     - Data from `income_expenses` table (type = 'expense' only)
     - Remove "income" type from this tab

3. **Summary Cards** (Top of page):
   - Milk Delivered: X Liters
   - Total Income: ₹X (auto-calculated)
   - Dairy Expense: ₹X (from dairy_purchases)
   - Other Expense: ₹X (from income_expenses, type='expense')
   - Net Profit: ₹X (Income - Dairy Expense - Other Expense)

4. **Monthly/Yearly Toggle**:
   - Button to switch between monthly and yearly view
   - All calculations update based on selected period

5. **Profit Calculation Logic**:
   ```typescript
   // Income (auto-calculated)
   const income = entries.reduce((sum, entry) => {
     const customer = customers.find(c => c.id === entry.customerId);
     return sum + (entry.totalLtr * (customer?.pricePerLtr || 60));
   }, 0);

   // Dairy Expense
   const dairyExpense = dairyPurchases.reduce((sum, p) => sum + p.totalAmount, 0);

   // Other Expense
   const otherExpense = otherExpenses.reduce((sum, e) => sum + e.amount, 0);

   // Net Profit
   const netProfit = income - dairyExpense - otherExpense;
   ```

## 📋 Next Steps

1. Update `IncomeExpense.tsx` to add tabs component
2. Add auto-calculated income from daily entries
3. Add dairy purchase management UI
4. Update other expense to remove "income" type
5. Add summary cards with profit calculation
6. Add monthly/yearly toggle
7. Test all calculations

## 🗄️ SQL Migration Required

Run `CREATE_DAIRY_PURCHASES_TABLE.sql` in Supabase SQL Editor.
