import { prisma } from '../config/prisma';
import { ApiError } from '../utils/api-error';
import { generateBookingCode } from '../utils/booking-code';
import { zaloService } from './zalo.service';
import { logger } from '../utils/logger';
import { AppointmentStatus, Gender } from '@prisma/client';
import { config } from '../config/env';

export class AppointmentService {
  /**
   * Create new appointment (with double booking prevention)
   */
  async createAppointment(data: {
    doctorId: string;
    appointmentDate: Date;
    startTime: string;
    endTime: string;
    patientInfo: {
      fullName: string;
      phone: string;
      zaloPhone?: string;
      gender: Gender;
      yearOfBirth: number;
      reason?: string;
      notes?: string;
    };
  }) {
    // Validate appointment date (must be in the future)
    const now = new Date();
    const appointmentDateTime = new Date(
      `${data.appointmentDate.toISOString().split('T')[0]}T${data.startTime}:00`
    );

    // Check minimum advance booking time
    const minAdvanceMs = config.appointment.minBookingAdvanceHours * 60 * 60 * 1000;
    if (appointmentDateTime.getTime() - now.getTime() < minAdvanceMs) {
      throw ApiError.badRequest(
        `Appointment must be booked at least ${config.appointment.minBookingAdvanceHours} hours in advance`
      );
    }

    // Check maximum advance booking time
    const maxAdvanceMs = config.appointment.maxBookingAdvanceDays * 24 * 60 * 60 * 1000;
    if (appointmentDateTime.getTime() - now.getTime() > maxAdvanceMs) {
      throw ApiError.badRequest(
        `Appointment cannot be booked more than ${config.appointment.maxBookingAdvanceDays} days in advance`
      );
    }

    // Use transaction to prevent race conditions (double booking)
    const result = await prisma.$transaction(async (tx) => {
      // Check if slot is still available (with row locking)
      const existingAppointment = await tx.appointment.findFirst({
        where: {
          doctorId: data.doctorId,
          appointmentDate: {
            equals: new Date(data.appointmentDate.toISOString().split('T')[0]),
          },
          startTime: data.startTime,
          endTime: data.endTime,
          status: {
            in: ['PENDING', 'CONFIRMED'],
          },
        },
      });

      if (existingAppointment) {
        throw ApiError.conflict('This time slot is no longer available');
      }

      // Find or create patient
      let patient = await tx.patient.findFirst({
        where: {
          phone: data.patientInfo.phone,
        },
      });

      if (!patient) {
        patient = await tx.patient.create({
          data: {
            fullName: data.patientInfo.fullName,
            phone: data.patientInfo.phone,
            zaloPhone: data.patientInfo.zaloPhone || data.patientInfo.phone,
            gender: data.patientInfo.gender,
            yearOfBirth: data.patientInfo.yearOfBirth,
          },
        });
      }

      // Generate unique booking code
      let bookingCode = generateBookingCode();
      let codeExists = await tx.appointment.findUnique({
        where: { bookingCode },
      });

      while (codeExists) {
        bookingCode = generateBookingCode();
        codeExists = await tx.appointment.findUnique({
          where: { bookingCode },
        });
      }

      // Create appointment
      const appointment = await tx.appointment.create({
        data: {
          doctorId: data.doctorId,
          patientId: patient.id,
          appointmentDate: new Date(data.appointmentDate.toISOString().split('T')[0]),
          startTime: data.startTime,
          endTime: data.endTime,
          reason: data.patientInfo.reason,
          notes: data.patientInfo.notes,
          bookingCode,
          status: AppointmentStatus.CONFIRMED,
        },
        include: {
          doctor: {
            include: {
              user: true,
              clinic: true,
            },
          },
          patient: true,
        },
      });

      return appointment;
    });

    // Send confirmation via Zalo (async, don't wait for it)
    this.sendBookingConfirmation(result).catch((error) => {
      logger.error('Failed to send booking confirmation:', error);
    });

    return result;
  }

  /**
   * Get appointment by booking code
   */
  async getAppointmentByCode(bookingCode: string) {
    const appointment = await prisma.appointment.findUnique({
      where: { bookingCode },
      include: {
        doctor: {
          include: {
            user: true,
            clinic: true,
          },
        },
        patient: true,
      },
    });

    if (!appointment) {
      throw ApiError.notFound('Appointment not found');
    }

    return appointment;
  }

