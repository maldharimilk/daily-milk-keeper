import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SMS_API_KEY = process.env.SMS_API_KEY || '';

function hashPin(pin: string): string {
  return crypto.createHash('sha256').update(pin).digest('hex');
}

async function verifyOTPVia2Factor(
  mobile: string,
  otp: string,
  sessionId?: string
): Promise<{ success: boolean; message?: string }> {
  try {
    if (!SMS_API_KEY) {
      return { success: false, message: '2Factor.in API key not configured' };
    }

    const cleanedMobile = mobile.replace(/\D/g, '');

    if (sessionId) {
      const sessionUrl = `https://2factor.in/API/V1/${SMS_API_KEY}/SMS/VERIFY/${sessionId}/${otp}`;
      const sessionResponse = await fetch(sessionUrl);
      const sessionData = await sessionResponse.json();
      if (
        sessionData.Status === 'Success' &&
        (sessionData.Details === 'OTP Matched' || sessionData.details === 'OTP Matched')
      ) {
        return { success: true, message: 'OTP verified successfully' };
      }
    }

    const verifyUrls = [
      `https://2factor.in/API/V1/${SMS_API_KEY}/SMS/VERIFY3/91${cleanedMobile}/${otp}`,
      `https://2factor.in/API/V1/${SMS_API_KEY}/SMS/VERIFY3/${cleanedMobile}/${otp}`,
    ];

    let lastError = 'OTP verification failed';
    for (const url of verifyUrls) {
      const response = await fetch(url);
      const data = await response.json();
      if (
        data.Status === 'Success' &&
        (data.Details === 'OTP Matched' || data.details === 'OTP Matched')
      ) {
        return { success: true, message: 'OTP verified successfully' };
      }
      lastError = data.Details || data.details || data.Message || data.message || lastError;
    }

    return { success: false, message: lastError };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'OTP verification failed';
    return { success: false, message };
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { mobile, otp, pin, sessionId } = req.body;

  if (!mobile || !otp || !pin) {
    return res.status(400).json({ error: 'Mobile, OTP, and PIN are required' });
  }

  const otpStr = String(otp);
  if (!/^\d{6}$/.test(otpStr)) {
    return res.status(400).json({ error: 'Invalid OTP format. OTP must be 6 digits.' });
  }

  const pinStr = String(pin);
  if (pinStr.length < 4 || pinStr.length > 6) {
    return res.status(400).json({ error: 'PIN must be 4-6 digits' });
  }

  const cleanedMobile = String(mobile).replace(/\D/g, '');

  if (!cleanedMobile || cleanedMobile.length !== 10) {
    return res.status(400).json({ error: 'Invalid mobile number' });
  }

  if (!supabaseUrl || !supabaseServiceKey) {
    return res.status(500).json({ error: 'Supabase not configured' });
  }

  try {
    const otpResult = await verifyOTPVia2Factor(cleanedMobile, otpStr, sessionId);
    if (!otpResult.success) {
      return res.status(400).json({ error: otpResult.message || 'Invalid OTP' });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const { data: existingUser, error: fetchError } = await supabase
      .from('users')
      .select('id, name')
      .eq('mobile', cleanedMobile)
      .maybeSingle();

    if (fetchError) {
      return res.status(500).json({ error: 'Failed to look up user' });
    }

    if (!existingUser) {
      return res.status(404).json({ error: 'User not found. Please register first.' });
    }

    const pinHash = hashPin(pinStr);

    const { data: updatedUser, error: updateError } = await supabase
      .from('users')
      .update({ password_hash: pinHash })
      .eq('mobile', cleanedMobile)
      .select('id, password_hash')
      .maybeSingle();

    if (updateError) {
      return res.status(500).json({ error: 'Failed to reset PIN: ' + updateError.message });
    }

    if (!updatedUser?.password_hash || updatedUser.password_hash !== pinHash) {
      return res.status(500).json({ error: 'PIN was not saved properly. Please try again.' });
    }

    return res.status(200).json({
      success: true,
      message: 'PIN reset successfully',
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    return res.status(500).json({ error: message });
  }
}
