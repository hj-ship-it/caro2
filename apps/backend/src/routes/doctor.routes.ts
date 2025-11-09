import { Router } from 'express';
import { doctorController } from '../controllers/doctor.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { UserRole } from '@prisma/client';

const router = Router();

// Public routes
router.get('/', doctorController.getAllDoctors);
router.get('/booking/:bookingUrl', doctorController.getDoctorByBookingUrl);
router.get('/:id', doctorController.getDoctorById);
router.get('/:id/slots', doctorController.getAvailableSlots);

// Protected routes (Admin/Doctor only)
router.post(
  '/',
  authenticate,
  authorize(UserRole.ADMIN),
  doctorController.createDoctor
);

router.put(
  '/:id',
  authenticate,
  authorize(UserRole.ADMIN, UserRole.DOCTOR),
  doctorController.updateDoctor
);

router.delete(
  '/:id',
  authenticate,
  authorize(UserRole.ADMIN),
  doctorController.deleteDoctor
);

router.get(
  '/:id/qr-code',
  authenticate,
  authorize(UserRole.ADMIN, UserRole.DOCTOR),
  doctorController.generateQRCode
);

export default router;
