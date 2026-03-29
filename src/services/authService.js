import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import User from '../models/User.js';
import { nextSeq } from '../utils/sequence.js';
import { signAccessToken } from '../utils/jwt.js';
import * as captcha from './captchaService.js';
import * as email from './emailService.js';
import * as otpStore from './otpStore.js';

const CAPTCHA_THRESHOLD = 3;

function authResponse(user, accessToken, refreshToken) {
  return {
    accessToken,
    refreshToken,
    tokenType: 'Bearer',
    userId: user.idUser,
    username: user.username,
    email: user.email,
    fullName: user.fullName,
    role: user.roleName,
  };
}

function generateOtp() {
  return String(100000 + Math.floor(Math.random() * 900000));
}

export async function register(body) {
  if (await User.findOne({ username: body.username })) {
    throw new Error('Username đã tồn tại');
  }
  if (await User.findOne({ email: body.email })) {
    throw new Error('Email đã tồn tại');
  }
  const idUser = await nextSeq('user');
  const passwordHash = await bcrypt.hash(body.password, 10);
  const user = await User.create({
    idUser,
    username: body.username,
    email: body.email,
    passwordHash,
    fullName: body.fullName,
    soDienThoai: body.soDienThoai,
    roleName: 'USER',
    failedLoginAttempts: 0,
    isLocked: false,
    emailVerified: false,
  });
  const refreshToken = randomUUID();
  user.refreshToken = refreshToken;
  user.refreshTokenExpiry = new Date(Date.now() + 7 * 86400000);
  await user.save();
  const accessToken = signAccessToken(user.username, { userId: user.idUser, role: user.roleName });
  return authResponse(user, accessToken, refreshToken);
}

async function findByUsernameOrEmail(usernameOrEmail) {
  let u = await User.findOne({ username: usernameOrEmail });
  if (!u) u = await User.findOne({ email: usernameOrEmail });
  return u;
}

async function handleFailedLogin(user) {
  const failed = (user.failedLoginAttempts || 0) + 1;
  user.failedLoginAttempts = failed;
  if (failed >= 7) {
    user.isLocked = true;
    user.lockTimeHours = 1;
    user.lockedUntil = new Date(Date.now() + 60 * 60 * 1000);
    user.refreshToken = null;
    user.refreshTokenExpiry = null;
    await user.save();
    return 0;
  }
  await user.save();
  return 7 - failed;
}

export async function login(body) {
  const user = await findByUsernameOrEmail(body.usernameOrEmail);
  if (!user) {
    throw new Error('Tài khoản không tồn tại');
  }
  const fails = user.failedLoginAttempts || 0;
  if (fails >= CAPTCHA_THRESHOLD) {
    if (!body.captchaToken || body.captchaAnswer == null) {
      const ch = captcha.generateChallenge();
      return {
        requiresCaptcha: true,
        captchaToken: ch.captchaToken,
        captchaQuestion: ch.question,
      };
    }
    try {
      captcha.validateCaptcha(body.captchaToken, body.captchaAnswer);
    } catch (e) {
      const ch = captcha.generateChallenge();
      const err = new Error(`${e.message}|captcha|${ch.captchaToken}|${ch.question}`);
      err.captchaSplit = true;
      throw err;
    }
  }

  if (user.isLocked) {
    if (user.lockedUntil && user.lockedUntil < new Date()) {
      user.isLocked = false;
      user.lockedUntil = null;
      user.lockTimeHours = null;
      user.failedLoginAttempts = 0;
      await user.save();
    } else if (user.lockedUntil) {
      throw new Error(`Tài khoản đã bị khóa đến ${user.lockedUntil.toISOString()}`);
    } else {
      throw new Error('Tài khoản đã bị khóa');
    }
  }

  if (!user.passwordHash) {
    throw new Error('Username hoặc mật khẩu không đúng');
  }

  const match = await bcrypt.compare(body.password, user.passwordHash);
  if (!match) {
    const remaining = await handleFailedLogin(user);
    if (remaining <= 0) {
      throw new Error('Tài khoản đã bị khóa 1 tiếng do nhập sai mật khẩu quá 7 lần');
    }
    const newFails = user.failedLoginAttempts || 0;
    const baseMsg =
      remaining <= 3
        ? `Mật khẩu không đúng. Còn ${remaining} lần thử trước khi tài khoản bị khóa`
        : 'Username hoặc mật khẩu không đúng';
    if (newFails >= CAPTCHA_THRESHOLD) {
      const ch = captcha.generateChallenge();
      throw new Error(`${baseMsg}|captcha|${ch.captchaToken}|${ch.question}`);
    }
    throw new Error(baseMsg);
  }

  user.failedLoginAttempts = 0;
  const refreshToken = randomUUID();
  user.refreshToken = refreshToken;
  user.refreshTokenExpiry = new Date(Date.now() + 7 * 86400000);
  await user.save();
  const accessToken = signAccessToken(user.username, { userId: user.idUser, role: user.roleName });
  return authResponse(user, accessToken, refreshToken);
}

