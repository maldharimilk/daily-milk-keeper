/** Active brands in Add Dairy Purchase (display order). */
export const DAIRY_BRANDS = [
  "tabelethi",
  "amul_gold",
  "tabelo_2",
  "amul_gold_2",
  "mother_dairy",
  "vijay_dairy",
  "cow",
  "vadharo",
  "other",
] as const;

/** Old DB values — still shown in lists if present, not in add form. */
export const LEGACY_DAIRY_BRANDS = ["taza"] as const;

export type DairyBrand = (typeof DAIRY_BRANDS)[number];
export type DairyBrandKey = DairyBrand | (typeof LEGACY_DAIRY_BRANDS)[number];

export const DEFAULT_DAIRY_BRAND: DairyBrand = "tabelethi";

/** Default ₹/L when adding a dairy purchase (app fallbacks if user has not set their own). */
export const DAIRY_BRAND_DEFAULT_PRICES: Partial<Record<DairyBrand, number>> = {
  tabelethi: 70,
  amul_gold: 72,
  amul_gold_2: 72,
};

export type DairyBrandPriceMap = Record<string, number>;

/** Resolve default ₹/L: user setting → app default → last purchase → empty. */
export const resolveDairyBrandDefaultPrice = (
  brand: DairyBrandKey,
  options?: {
    userPrices?: DairyBrandPriceMap;
    lastPurchaseByBrand?: DairyBrandPriceMap;
  }
): string => {
  const userPrice = options?.userPrices?.[brand];
  if (userPrice != null && userPrice > 0) return String(userPrice);

  const builtIn = DAIRY_BRAND_DEFAULT_PRICES[brand as DairyBrand];
  if (builtIn != null && builtIn > 0) return String(builtIn);

  const lastUsed = options?.lastPurchaseByBrand?.[brand];
  if (lastUsed != null && lastUsed > 0) return String(lastUsed);

  return "";
};

/** @deprecated Use resolveDairyBrandDefaultPrice with user prices */
export const getDairyBrandDefaultPrice = (brand: DairyBrand): string =>
  resolveDairyBrandDefaultPrice(brand);

export const isDairyBrandKey = (value: string): value is DairyBrandKey =>
  (DAIRY_BRANDS as readonly string[]).includes(value) ||
  (LEGACY_DAIRY_BRANDS as readonly string[]).includes(value);
