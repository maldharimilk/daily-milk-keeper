ALTER TABLE users 
ADD COLUMN IF NOT EXISTS password_hash TEXT;

CREATE INDEX IF NOT EXISTS idx_users_mobile_password ON users(mobile, password_hash) WHERE password_hash IS NOT NULL;
