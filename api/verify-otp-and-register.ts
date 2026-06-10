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

  const { mobile, otp, name, pin, sessionId } = req.body;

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
    const otpResult = await verifyOTPVia2Factor(cleanedMobile, String(otp), sessionId);
    if (!otpResult.success) {
      return res.status(400).json({ error: otpResult.message || 'Invalid OTP' });
    }

    // Step 2: Check if user already exists
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const { data: existingUser, error: fetchError } = await supabase
      .from('users')
      .select('id, password_hash, name')
      .eq('mobile', cleanedMobile)
      .maybeSingle(); // Use maybeSingle() to avoid error if user doesn't exist

    // Step 3: Hash PIN (using SHA-256 to match frontend)
    const pinHash = hashPin(pin);

    // Step 4: Handle user creation or update
    // ✅ AUTO-FIX: If user exists but password_hash is NULL, update it instead of failing
    if (existingUser) {
      // Case 1: User exists WITH password_hash → Block registration (use login or reset-pin)
      if (existingUser.password_hash) {
        return res.status(409).json({ 
          error: 'User already exists. Please login with PIN or use "Forgot PIN" to reset.',
          code: 'USER_EXISTS'
        });
      }
      
      // Case 2: User exists WITHOUT password_hash → Update to set password_hash (AUTO-FIX)
      console.log(`⚠️ User ${cleanedMobile} exists but password_hash is NULL. Updating password_hash...`);
      
      const updateData: any = {
        password_hash: pinHash,
        updated_at: new Date().toISOString(),
      };
      
      // Update name if provided and different
      if (name && name.trim() && name.trim() !== existingUser.name) {
        updateData.name = name.trim();
      }
      
      const { error: updateError } = await supabase
        .from('users')
        .update(updateData)
        .eq('mobile', cleanedMobile);

      if (updateError) {
        console.error('Error updating user password_hash:', updateError);
        return res.status(500).json({ error: 'Failed to update PIN. Please try again.' });
      }

      // ✅ VERIFY: Confirm password_hash was saved correctly
      const { data: verifyUser, error: verifyError } = await supabase
        .from('users')
        .select('id, password_hash')
        .eq('mobile', cleanedMobile)
        .single();

      if (verifyError || !verifyUser?.password_hash) {
        console.error('❌ CRITICAL: password_hash was NOT saved after update!', verifyError);
        return res.status(500).json({ 
          error: 'PIN was not saved properly. Please contact support.',
          code: 'VERIFICATION_FAILED'
        });
      }

      console.log(`✅ Successfully updated password_hash for user ${cleanedMobile}`);
      
      return res.status(200).json({ 
        success: true,
        message: 'PIN set successfully' 
      });
    }

    // Case 3: User doesn't exist → Create new user
    const userData: any = {
      mobile: cleanedMobile,
      password_hash: pinHash,
    };
    
    // Add name if provided
    if (name && name.trim()) {
      userData.name = name.trim();
    }
    
    const { error: insertError } = await supabase
      .from('users')
      .insert(userData);

    if (insertError) {
      console.error('❌ Error creating user:', insertError);
      return res.status(500).json({ error: 'Failed to create user: ' + insertError.message });
    }

    // ✅ VERIFY: Confirm password_hash was saved correctly
    const { data: verifyNewUser, error: verifyNewError } = await supabase
      .from('users')
      .select('id, password_hash')
      .eq('mobile', cleanedMobile)
      .single();

    if (verifyNewError || !verifyNewUser?.password_hash) {
      console.error('❌ CRITICAL: password_hash was NOT saved after insert!', verifyNewError);
      return res.status(500).json({ 
        error: 'PIN was not saved properly. Please contact support.',
        code: 'VERIFICATION_FAILED'
      });
    }

    console.log(`✅ Successfully created user ${cleanedMobile} with password_hash`);
    
    return res.status(200).json({ 
      success: true,
      message: 'User registered successfully' 
    });
  } catch (error: any) {
    console.error('Error in verify-otp-and-register:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
