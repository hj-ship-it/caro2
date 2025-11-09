import { prisma } from '../config/prisma';
import { generateOTP, hashOTP, verifyOTP, getOTPExpiry } from '../utils/otp';
import { zaloService } from './zalo.service';
import { ApiError } from '../utils/api-error';
import { logger } from '../utils/logger';
import { config } from '../config/env';

export class OTPService {
  /**
   * Send OTP to phone number
   */
  async sendOTP(
    phone: string,
    purpose: string = 'BOOKING',
    ipAddress?: string,
    userAgent?: string
  ) {
    // Check rate limiting - prevent sending too many OTPs
    const recentOTP = await prisma.oTPLog.findFirst({
      where: {
        phone,
        createdAt: {
          gte: new Date(Date.now() - config.otp.resendDelaySeconds * 1000),
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (recentOTP) {
      const secondsLeft = Math.ceil(
        (config.otp.resendDelaySeconds * 1000 - (Date.now() - recentOTP.createdAt.getTime())) / 1000
      );
      throw ApiError.badRequest(`Please wait ${secondsLeft} seconds before requesting a new OTP`);
    }

    // Generate OTP
    const otp = generateOTP();
    logger.info(`Generated OTP for ${phone}: ${otp} (Development only)`);

    // Hash OTP before storing
    const hashedOTP = await hashOTP(otp);

    // Save OTP to database
    await prisma.oTPLog.create({
      data: {
        phone,
        otp: hashedOTP,
        expiresAt: getOTPExpiry(),
        purpose,
        ipAddress,
        userAgent,
      },
    });

    // Send OTP via Zalo
    try {
      await zaloService.sendOTP(phone, otp);
    } catch (error) {
      logger.error('Failed to send OTP via Zalo:', error);
      // In development, we don't throw error, just log it
      if (config.nodeEnv !== 'development') {
        throw ApiError.internal('Failed to send OTP');
      }
    }

    return {
      message: 'OTP sent successfully',
      expiresIn: config.otp.expiryMinutes * 60, // in seconds
      // In development, return OTP for testing
      ...(config.nodeEnv === 'development' && { otp }),
    };
  }

  /**
   * Verify OTP
   */
  async verifyOTP(phone: string, otp: string, purpose: string = 'BOOKING'): Promise<boolean> {
    // Find the most recent unverified OTP
    const otpLog = await prisma.oTPLog.findFirst({
      where: {
        phone,
        purpose,
        verified: false,
        expiresAt: {
          gt: new Date(),
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (!otpLog) {
      throw ApiError.badRequest('Invalid or expired OTP');
    }

    // Verify OTP
    const isValid = await verifyOTP(otp, otpLog.otp);

    if (!isValid) {
      throw ApiError.badRequest('Invalid OTP');
    }

    // Mark OTP as verified
    await prisma.oTPLog.update({
      where: { id: otpLog.id },
      data: { verified: true },
    });

    return true;
  }

  /**
   * Check if phone has verified OTP recently (within last 10 minutes)
   */
  async hasRecentVerifiedOTP(phone: string, purpose: string = 'BOOKING'): Promise<boolean> {
    const verifiedOTP = await prisma.oTPLog.findFirst({
      where: {
        phone,
        purpose,
        verified: true,
        createdAt: {
          gte: new Date(Date.now() - 10 * 60 * 1000), // 10 minutes
        },
      },
    });

    return !!verifiedOTP;
  }

  /**
   * Clean up expired OTPs (should be run periodically)
   */
  async cleanupExpiredOTPs() {
    const result = await prisma.oTPLog.deleteMany({
      where: {
        expiresAt: {
          lt: new Date(),
        },
        verified: true,
      },
    });

    logger.info(`Cleaned up ${result.count} expired OTPs`);
    return result.count;
  }
}

export const otpService = new OTPService();
