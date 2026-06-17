-- Phase 2: Audit trail for billing disputes and support.
-- Run once in Supabase SQL Editor after VERIFY_SCHEMA_CONSTRAINTS.sql looks good.

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  table_name TEXT NOT NULL,
  record_id TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('insert', 'update', 'delete')),
  old_data JSONB,
  new_data JSONB,
  source TEXT,
  device_info TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_user_created
  ON audit_logs (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_table_record
  ON audit_logs (table_name, record_id);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created
  ON audit_logs (created_at DESC);

COMMENT ON TABLE audit_logs IS
  'Change history for milk entries, payments, and customer edits.';

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own audit logs" ON audit_logs;
DROP POLICY IF EXISTS "Users insert own audit logs" ON audit_logs;
DROP POLICY IF EXISTS "Service role full audit logs" ON audit_logs;

-- Dairies see only their own audit rows (user_id = mobile)
CREATE POLICY "Users read own audit logs" ON audit_logs
  FOR SELECT
  USING (user_id = auth.jwt() ->> 'phone');

CREATE POLICY "Users insert own audit logs" ON audit_logs
  FOR INSERT
  WITH CHECK (user_id = auth.jwt() ->> 'phone');

-- Optional: allow backend/service role to write on behalf of users via API
