-- Add soft delete column to customers table
-- This prevents permanent data loss - customers are marked as deleted, not removed
-- Can be restored by setting deleted_at to NULL

ALTER TABLE customers ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- Create index for faster queries filtering deleted customers
CREATE INDEX IF NOT EXISTS idx_customers_deleted_at ON customers(deleted_at) WHERE deleted_at IS NULL;

-- Update RLS policy to exclude deleted customers from normal queries
-- Note: We'll filter deleted_at IS NULL in queries, so RLS remains unchanged

COMMENT ON COLUMN customers.deleted_at IS 'Timestamp when customer was soft-deleted. NULL means customer is active. Can be restored by setting to NULL.';
