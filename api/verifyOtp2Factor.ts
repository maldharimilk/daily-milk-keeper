const SMS_API_KEY = process.env.SMS_API_KEY || '';

function isOtpMatched(data: Record<string, unknown>): boolean {
  return (
    data.Status === 'Success' &&
    (data.Details === 'OTP Matched' || data.details === 'OTP Matched')
  );
}

async function fetch2FactorJson(url: string): Promise<Record<string, unknown> | null> {
  const response = await fetch(url, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  });

  const responseText = await response.text();
  try {
    return JSON.parse(responseText) as Record<string, unknown>;
  } catch {
    console.error('2Factor response is not JSON:', responseText);
    return null;
  }
}

/** Verify AUTOGEN OTP via session id (preferred) or VERIFY3 fallback. */
export async function verifyOTPVia2Factor(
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
      console.log(`🔍 Verifying OTP via 2Factor session VERIFY for ${cleanedMobile}`);
      const sessionData = await fetch2FactorJson(sessionUrl);
      if (sessionData && isOtpMatched(sessionData)) {
        return { success: true, message: 'OTP verified successfully' };
      }
      if (sessionData) {
        console.log('Session VERIFY failed, trying VERIFY3 fallback:', sessionData);
      }
    }

    const verifyUrls = [
      `https://2factor.in/API/V1/${SMS_API_KEY}/SMS/VERIFY3/91${cleanedMobile}/${otp}`,
      `https://2factor.in/API/V1/${SMS_API_KEY}/SMS/VERIFY3/${cleanedMobile}/${otp}`,
    ];

    let lastError = 'OTP verification failed';

    for (const url of verifyUrls) {
      console.log(`🔍 Verifying OTP via 2Factor VERIFY3 for ${cleanedMobile}`);
      const data = await fetch2FactorJson(url);
      if (!data) {
        lastError = 'Invalid response from 2Factor.in';
        continue;
      }
      if (isOtpMatched(data)) {
        return { success: true, message: 'OTP verified successfully' };
      }
      lastError =
        (data.Details as string) ||
        (data.details as string) ||
        (data.Message as string) ||
        (data.message as string) ||
        'OTP verification failed';
    }

    return { success: false, message: lastError };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'OTP verification failed';
    console.error('2Factor OTP verification error:', error);
    return { success: false, message };
  }
}