export async function refreshToken(refreshTokenStr) {
  const user = await User.findOne({ refreshToken: refreshTokenStr });
  if (!user) throw new Error('Refresh token không hợp lệ');
  if (!user.refreshTokenExpiry || user.refreshTokenExpiry < new Date()) {
    throw new Error('Refresh token đã hết hạn');
  }
  if (user.isLocked) throw new Error('Tài khoản đã bị khóa');
  const newRt = randomUUID();
  user.refreshToken = newRt;
  user.refreshTokenExpiry = new Date(Date.now() + 7 * 86400000);
  await user.save();
  const accessToken = signAccessToken(user.username, { userId: user.idUser, role: user.roleName });
  return authResponse(user, accessToken, newRt);
}

export async function logout(userId) {
  const user = await User.findOne({ idUser: userId });
  if (!user) throw new Error('Không tìm thấy người dùng');
  user.refreshToken = null;
  user.refreshTokenExpiry = null;
  await user.save();
}

export async function requestPasswordReset(body) {
  const user = await User.findOne({ email: body.email });
  if (!user) throw new Error('Email không tồn tại trong hệ thống');
  const otp = generateOtp();
  otpStore.putOtp(user.email, otp, Date.now() + 10 * 60 * 1000);
  try {
    await email.sendOtpEmail(user.email, otp);
  } catch (e) {
    console.error(e);
  }
}

export async function confirmPasswordReset(emailAddr, body) {
  const user = await User.findOne({ email: emailAddr });
  if (!user) throw new Error('Email không tồn tại');
  otpStore.verifyOtpWithAttempts(emailAddr, body.otp);
  user.passwordHash = await bcrypt.hash(body.newPassword, 10);
  user.failedLoginAttempts = 0;
  user.isLocked = false;
  user.lockedUntil = null;
  await user.save();
}

export async function sendEmailVerification(userId) {
  const user = await User.findOne({ idUser: userId });
  if (!user) throw new Error('Không tìm thấy người dùng');
  if (user.emailVerified) throw new Error('Email đã được xác thực');
  if (user.email.endsWith('.oauth')) {
    throw new Error('Email OAuth không hợp lệ. Vui lòng cập nhật email thật trong hồ sơ trước khi xác thực.');
  }
  const otp = generateOtp();
  const key = `verify_${user.email}`;
  otpStore.putOtp(key, otp, Date.now() + 10 * 60 * 1000);
  try {
    await email.sendEmailVerificationOtp(user.email, otp);
  } catch (e) {
    otpStore.removeOtp(key);
    throw new Error('Gửi email xác thực thất bại. Vui lòng thử lại.');
  }
}

export async function confirmEmailVerification(userId, otp) {
  const user = await User.findOne({ idUser: userId });
  if (!user) throw new Error('Không tìm thấy người dùng');
  const key = `verify_${user.email}`;
  try {
    otpStore.verifyOtpWithAttempts(key, otp);
  } catch (e) {
    if (e.message.includes('OTP không tồn tại')) throw new Error('Mã OTP không hợp lệ');
    throw e;
  }
  user.emailVerified = true;
  await user.save();
}

/** Ensure OAuth user exists or create; return User doc */
export async function upsertOAuthUser({
  provider,
  providerId,
  email,
  name,
}) {
  let user = await User.findOne({ oauthProvider: provider, oauthProviderId: providerId });
  if (!user && email) {
    user = await User.findOne({ email });
  }
  if (!user) {
    const idUser = await nextSeq('user');
    const base = (email ? email.split('@')[0] : providerId) + `_${provider.toLowerCase()}`;
    let username = base;
    let suffix = 1;
    while (await User.findOne({ username })) {
      username = `${base}${suffix}`;
      suffix += 1;
    }
    user = await User.create({
      idUser,
      username,
      email: email || `${providerId}@${provider.toLowerCase()}.oauth`,
      fullName: name || 'User',
      passwordHash: '',
      roleName: 'USER',
      isLocked: false,
      failedLoginAttempts: 0,
      emailVerified: true,
      oauthProvider: provider,
      oauthProviderId: providerId,
    });
  } else if (!user.oauthProvider) {
    user.oauthProvider = provider;
    user.oauthProviderId = providerId;
    await user.save();
  }
  return user;
}

export function mintTokenForUser(user) {
  return signAccessToken(user.username, { userId: user.idUser, role: user.roleName });
}
