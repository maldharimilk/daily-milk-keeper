/** Active brands in Add Dairy Purchase (display order). */
export const DAIRY_BRANDS = [
  "tabelethi",
  "cow",
  "vadharo",
  "amul_gold",
  "tabelo_2",
  "amul_gold_2",
  "mother_dairy",
  "vijay_dairy",
  "other",
] as const;

/** Old DB values — still shown in lists if present, not in add form. */
export const LEGACY_DAIRY_BRANDS = ["taza"] as const;

export type DairyBrand = (typeof DAIRY_BRANDS)[number];
export type DairyBrandKey = DairyBrand | (typeof LEGACY_DAIRY_BRANDS)[number];

export const DEFAULT_DAIRY_BRAND: DairyBrand = "tabelethi";

/** Default ₹/L when adding a dairy purchase (by brand). */
export const DAIRY_BRAND_DEFAULT_PRICES: Partial<Record<DairyBrand, number>> = {
  tabelethi: 70,
  amul_gold: 72,
  amul_gold_2: 72,
};

export const getDairyBrandDefaultPrice = (brand: DairyBrand): string => {
  const price = DAIRY_BRAND_DEFAULT_PRICES[brand];
  return price != null ? String(price) : "";
};

export const isDairyBrandKey = (value: string): value is DairyBrandKey =>
  (DAIRY_BRANDS as readonly string[]).includes(value) ||
  (LEGACY_DAIRY_BRANDS as readonly string[]).includes(value);