  /**
   * Get appointments for a doctor
   */
  async getDoctorAppointments(
    doctorId: string,
    filters?: {
      startDate?: Date;
      endDate?: Date;
      status?: AppointmentStatus;
    }
  ) {
    const where: any = { doctorId };

    if (filters?.startDate || filters?.endDate) {
      where.appointmentDate = {};
      if (filters.startDate) {
        where.appointmentDate.gte = filters.startDate;
      }
      if (filters.endDate) {
        where.appointmentDate.lte = filters.endDate;
      }
    }

    if (filters?.status) {
      where.status = filters.status;
    }

    const appointments = await prisma.appointment.findMany({
      where,
      include: {
        doctor: {
          include: {
            user: true,
          },
        },
        patient: true,
      },
      orderBy: [
        { appointmentDate: 'asc' },
        { startTime: 'asc' },
      ],
    });

    return appointments;
  }

  /**
   * Get appointments for a patient (by phone)
   */
  async getPatientAppointments(phone: string) {
    const patient = await prisma.patient.findFirst({
      where: { phone },
    });

    if (!patient) {
      return [];
    }

    const appointments = await prisma.appointment.findMany({
      where: { patientId: patient.id },
      include: {
        doctor: {
          include: {
            user: true,
            clinic: true,
          },
        },
      },
      orderBy: [
        { appointmentDate: 'desc' },
        { startTime: 'desc' },
      ],
    });

    return appointments;
  }

  /**
   * Cancel appointment
   */
  async cancelAppointment(bookingCode: string, cancelledBy?: string) {
    const appointment = await prisma.appointment.findUnique({
      where: { bookingCode },
      include: {
        doctor: {
          include: {
            user: true,
            clinic: true,
          },
        },
        patient: true,
      },
    });

    if (!appointment) {
      throw ApiError.notFound('Appointment not found');
    }

    if (appointment.status === AppointmentStatus.CANCELLED) {
      throw ApiError.badRequest('Appointment is already cancelled');
    }

    if (appointment.status === AppointmentStatus.COMPLETED) {
      throw ApiError.badRequest('Cannot cancel completed appointment');
    }

    // Update appointment status
    const updated = await prisma.appointment.update({
      where: { bookingCode },
      data: {
        status: AppointmentStatus.CANCELLED,
      },
      include: {
        doctor: {
          include: {
            user: true,
            clinic: true,
          },
        },
        patient: true,
      },
    });

    // Log the cancellation
    if (cancelledBy) {
      await prisma.auditLog.create({
        data: {
          userId: cancelledBy,
          action: 'CANCEL_APPOINTMENT',
          entity: 'Appointment',
          entityId: appointment.id,
          changes: {
            bookingCode: appointment.bookingCode,
            previousStatus: appointment.status,
            newStatus: AppointmentStatus.CANCELLED,
          },
        },
      });
    }

    return updated;
  }

  /**
   * Update appointment status
   */
  async updateAppointmentStatus(
    bookingCode: string,
    status: AppointmentStatus,
    updatedBy?: string
  ) {
    const appointment = await prisma.appointment.update({
      where: { bookingCode },
      data: { status },
      include: {
        doctor: {
          include: {
            user: true,
            clinic: true,
          },
        },
        patient: true,
      },
    });

    // Log the update
    if (updatedBy) {
      await prisma.auditLog.create({
        data: {
          userId: updatedBy,
          action: 'UPDATE_APPOINTMENT_STATUS',
          entity: 'Appointment',
          entityId: appointment.id,
          changes: {
            bookingCode: appointment.bookingCode,
            newStatus: status,
          },
        },
      });
    }

    return appointment;
  }

  /**
   * Send booking confirmation notification
   */
  private async sendBookingConfirmation(appointment: any) {
    const date = new Date(appointment.appointmentDate).toLocaleDateString('vi-VN');

    await zaloService.sendBookingConfirmation(
      appointment.patient.zaloPhone || appointment.patient.phone,
      {
        patientName: appointment.patient.fullName,
        doctorName: appointment.doctor.user.fullName,
        appointmentDate: date,
        appointmentTime: appointment.startTime,
        bookingCode: appointment.bookingCode,
      }
    );
  }

