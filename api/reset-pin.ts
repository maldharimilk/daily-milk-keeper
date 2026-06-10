import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';
import { verifyOTPVia2Factor } from './_verifyOtp2Factor';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

function hashPin(pin: string): string {
  return crypto.createHash('sha256').update(pin).digest('hex');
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
    console.error('❌ Supabase configuration missing');
    return res.status(500).json({ 
      error: 'Supabase not configured',
      details: {
        supabaseUrl: supabaseUrl ? 'SET' : 'NOT SET',
        supabaseServiceKey: supabaseServiceKey ? 'SET' : 'NOT SET',
        message: 'Please add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to Vercel environment variables and redeploy'
      }
    });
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
      console.error('Error fetching user for PIN reset:', fetchError);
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
      console.error('Error resetting PIN:', updateError);
      return res.status(500).json({ error: 'Failed to reset PIN: ' + updateError.message });
    }

    if (!updatedUser?.password_hash) {
      console.error('PIN reset updated 0 rows for mobile:', cleanedMobile);
      return res.status(500).json({ error: 'Could not update PIN. User record may be missing.' });
    }

    if (updatedUser.password_hash !== pinHash) {
      console.error('PIN hash mismatch after reset for', cleanedMobile);
      return res.status(500).json({ error: 'PIN was not saved properly. Please try again.' });
    }

    return res.status(200).json({ 
      success: true,
      message: 'PIN reset successfully' 
    });
  } catch (error: unknown) {
    console.error('Error in reset-pin:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return res.status(500).json({ error: message });
  }
}
