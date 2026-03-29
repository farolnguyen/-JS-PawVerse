import { randomUUID } from 'crypto';

const store = new Map();
const EXPIRY_MS = 5 * 60 * 1000;

export function generateChallenge() {
  const a = Math.floor(Math.random() * 10) + 1;
  const b = Math.floor(Math.random() * 10) + 1;
  const answer = a + b;
  const captchaToken = randomUUID();
  const question = `${a} + ${b} = ?`;
  store.set(captchaToken, { answer, expiry: Date.now() + EXPIRY_MS });
  return { captchaToken, question };
}

export function validateCaptcha(token, answerStr) {
  if (token == null || answerStr == null) {
    throw new Error('Vui lòng nhập mã xác nhận CAPTCHA');
  }
  const entry = store.get(token);
  store.delete(token);
  if (!entry) {
    throw new Error('Mã CAPTCHA không hợp lệ hoặc đã hết hạn. Vui lòng tải lại');
  }
  if (Date.now() > entry.expiry) {
    throw new Error('Mã CAPTCHA đã hết hạn. Vui lòng tải lại');
  }
  let provided;
  try {
    provided = parseInt(String(answerStr).trim(), 10);
  } catch {
    throw new Error('Mã CAPTCHA phải là số');
  }
  if (provided !== entry.answer) {
    throw new Error('Mã CAPTCHA không đúng');
  }
}
