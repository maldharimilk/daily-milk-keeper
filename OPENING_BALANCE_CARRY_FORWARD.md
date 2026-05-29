# 💰 Opening Balance Carry Forward Implementation

## 🎯 Goal

Automatically carry forward remaining balance from previous month to next month's bill.

**Example:**
- January bill: ₹2000, Payment: ₹1000 → Remaining: ₹1000
- February bill should show: Previous Balance ₹1000 + February Milk ₹2500 = ₹3500

---

## 📊 Current Implementation

- `openingBalance` field: Manual entry when adding customer (from old notebook)
- Included in total bill calculation
- BUT: Doesn't auto-update from previous month's remaining balance

---

## ✅ Solution: Calculate Previous Balance Dynamically

### 1. Previous Balance Calculation

Calculate from last month's data:
```typescript
Previous Balance = (Last Month Milk + Last Month Bill Items + Last Month Opening Balance) - Last Month Payments
```

### 2. Bill Display

Show on bills:
- **Previous Balance**: ₹X (calculated from last month)
- **This Month Milk**: ₹Y
- **Additional Items**: ₹Z
- **Total Due**: ₹(X + Y + Z)

### 3. Two Types of Opening Balance

1. **Initial Opening Balance** (`openingBalance` field):
   - Set manually when adding customer
   - From old notebook (Baki Rakam)
   - Only included in the FIRST month's bill

2. **Previous Balance** (calculated):
   - Calculated dynamically from last month's remaining balance
   - Automatically carries forward month-to-month
   - Shown as "Previous Balance" on bills

---

## 🔄 How It Works

### Month 1 (First Month):
```
Total Due = Initial Opening Balance + This Month Milk + Bill Items
```

### Month 2+ (Subsequent Months):
```
Previous Balance = (Last Month Total) - (Last Month Payments)
Total Due = Previous Balance + This Month Milk + Bill Items
```

---

## 📝 Implementation Notes

- Previous Balance is calculated dynamically (not stored)
- Opening Balance (initial) remains static (manual entry)
- Both can coexist in the first month
- After first month, only Previous Balance is used
