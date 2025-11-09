import { Router } from 'express';
import authRoutes from './auth.routes';
import otpRoutes from './otp.routes';
import doctorRoutes from './doctor.routes';
import appointmentRoutes from './appointment.routes';

const router = Router();

// API version
const API_VERSION = '/api/v1';

// Health check
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'API is running',
    timestamp: new Date().toISOString(),
  });
});

// Mount routes
router.use(`${API_VERSION}/auth`, authRoutes);
router.use(`${API_VERSION}/otp`, otpRoutes);
router.use(`${API_VERSION}/doctors`, doctorRoutes);
router.use(`${API_VERSION}/appointments`, appointmentRoutes);

export default router;
