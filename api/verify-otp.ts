// Vercel Serverless Function for verifying OTP using 2Factor.in VERIFY3
// Works with AUTOGEN endpoint (where 2Factor.in generates the OTP)

import type { VercelRequest, VercelResponse } from '@vercel/node';

const SMS_API_KEY = process.env.SMS_API_KEY || '';

// Verify OTP using 2Factor.in VERIFY3 endpoint
async function verifyOTPVia2Factor(mobile: string, otp: string): Promise<{ success: boolean; message?: string }> {
  try {
    if (!SMS_API_KEY) {
      return { success: false, message: '2Factor.in API key not configured' };
    }

    // 2Factor.in VERIFY3 endpoint: /API/V1/{api_key}/SMS/VERIFY3/{phone}/{otp}
    // Phone format: Try both formats - 91XXXXXXXXXX and just XXXXXXXXXX
    // VERIFY3 works with AUTOGEN (when 2Factor.in generates the OTP)
    // Try with country code first (91XXXXXXXXXX)
    let url = `https://2factor.in/API/V1/${SMS_API_KEY}/SMS/VERIFY3/91${mobile}/${otp}`;
    
    console.log(`🔍 Verifying OTP via 2Factor.in VERIFY3 for ${mobile}`);
    console.log(`🔍 OTP: ${otp}`);
    console.log(`🔍 Phone (with country code): 91${mobile}`);
    console.log(`🔍 API URL: ${url.replace(SMS_API_KEY, '***')}`);
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const responseText = await response.text();
    console.log('2Factor.in VERIFY3 Raw Response:', responseText);
    
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      console.error('2Factor.in VERIFY3 Response is not JSON:', responseText);
      return { success: false, message: `Invalid response from 2Factor.in: ${responseText}` };
    }
    
    console.log('2Factor.in VERIFY3 Parsed Response:', JSON.stringify(data, null, 2));
    
    // 2Factor.in returns Status: "Success" with Details: "OTP Matched" on success
    // Status: "Error" with Details: "OTP Mismatch" on failure
    if (data.Status === 'Success' && (data.Details === 'OTP Matched' || data.details === 'OTP Matched')) {
      return { success: true, message: 'OTP verified successfully' };
    } else {
      // If verification fails with country code, try without country code
      const errorMsg = data.Details || data.details || data.Message || data.message || 'OTP verification failed';
      console.error(`❌ VERIFY3 failed with country code. Error: ${errorMsg}`);
      console.log(`🔍 Trying VERIFY3 without country code...`);
      
      // Try without country code (just 10 digits)
      const urlWithoutCountry = `https://2factor.in/API/V1/${SMS_API_KEY}/SMS/VERIFY3/${mobile}/${otp}`;
      console.log(`🔍 API URL (no country code): ${urlWithoutCountry.replace(SMS_API_KEY, '***')}`);
      
      try {
        const response2 = await fetch(urlWithoutCountry, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        const responseText2 = await response2.text();
        console.log('2Factor.in VERIFY3 Raw Response (no country code):', responseText2);
        
        let data2;
        try {
          data2 = JSON.parse(responseText2);
          console.log('2Factor.in VERIFY3 Parsed Response (no country code):', JSON.stringify(data2, null, 2));
          
          if (data2.Status === 'Success' && (data2.Details === 'OTP Matched' || data2.details === 'OTP Matched')) {
            return { success: true, message: 'OTP verified successfully' };
          }
        } catch (e) {
          console.error('2Factor.in VERIFY3 Response (no country code) is not JSON:', responseText2);
        }
      } catch (error2) {
        console.error('2Factor.in VERIFY3 Error (no country code):', error2);
      }
      
      return { 
        success: false, 
        message: errorMsg
      };
    }
  } catch (error: any) {
    console.error('2Factor.in VERIFY3 Error:', error);
    return { 
      success: false, 
      message: error.message || 'Failed to verify OTP' 
    };
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { mobile, otp } = req.body;

    if (!mobile || !otp) {
      return res.status(400).json({ error: 'Mobile and OTP are required' });
    }

    const cleanedMobile = String(mobile).replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(cleanedMobile)) {
      return res.status(400).json({ error: 'Invalid mobile number' });
    }

    const otpStr = String(otp);

    // Validate OTP format
    if (!/^\d{6}$/.test(otpStr)) {
      return res.status(400).json({ error: 'Invalid OTP format. OTP must be 6 digits.' });
    }

    // Verify OTP using 2Factor.in VERIFY3 (works with AUTOGEN)
    console.log(`🔍 Verifying OTP for ${cleanedMobile}`);
    const verifyResult = await verifyOTPVia2Factor(cleanedMobile, otpStr);

    if (verifyResult.success) {
      console.log(`✅ OTP verified successfully for ${cleanedMobile}`);
      return res.status(200).json({ 
        success: true, 
        message: verifyResult.message || 'OTP verified successfully' 
      });
    }

    // OTP verification failed
    console.log(`❌ OTP verification failed for ${cleanedMobile}: ${verifyResult.message || 'Invalid OTP'}`);
    return res.status(400).json({ 
      success: false, 
      error: verifyResult.message || 'OTP mismatch or expired' 
    });
  } catch (error: any) {
    console.error('Error in verify-otp API:', error);
    return res.status(500).json({ 
      error: 'Failed to verify OTP', 
      message: error.message 
    });
  }
}
