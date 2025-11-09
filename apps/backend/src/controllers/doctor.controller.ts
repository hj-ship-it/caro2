import { Request, Response, NextFunction } from 'express';
import { doctorService } from '../services/doctor.service';

export class DoctorController {
  async getAllDoctors(req: Request, res: Response, next: NextFunction) {
    try {
      const { clinicId } = req.query;

      const doctors = await doctorService.getAllDoctors(clinicId as string);

      res.json({
        success: true,
        data: doctors,
      });
    } catch (error) {
      next(error);
    }
  }

  async getDoctorByBookingUrl(req: Request, res: Response, next: NextFunction) {
    try {
      const { bookingUrl } = req.params;

      const doctor = await doctorService.getDoctorByBookingUrl(bookingUrl);

      res.json({
        success: true,
        data: doctor,
      });
    } catch (error) {
      next(error);
    }
  }

  async getDoctorById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;

      const doctor = await doctorService.getDoctorById(id);

      res.json({
        success: true,
        data: doctor,
      });
    } catch (error) {
      next(error);
    }
  }

  async getAvailableSlots(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { date } = req.query;

      if (!date) {
        return res.status(400).json({
          success: false,
          message: 'Date is required',
        });
      }

      const slots = await doctorService.getAvailableSlots(id, new Date(date as string));

      res.json({
        success: true,
        data: slots,
      });
    } catch (error) {
      next(error);
    }
  }

  async generateQRCode(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const baseUrl = `${req.protocol}://${req.get('host')}`;

      const qrCode = await doctorService.generateQRCode(id, baseUrl);

      res.json({
        success: true,
        data: { qrCode },
      });
    } catch (error) {
      next(error);
    }
  }

  async createDoctor(req: Request, res: Response, next: NextFunction) {
    try {
      const doctor = await doctorService.createDoctor(req.body);

      res.status(201).json({
        success: true,
        data: doctor,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateDoctor(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;

      const doctor = await doctorService.updateDoctor(id, req.body);

      res.json({
        success: true,
        data: doctor,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteDoctor(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;

      const result = await doctorService.deleteDoctor(id);

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const doctorController = new DoctorController();
