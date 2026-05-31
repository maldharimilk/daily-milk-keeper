-- Update dairy purchase brands: new list, remove taza/cow from active set
-- Run in Supabase SQL editor after deploy

UPDATE dairy_purchases SET brand = 'other' WHERE brand IN ('taza', 'cow');

ALTER TABLE dairy_purchases DROP CONSTRAINT IF EXISTS dairy_purchases_brand_check;

ALTER TABLE dairy_purchases
ADD CONSTRAINT dairy_purchases_brand_check
CHECK (brand IN (
  'tabelethi',
  'amul_gold',
  'tabelo_2',
  'amul_gold_2',
  'mother_dairy',
  'vijay_dairy',
  'other'
));
