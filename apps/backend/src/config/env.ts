import dotenv from 'dotenv';

dotenv.config();

export const config = {
  // Server
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '4000', 10),

  // Database
  databaseUrl: process.env.DATABASE_URL || '',

  // JWT
  jwt: {
    secret: process.env.JWT_SECRET || 'your-secret-key',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  // Redis
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',

  // Zalo
  zalo: {
    appId: process.env.ZALO_APP_ID || '',
    appSecret: process.env.ZALO_APP_SECRET || '',
    oaId: process.env.ZALO_OA_ID || '',
    otpTemplateId: process.env.ZALO_OTP_TEMPLATE_ID || '',
  },

  // CORS
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',

  // Rate Limiting
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15 minutes
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
  },

  // OTP
  otp: {
    length: parseInt(process.env.OTP_LENGTH || '6', 10),
    expiryMinutes: parseInt(process.env.OTP_EXPIRY_MINUTES || '5', 10),
    resendDelaySeconds: parseInt(process.env.OTP_RESEND_DELAY_SECONDS || '60', 10),
  },

  // Appointment
  appointment: {
    minBookingAdvanceHours: parseInt(process.env.MIN_BOOKING_ADVANCE_HOURS || '2', 10),
    maxBookingAdvanceDays: parseInt(process.env.MAX_BOOKING_ADVANCE_DAYS || '30', 10),
  },
};
