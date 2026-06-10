// Vercel Serverless Function for verifying OTP using 2Factor.in
// Prefers session VERIFY (AUTOGEN), falls back to VERIFY3

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { verifyOTPVia2Factor } from './_verifyOtp2Factor';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { mobile, otp, sessionId } = req.body;

    if (!mobile || !otp) {
      return res.status(400).json({ error: 'Mobile and OTP are required' });
    }

    const cleanedMobile = String(mobile).replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(cleanedMobile)) {
      return res.status(400).json({ error: 'Invalid mobile number' });
    }

    const otpStr = String(otp);
    if (!/^\d{6}$/.test(otpStr)) {
      return res.status(400).json({ error: 'Invalid OTP format. OTP must be 6 digits.' });
    }

    console.log(`🔍 Verifying OTP for ${cleanedMobile}`);
    const verifyResult = await verifyOTPVia2Factor(cleanedMobile, otpStr, sessionId);

    if (verifyResult.success) {
      console.log(`✅ OTP verified successfully for ${cleanedMobile}`);
      return res.status(200).json({ 
        success: true, 
        message: verifyResult.message || 'OTP verified successfully' 
      });
    }

    console.log(`❌ OTP verification failed for ${cleanedMobile}: ${verifyResult.message || 'Invalid OTP'}`);
    return res.status(400).json({ 
      success: false, 
      error: verifyResult.message || 'OTP mismatch or expired' 
    });
  } catch (error: unknown) {
    console.error('Error in verify-otp API:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return res.status(500).json({ 
      error: 'Failed to verify OTP', 
      message,
    });
  }
}
