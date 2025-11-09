import { Router } from 'express';
import { appointmentController } from '../controllers/appointment.controller';
import { authenticate, authorize, optionalAuth } from '../middleware/auth.middleware';
import { UserRole } from '@prisma/client';
import { body } from 'express-validator';
import { validate } from '../middleware/validate.middleware';

const router = Router();

// Validation rules
const createAppointmentValidation = [
  body('doctorId').notEmpty().withMessage('Doctor ID is required'),
  body('appointmentDate').isISO8601().withMessage('Valid date is required'),
  body('startTime')
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Valid start time is required (HH:mm)'),
  body('endTime')
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Valid end time is required (HH:mm)'),
  body('patientInfo.fullName').notEmpty().withMessage('Patient name is required'),
  body('patientInfo.phone')
    .matches(/^(0|\+84)[0-9]{9}$/)
    .withMessage('Valid Vietnamese phone number is required'),
  body('patientInfo.gender')
    .isIn(['MALE', 'FEMALE', 'OTHER'])
    .withMessage('Valid gender is required'),
  body('patientInfo.yearOfBirth')
    .isInt({ min: 1900, max: new Date().getFullYear() })
    .withMessage('Valid year of birth is required'),
];

// Public routes
router.post(
  '/',
  validate(createAppointmentValidation),
  appointmentController.createAppointment
);

router.get('/code/:bookingCode', appointmentController.getAppointmentByCode);

router.get('/patient', appointmentController.getPatientAppointments);

// Protected routes
router.get(
  '/doctor/:doctorId',
  authenticate,
  authorize(UserRole.ADMIN, UserRole.DOCTOR),
  appointmentController.getDoctorAppointments
);

router.put(
  '/:bookingCode/cancel',
  optionalAuth,
  appointmentController.cancelAppointment
);

router.put(
  '/:bookingCode/status',
  authenticate,
  authorize(UserRole.ADMIN, UserRole.DOCTOR),
  appointmentController.updateAppointmentStatus
);

router.get(
  '/statistics',
  authenticate,
  authorize(UserRole.ADMIN, UserRole.DOCTOR),
  appointmentController.getStatistics
);

export default router;
