-- Add upi_qr_image column to users table (base64 data URL from Business Settings)
-- Run this SQL in your Supabase SQL Editor

ALTER TABLE users
ADD COLUMN IF NOT EXISTS upi_qr_image TEXT;

COMMENT ON COLUMN users.upi_qr_image IS 'Uploaded UPI QR code image (data URL) for PDF bills when user does not know UPI ID';
