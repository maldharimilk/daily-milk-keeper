import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { mobile } = req.body;

  if (!mobile) {
    return res.status(400).json({ error: 'Mobile number required' });
  }

  // Clean mobile number (remove non-digits)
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

    // Check if user exists
    const { data, error } = await supabase
      .from('users')
      .select('id, mobile, name, password_hash')
      .eq('mobile', cleanedMobile)
      .single();

    if (error && error.code !== 'PGRST116') {
      // PGRST116 = no rows returned (user doesn't exist)
      console.error('Error checking user:', error);
      return res.status(500).json({ error: 'Database error' });
    }

    // User exists if data is found (regardless of PIN)
    const exists = !!data;
    const hasPin = exists && !!data.password_hash;

    return res.status(200).json({ 
      exists,
      hasPin
    });
  } catch (error: any) {
    console.error('Error in check-user:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
