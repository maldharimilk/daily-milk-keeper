import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Hash PIN using SHA-256 (same as frontend)
function hashPin(pin: string): string {
  return crypto.createHash('sha256').update(pin).digest('hex');
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { mobile, pin, language } = req.body;

  if (!mobile || !pin) {
    return res.status(400).json({ error: 'Mobile and PIN are required' });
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
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get user from database
    const { data: user, error } = await supabase
      .from('users')
      .select('id, mobile, name, password_hash, language, subscription_status, subscription_plan, subscription_expiry, subscription_start_date, business_name')
      .eq('mobile', cleanedMobile)
      .single();

    if (error || !user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!user.password_hash) {
      return res.status(400).json({ error: 'PIN not set. Please register first.' });
    }

    // Hash the input PIN and compare
    const inputPinHash = hashPin(pin);

    if (inputPinHash !== user.password_hash) {
      return res.status(401).json({ error: 'Invalid PIN' });
    }

    // Update language if provided and different from stored
    if (language && (language === 'en' || language === 'gu') && user.language !== language) {
      await supabase
        .from('users')
        .update({ 
          language: language,
          updated_at: new Date().toISOString()
        })
        .eq('mobile', cleanedMobile);
    }

    // Get updated user data
    const { data: updatedUser } = await supabase
      .from('users')
      .select('id, mobile, name, password_hash, language, subscription_status, subscription_plan, subscription_expiry, subscription_start_date, business_name')
      .eq('mobile', cleanedMobile)
      .single();

    const finalUser = updatedUser || user;

    // Login successful - return user data
    return res.status(200).json({ 
      success: true,
      user: {
        mobile: finalUser.mobile,
        name: finalUser.name,
        language: finalUser.language || language || 'en', // Use updated language or provided language
        subscriptionStatus: finalUser.subscription_status || 'inactive',
        subscriptionPlan: finalUser.subscription_plan,
        subscriptionExpiry: finalUser.subscription_expiry,
        subscriptionStartDate: finalUser.subscription_start_date,
        businessName: finalUser.business_name,
      }
    });
  } catch (error: any) {
    console.error('Error in login-with-pin:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
