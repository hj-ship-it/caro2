import { Request, Response, NextFunction } from 'express';
import { otpService } from '../services/otp.service';

export class OTPController {
  async sendOTP(req: Request, res: Response, next: NextFunction) {
    try {
      const { phone, purpose = 'BOOKING' } = req.body;
      const ipAddress = req.ip;
      const userAgent = req.headers['user-agent'];

      const result = await otpService.sendOTP(phone, purpose, ipAddress, userAgent);

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async verifyOTP(req: Request, res: Response, next: NextFunction) {
    try {
      const { phone, otp, purpose = 'BOOKING' } = req.body;

      await otpService.verifyOTP(phone, otp, purpose);

      res.json({
        success: true,
        message: 'OTP verified successfully',
      });
    } catch (error) {
      next(error);
    }
  }
}

export const otpController = new OTPController();
