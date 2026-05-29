-- ============================================
-- Add "tabelethi" brand to dairy_purchases table
-- ============================================
-- This script updates the CHECK constraint to include "tabelethi" brand

-- First, drop the existing CHECK constraint
ALTER TABLE dairy_purchases 
DROP CONSTRAINT IF EXISTS dairy_purchases_brand_check;

-- Add the new CHECK constraint with "tabelethi" included
ALTER TABLE dairy_purchases 
ADD CONSTRAINT dairy_purchases_brand_check 
CHECK (brand IN ('amul_gold', 'taza', 'cow', 'tabelethi', 'other'));

-- Verify the constraint
SELECT 
  conname AS constraint_name,
  pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid = 'dairy_purchases'::regclass
  AND conname = 'dairy_purchases_brand_check';
