import type { VercelRequest, VercelResponse } from '@vercel/node';

const SMS_API_KEY = process.env.SMS_API_KEY || '';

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

    const verifyResult = await verifyOTPVia2Factor(cleanedMobile, otpStr, sessionId);

    if (verifyResult.success) {
      return res.status(200).json({
        success: true,
        message: verifyResult.message || 'OTP verified successfully',
      });
    }

    return res.status(400).json({
      success: false,
      error: verifyResult.message || 'OTP mismatch or expired',
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return res.status(500).json({ error: 'Failed to verify OTP', message });
  }
}
