/** In-memory OTP store (parity with Spring singleton AuthService maps). */
const otpStorage = new Map();
const otpExpiry = new Map();
const otpAttempts = new Map();
const MAX_OTP_ATTEMPTS = 5;

export function putOtp(key, otp, expiresAtMs) {
  otpStorage.set(key, otp);
  otpExpiry.set(key, expiresAtMs);
  otpAttempts.delete(key);
}

export function verifyOtpWithAttempts(key, otp, { onFail } = {}) {
  const stored = otpStorage.get(key);
  const exp = otpExpiry.get(key);
  if (!stored) {
    throw new Error('OTP không tồn tại. Vui lòng yêu cầu OTP mới');
  }
  if (!exp || Date.now() > exp) {
    otpStorage.delete(key);
    otpExpiry.delete(key);
    otpAttempts.delete(key);
    throw new Error('OTP đã hết hạn. Vui lòng yêu cầu OTP mới');
  }
  if (stored !== otp) {
    const att = (otpAttempts.get(key) || 0) + 1;
    if (att >= MAX_OTP_ATTEMPTS) {
      otpStorage.delete(key);
      otpExpiry.delete(key);
      otpAttempts.delete(key);
      throw new Error(`OTP bị hủy sau ${MAX_OTP_ATTEMPTS} lần nhập sai. Vui lòng yêu cầu OTP mới`);
    }
    otpAttempts.set(key, att);
    const remaining = MAX_OTP_ATTEMPTS - att;
    if (onFail) onFail(remaining);
    throw new Error(`OTP không hợp lệ. Còn ${remaining} lần thử`);
  }
  otpStorage.delete(key);
  otpExpiry.delete(key);
  otpAttempts.delete(key);
}

export function removeOtp(key) {
  otpStorage.delete(key);
  otpExpiry.delete(key);
  otpAttempts.delete(key);
}
