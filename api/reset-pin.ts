import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SMS_API_KEY = process.env.SMS_API_KEY || '';

// Hash PIN using SHA-256 (same as frontend)
function hashPin(pin: string): string {
  return crypto.createHash('sha256').update(pin).digest('hex');
}

// Verify OTP using 2Factor.in VERIFY3
async function verifyOTPVia2Factor(mobile: string, otp: string): Promise<{ success: boolean; message?: string }> {
  try {
    if (!SMS_API_KEY) {
      return { success: false, message: '2Factor.in API key not configured' };
    }

    const url = `https://2factor.in/API/V1/${SMS_API_KEY}/SMS/VERIFY3/91${mobile}/${otp}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const responseText = await response.text();
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      return { success: false, message: `Invalid response from 2Factor.in: ${responseText}` };
    }
    
    if (data.Status === 'Success' && (data.Details === 'OTP Matched' || data.details === 'OTP Matched')) {
      return { success: true, message: 'OTP verified successfully' };
    } else {
      return { success: false, message: data.Details || data.details || 'OTP verification failed' };
    }
  } catch (error: any) {
    console.error('Error verifying OTP:', error);
    return { success: false, message: error.message || 'OTP verification failed' };
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { mobile, otp, pin } = req.body;

  if (!mobile || !otp || !pin) {
    return res.status(400).json({ error: 'Mobile, OTP, and PIN are required' });
  }

  if (pin.length < 4 || pin.length > 6) {
    return res.status(400).json({ error: 'PIN must be 4-6 digits' });
  }

  // Clean mobile number
  const cleanedMobile = mobile.replace(/\D/g, '');

  if (!cleanedMobile || cleanedMobile.length !== 10) {
    return res.status(400).json({ error: 'Invalid mobile number' });
  }

  if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Supabase configuration missing:');
    console.error(`   SUPABASE_URL: ${supabaseUrl ? 'SET' : 'NOT SET'}`);
    console.error(`   SUPABASE_SERVICE_ROLE_KEY: ${supabaseServiceKey ? 'SET' : 'NOT SET'}`);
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
    // Step 1: Verify OTP
    const otpResult = await verifyOTPVia2Factor(cleanedMobile, otp);
    if (!otpResult.success) {
      return res.status(400).json({ error: otpResult.message || 'Invalid OTP' });
    }

    // Step 2: Check if user exists (MUST exist for PIN reset)
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const { data: existingUser, error: fetchError } = await supabase
      .from('users')
      .select('id, name')
      .eq('mobile', cleanedMobile)
      .single();

    if (fetchError || !existingUser) {
      return res.status(404).json({ error: 'User not found. Please register first.' });
    }

    // Step 3: Hash PIN
    const pinHash = hashPin(pin);

    // Step 4: Update PIN for existing user
    const { error: updateError } = await supabase
      .from('users')
      .update({
        password_hash: pinHash,
        pin: null,
        updated_at: new Date().toISOString(),
      })
      .eq('mobile', cleanedMobile);

    if (updateError) {
      console.error('Error resetting PIN:', updateError);
      return res.status(500).json({ error: 'Failed to reset PIN' });
    }

    const { data: verifyUser, error: verifyError } = await supabase
      .from('users')
      .select('id, password_hash')
      .eq('mobile', cleanedMobile)
      .single();

    if (verifyError || verifyUser?.password_hash !== pinHash) {
      console.error('PIN reset verification failed:', verifyError);
      return res.status(500).json({ error: 'PIN was not saved properly. Please try again.' });
    }

    return res.status(200).json({ 
      success: true,
      message: 'PIN reset successfully' 
    });
  } catch (error: any) {
    console.error('Error in reset-pin:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
