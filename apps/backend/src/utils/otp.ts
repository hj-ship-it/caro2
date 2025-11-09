import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { config } from '../config/env';

/**
 * Generate a random OTP code
 */
export const generateOTP = (length: number = config.otp.length): string => {
  const digits = '0123456789';
  let otp = '';

  for (let i = 0; i < length; i++) {
    otp += digits[crypto.randomInt(0, digits.length)];
  }

  return otp;
};

/**
 * Hash OTP before storing in database
 */
export const hashOTP = async (otp: string): Promise<string> => {
  return bcrypt.hash(otp, 10);
};

/**
 * Verify OTP against hash
 */
export const verifyOTP = async (otp: string, hash: string): Promise<boolean> => {
  return bcrypt.compare(otp, hash);
};

/**
 * Get OTP expiry date
 */
export const getOTPExpiry = (): Date => {
  const now = new Date();
  now.setMinutes(now.getMinutes() + config.otp.expiryMinutes);
  return now;
};
