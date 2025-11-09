import { Router } from 'express';
import { otpController } from '../controllers/otp.controller';
import { body } from 'express-validator';
import { validate } from '../middleware/validate.middleware';

const router = Router();

// Validation rules
const sendOTPValidation = [
  body('phone')
    .matches(/^(0|\+84)[0-9]{9}$/)
    .withMessage('Valid Vietnamese phone number is required'),
];

const verifyOTPValidation = [
  body('phone')
    .matches(/^(0|\+84)[0-9]{9}$/)
    .withMessage('Valid Vietnamese phone number is required'),
  body('otp')
    .isLength({ min: 6, max: 6 })
    .withMessage('OTP must be 6 digits'),
];

// Routes
router.post('/send', validate(sendOTPValidation), otpController.sendOTP);
router.post('/verify', validate(verifyOTPValidation), otpController.verifyOTP);

export default router;