  /**
   * Send appointment reminders (to be called by cron job)
   */
  async sendReminders() {
    const now = new Date();

    // Find appointments for tomorrow (1 day reminder)
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const tomorrowAppointments = await prisma.appointment.findMany({
      where: {
        appointmentDate: {
          equals: new Date(tomorrow.toISOString().split('T')[0]),
        },
        status: AppointmentStatus.CONFIRMED,
        reminderSent1Day: false,
      },
      include: {
        doctor: {
          include: {
            user: true,
          },
        },
        patient: true,
      },
    });

    // Send 1-day reminders
    for (const apt of tomorrowAppointments) {
      try {
        await zaloService.sendAppointmentReminder(
          apt.patient.zaloPhone || apt.patient.phone,
          {
            patientName: apt.patient.fullName,
            doctorName: apt.doctor.user.fullName,
            appointmentDate: new Date(apt.appointmentDate).toLocaleDateString('vi-VN'),
            appointmentTime: apt.startTime,
            timeUntil: '1 ngày',
          }
        );

        await prisma.appointment.update({
          where: { id: apt.id },
          data: { reminderSent1Day: true },
        });

        logger.info(`Sent 1-day reminder for appointment ${apt.bookingCode}`);
      } catch (error) {
        logger.error(`Failed to send 1-day reminder for ${apt.bookingCode}:`, error);
      }
    }

    // Find appointments in 2 hours (2 hour reminder)
    const in2Hours = new Date(now.getTime() + 2 * 60 * 60 * 1000);

    const upcomingAppointments = await prisma.appointment.findMany({
      where: {
        appointmentDate: {
          equals: new Date(now.toISOString().split('T')[0]),
        },
        status: AppointmentStatus.CONFIRMED,
        reminderSent2Hours: false,
      },
      include: {
        doctor: {
          include: {
            user: true,
          },
        },
        patient: true,
      },
    });

    // Filter appointments that are about 2 hours away
    const filtered = upcomingAppointments.filter((apt) => {
      const aptTime = new Date(
        `${apt.appointmentDate.toISOString().split('T')[0]}T${apt.startTime}:00`
      );
      const diffMs = aptTime.getTime() - now.getTime();
      const diffHours = diffMs / (1000 * 60 * 60);
      return diffHours >= 1.5 && diffHours <= 2.5;
    });

    // Send 2-hour reminders
    for (const apt of filtered) {
      try {
        await zaloService.sendAppointmentReminder(
          apt.patient.zaloPhone || apt.patient.phone,
          {
            patientName: apt.patient.fullName,
            doctorName: apt.doctor.user.fullName,
            appointmentDate: new Date(apt.appointmentDate).toLocaleDateString('vi-VN'),
            appointmentTime: apt.startTime,
            timeUntil: '2 giờ',
          }
        );

        await prisma.appointment.update({
          where: { id: apt.id },
          data: { reminderSent2Hours: true },
        });

        logger.info(`Sent 2-hour reminder for appointment ${apt.bookingCode}`);
      } catch (error) {
        logger.error(`Failed to send 2-hour reminder for ${apt.bookingCode}:`, error);
      }
    }

    return {
      oneDayReminders: tomorrowAppointments.length,
      twoHourReminders: filtered.length,
    };
  }

  /**
   * Get appointment statistics for admin dashboard
   */
  async getStatistics(doctorId?: string, startDate?: Date, endDate?: Date) {
    const where: any = {};

    if (doctorId) {
      where.doctorId = doctorId;
    }

    if (startDate || endDate) {
      where.appointmentDate = {};
      if (startDate) {
        where.appointmentDate.gte = startDate;
      }
      if (endDate) {
        where.appointmentDate.lte = endDate;
      }
    }

    const [total, confirmed, completed, cancelled, noShow] = await Promise.all([
      prisma.appointment.count({ where }),
      prisma.appointment.count({ where: { ...where, status: AppointmentStatus.CONFIRMED } }),
      prisma.appointment.count({ where: { ...where, status: AppointmentStatus.COMPLETED } }),
      prisma.appointment.count({ where: { ...where, status: AppointmentStatus.CANCELLED } }),
      prisma.appointment.count({ where: { ...where, status: AppointmentStatus.NO_SHOW } }),
    ]);

    return {
      total,
      confirmed,
      completed,
      cancelled,
      noShow,
    };
  }
}

export const appointmentService = new AppointmentService();
