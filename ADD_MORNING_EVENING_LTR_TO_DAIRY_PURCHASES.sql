-- ============================================
-- Add morning_ltr and evening_ltr columns to dairy_purchases table
-- ============================================
-- This script adds separate morning and evening liter fields for dairy purchases

-- Add morning_ltr column (if not exists)
ALTER TABLE dairy_purchases 
ADD COLUMN IF NOT EXISTS morning_ltr NUMERIC(10, 2) DEFAULT 0;

-- Add evening_ltr column (if not exists)
ALTER TABLE dairy_purchases 
ADD COLUMN IF NOT EXISTS evening_ltr NUMERIC(10, 2) DEFAULT 0;

-- Update existing records: if liters exists but morning_ltr/evening_ltr are 0, set morning_ltr = liters (backward compatibility)
UPDATE dairy_purchases 
SET morning_ltr = liters 
WHERE (morning_ltr = 0 OR morning_ltr IS NULL) 
  AND (evening_ltr = 0 OR evening_ltr IS NULL) 
  AND liters > 0;

-- Add comments for documentation
COMMENT ON COLUMN dairy_purchases.morning_ltr IS 'Morning liters purchased';
COMMENT ON COLUMN dairy_purchases.evening_ltr IS 'Evening liters purchased';

-- Verify columns were added
SELECT 
  column_name, 
  data_type, 
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name = 'dairy_purchases'
  AND column_name IN ('morning_ltr', 'evening_ltr', 'liters')
ORDER BY ordinal_position;
