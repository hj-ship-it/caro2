import { Request, Response, NextFunction } from 'express';
import { appointmentService } from '../services/appointment.service';
import { AuthRequest } from '../middleware/auth.middleware';

export class AppointmentController {
  async createAppointment(req: Request, res: Response, next: NextFunction) {
    try {
      const appointment = await appointmentService.createAppointment(req.body);

      res.status(201).json({
        success: true,
        data: appointment,
        message: 'Appointment created successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  async getAppointmentByCode(req: Request, res: Response, next: NextFunction) {
    try {
      const { bookingCode } = req.params;

      const appointment = await appointmentService.getAppointmentByCode(bookingCode);

      res.json({
        success: true,
        data: appointment,
      });
    } catch (error) {
      next(error);
    }
  }

  async getDoctorAppointments(req: Request, res: Response, next: NextFunction) {
    try {
      const { doctorId } = req.params;
      const { startDate, endDate, status } = req.query;

      const filters: any = {};
      if (startDate) filters.startDate = new Date(startDate as string);
      if (endDate) filters.endDate = new Date(endDate as string);
      if (status) filters.status = status;

      const appointments = await appointmentService.getDoctorAppointments(
        doctorId,
        filters
      );

      res.json({
        success: true,
        data: appointments,
      });
    } catch (error) {
      next(error);
    }
  }

  async getPatientAppointments(req: Request, res: Response, next: NextFunction) {
    try {
      const { phone } = req.query;

      if (!phone) {
        return res.status(400).json({
          success: false,
          message: 'Phone number is required',
        });
      }

      const appointments = await appointmentService.getPatientAppointments(
        phone as string
      );

      res.json({
        success: true,
        data: appointments,
      });
    } catch (error) {
      next(error);
    }
  }

  async cancelAppointment(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { bookingCode } = req.params;

      const appointment = await appointmentService.cancelAppointment(
        bookingCode,
        req.user?.userId
      );

      res.json({
        success: true,
        data: appointment,
        message: 'Appointment cancelled successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  async updateAppointmentStatus(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { bookingCode } = req.params;
      const { status } = req.body;

      const appointment = await appointmentService.updateAppointmentStatus(
        bookingCode,
        status,
        req.user?.userId
      );

      res.json({
        success: true,
        data: appointment,
        message: 'Appointment status updated successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  async getStatistics(req: Request, res: Response, next: NextFunction) {
    try {
      const { doctorId, startDate, endDate } = req.query;

      const stats = await appointmentService.getStatistics(
        doctorId as string,
        startDate ? new Date(startDate as string) : undefined,
        endDate ? new Date(endDate as string) : undefined
      );

      res.json({
        success: true,
        data: stats,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const appointmentController = new AppointmentController();
