-- Create delivery_access table for temporary, date-range-based delivery boy access
-- Each token is valid only for a specific date range (e.g., 2-3 days)
-- Token auto-expires after valid_to date

CREATE TABLE IF NOT EXISTS delivery_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  access_token TEXT UNIQUE NOT NULL,
  valid_from DATE NOT NULL,
  valid_to DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_delivery_access_token
  ON delivery_access(access_token);

CREATE INDEX IF NOT EXISTS idx_delivery_access_user_id
  ON delivery_access(user_id);

ALTER TABLE delivery_access ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Read delivery access by token"
ON delivery_access
FOR SELECT
USING (
  access_token = current_setting('request.headers.x-access-token', true)
);

COMMENT ON TABLE delivery_access IS 'Temporary delivery boy access tokens with date range validity';
COMMENT ON COLUMN delivery_access.valid_from IS 'First date when token is valid (inclusive)';
COMMENT ON COLUMN delivery_access.valid_to IS 'Last date when token is valid (inclusive)';
