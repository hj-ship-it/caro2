import axios from 'axios';
import { config } from '../config/env';
import { logger } from '../utils/logger';
import { ApiError } from '../utils/api-error';

/**
 * Zalo API Service
 * Handles Zalo OTP and Official Account integrations
 */
class ZaloService {
  private accessToken: string | null = null;
  private tokenExpiry: Date | null = null;

  /**
   * Get Zalo access token
   */
  private async getAccessToken(): Promise<string> {
    // Check if token is still valid
    if (this.accessToken && this.tokenExpiry && this.tokenExpiry > new Date()) {
      return this.accessToken;
    }

    try {
      const response = await axios.post('https://oauth.zaloapp.com/v4/oa/access_token', {
        app_id: config.zalo.appId,
        secret_key: config.zalo.appSecret,
        grant_type: 'client_credentials',
      });

      this.accessToken = response.data.access_token;

      // Token expires in 90 days, but we'll refresh earlier
      const expiryDate = new Date();
      expiryDate.setDate(expiryDate.getDate() + 85);
      this.tokenExpiry = expiryDate;

      logger.info('Zalo access token refreshed');

      return this.accessToken;
    } catch (error: any) {
      logger.error('Failed to get Zalo access token:', error.response?.data || error.message);
      throw new ApiError(500, 'Failed to authenticate with Zalo');
    }
  }

  /**
   * Send OTP via Zalo
   * Note: This is a mock implementation. Real implementation depends on Zalo's OTP API
   */
  async sendOTP(phone: string, otp: string): Promise<boolean> {
    try {
      // In production, you would use Zalo's OTP Template API
      // For now, we'll log the OTP (in development only)
      if (config.nodeEnv === 'development') {
        logger.info(`[MOCK] Sending OTP to ${phone}: ${otp}`);
        return true;
      }

      const accessToken = await this.getAccessToken();

      // Send OTP using Zalo Official Account API
      const response = await axios.post(
        'https://openapi.zalo.me/v3.0/oa/message/transaction',
        {
          recipient: {
            phone: phone,
          },
          message: {
            attachment: {
              type: 'template',
              payload: {
                template_type: config.zalo.otpTemplateId,
                elements: [
                  {
                    otp_code: otp,
                  },
                ],
              },
            },
          },
        },
        {
          headers: {
            'Content-Type': 'application/json',
            access_token: accessToken,
          },
        }
      );

      if (response.data.error === 0) {
        logger.info(`OTP sent successfully to ${phone}`);
        return true;
      } else {
        logger.error('Failed to send OTP:', response.data);
        return false;
      }
    } catch (error: any) {
      logger.error('Error sending OTP via Zalo:', error.response?.data || error.message);
      throw new ApiError(500, 'Failed to send OTP');
    }
  }

  /**
   * Send booking confirmation notification
   */
  async sendBookingConfirmation(
    phone: string,
    data: {
      patientName: string;
      doctorName: string;
      appointmentDate: string;
      appointmentTime: string;
      bookingCode: string;
    }
  ): Promise<boolean> {
    try {
      // In development, just log
      if (config.nodeEnv === 'development') {
        logger.info(`[MOCK] Sending booking confirmation to ${phone}:`, data);
        return true;
      }

      const accessToken = await this.getAccessToken();

      // Send notification using Zalo Official Account API
      const message = `Xác nhận đặt lịch khám\n\n` +
        `Bệnh nhân: ${data.patientName}\n` +
        `Bác sĩ: ${data.doctorName}\n` +
        `Ngày: ${data.appointmentDate}\n` +
        `Giờ: ${data.appointmentTime}\n` +
        `Mã đặt lịch: ${data.bookingCode}\n\n` +
        `Vui lòng đến đúng giờ. Xin cảm ơn!`;

      const response = await axios.post(
        'https://openapi.zalo.me/v3.0/oa/message/cs',
        {
          recipient: {
            phone: phone,
          },
          message: {
            text: message,
          },
        },
        {
          headers: {
            'Content-Type': 'application/json',
            access_token: accessToken,
          },
        }
      );

      if (response.data.error === 0) {
        logger.info(`Booking confirmation sent to ${phone}`);
        return true;
      } else {
        logger.error('Failed to send booking confirmation:', response.data);
        return false;
      }
    } catch (error: any) {
      logger.error('Error sending booking confirmation:', error.response?.data || error.message);
      // Don't throw error, just log it
      return false;
    }
  }

  /**
   * Send appointment reminder
   */
  async sendAppointmentReminder(
    phone: string,
    data: {
      patientName: string;
      doctorName: string;
      appointmentDate: string;
      appointmentTime: string;
      timeUntil: string; // e.g., "1 ngày" or "2 giờ"
    }
  ): Promise<boolean> {
    try {
      // In development, just log
      if (config.nodeEnv === 'development') {
        logger.info(`[MOCK] Sending appointment reminder to ${phone}:`, data);
        return true;
      }

      const accessToken = await this.getAccessToken();

      const message = `Nhắc lịch khám\n\n` +
        `Kính gửi ${data.patientName},\n\n` +
        `Bạn có lịch khám với ${data.doctorName}\n` +
        `Vào lúc: ${data.appointmentTime}, ngày ${data.appointmentDate}\n` +
        `(Còn ${data.timeUntil})\n\n` +
        `Vui lòng đến đúng giờ. Xin cảm ơn!`;

      const response = await axios.post(
        'https://openapi.zalo.me/v3.0/oa/message/cs',
        {
          recipient: {
            phone: phone,
          },
          message: {
            text: message,
          },
        },
        {
          headers: {
            'Content-Type': 'application/json',
            access_token: accessToken,
          },
        }
      );

      if (response.data.error === 0) {
        logger.info(`Appointment reminder sent to ${phone}`);
        return true;
      } else {
        logger.error('Failed to send appointment reminder:', response.data);
        return false;
      }
    } catch (error: any) {
      logger.error('Error sending appointment reminder:', error.response?.data || error.message);
      return false;
    }
  }
}

export const zaloService = new ZaloService();
