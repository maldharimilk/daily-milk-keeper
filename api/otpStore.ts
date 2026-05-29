// Shared OTP Store for serverless functions
// In production, replace this with Redis, Vercel KV, or a database

// Store OTPs temporarily
// Key: mobile number, Value: { otp: string, expiresAt: number }
const otpStore = new Map<string, { otp: string; expiresAt: number }>();

// Generate 6-digit OTP
export const generateOTP = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Store OTP
export const storeOTP = (mobile: string, otp: string, expiresInMinutes: number = 5): void => {
  const expiresAt = Date.now() + expiresInMinutes * 60 * 1000;
  otpStore.set(mobile, { otp, expiresAt });
  console.log(`📱 Stored OTP for ${mobile}, expires at ${new Date(expiresAt).toISOString()}`);
};

// Get OTP
export const getOTP = (mobile: string): { otp: string; expiresAt: number } | undefined => {
  return otpStore.get(mobile);
};

// Verify and remove OTP
export const verifyAndRemoveOTP = (mobile: string, otp: string): { success: boolean; message?: string } => {
  const stored = otpStore.get(mobile);
  
  if (!stored) {
    return { success: false, message: 'OTP not found or expired' };
  }
  
  if (stored.expiresAt < Date.now()) {
    otpStore.delete(mobile);
    return { success: false, message: 'OTP has expired' };
  }
  
  if (stored.otp !== otp) {
    return { success: false, message: 'Invalid OTP' };
  }
  
  // OTP verified, remove it
  otpStore.delete(mobile);
  return { success: true, message: 'OTP verified successfully' };
};

// Clean expired OTPs
export const cleanExpiredOTPs = (): void => {
  const now = Date.now();
  let cleaned = 0;
  for (const [mobile, data] of otpStore.entries()) {
    if (data.expiresAt < now) {
      otpStore.delete(mobile);
      cleaned++;
    }
  }
  if (cleaned > 0) {
    console.log(`🧹 Cleaned ${cleaned} expired OTP(s)`);
  }
};

// Remove OTP (for cleanup)
export const removeOTP = (mobile: string): void => {
  otpStore.delete(mobile);
};
