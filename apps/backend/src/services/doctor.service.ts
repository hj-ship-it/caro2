import { prisma } from '../config/prisma';
import { ApiError } from '../utils/api-error';
import QRCode from 'qrcode';
import { DayOfWeek } from '@prisma/client';

export class DoctorService {
  /**
   * Get all active doctors
   */
  async getAllDoctors(clinicId?: string) {
    const doctors = await prisma.doctor.findMany({
      where: {
        isActive: true,
        ...(clinicId && { clinicId }),
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            fullName: true,
            phone: true,
            gender: true,
          },
        },
        clinic: true,
        schedules: {
          where: { isActive: true },
          orderBy: [
            { dayOfWeek: 'asc' },
            { startTime: 'asc' },
          ],
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    return doctors;
  }

  /**
   * Get doctor by booking URL
   */
  async getDoctorByBookingUrl(bookingUrl: string) {
    const doctor = await prisma.doctor.findUnique({
      where: { bookingUrl },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            fullName: true,
            phone: true,
            gender: true,
          },
        },
        clinic: true,
        schedules: {
          where: { isActive: true },
          orderBy: [
            { dayOfWeek: 'asc' },
            { startTime: 'asc' },
          ],
        },
      },
    });

    if (!doctor) {
      throw ApiError.notFound('Doctor not found');
    }

    if (!doctor.isActive) {
      throw ApiError.badRequest('Doctor is not accepting appointments');
    }

    return doctor;
  }

  /**
   * Get doctor by ID
   */
  async getDoctorById(id: string) {
    const doctor = await prisma.doctor.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            fullName: true,
            phone: true,
            gender: true,
          },
        },
        clinic: true,
        schedules: {
          where: { isActive: true },
          orderBy: [
            { dayOfWeek: 'asc' },
            { startTime: 'asc' },
          ],
        },
        unavailability: {
          where: {
            date: {
              gte: new Date(),
            },
          },
          orderBy: {
            date: 'asc',
          },
        },
      },
    });

    if (!doctor) {
      throw ApiError.notFound('Doctor not found');
    }

    return doctor;
  }

  /**
   * Get available time slots for a doctor on a specific date
   */
  async getAvailableSlots(doctorId: string, date: Date) {
    const doctor = await this.getDoctorById(doctorId);

    // Get day of week (0 = Sunday, 1 = Monday, ...)
    const dayOfWeek = date.getDay();
    const dayOfWeekEnum = this.getDayOfWeekEnum(dayOfWeek);

    // Get doctor's schedule for this day
    const schedules = doctor.schedules.filter(s => s.dayOfWeek === dayOfWeekEnum);

    if (schedules.length === 0) {
      return []; // Doctor doesn't work on this day
    }

    // Check if doctor is unavailable on this date
    const unavailability = await prisma.doctorUnavailability.findFirst({
      where: {
        doctorId,
        date: {
          equals: new Date(date.toISOString().split('T')[0]),
        },
      },
    });

    if (unavailability && !unavailability.startTime) {
      return []; // Doctor is unavailable all day
    }

    // Get all appointments for this doctor on this date
    const appointments = await prisma.appointment.findMany({
      where: {
        doctorId,
        appointmentDate: {
          equals: new Date(date.toISOString().split('T')[0]),
        },
        status: {
          in: ['PENDING', 'CONFIRMED'],
        },
      },
    });

    // Generate all possible time slots
    const allSlots: { startTime: string; endTime: string; available: boolean }[] = [];

    for (const schedule of schedules) {
      const slots = this.generateTimeSlots(
        schedule.startTime,
        schedule.endTime,
        doctor.slotDuration
      );

      // Filter out unavailable slots
      for (const slot of slots) {
        // Check if slot is in unavailable period
        if (unavailability && unavailability.startTime && unavailability.endTime) {
          if (
            slot.startTime >= unavailability.startTime &&
            slot.endTime <= unavailability.endTime
          ) {
            continue; // Skip this slot
          }
        }

        // Check if slot is already booked
        const isBooked = appointments.some(
          apt => apt.startTime === slot.startTime && apt.endTime === slot.endTime
        );

        allSlots.push({
          startTime: slot.startTime,
          endTime: slot.endTime,
          available: !isBooked,
        });
      }
    }

    return allSlots;
  }

  /**
   * Generate time slots between start and end time
   */
  private generateTimeSlots(
    startTime: string,
    endTime: string,
    duration: number
  ): { startTime: string; endTime: string }[] {
    const slots: { startTime: string; endTime: string }[] = [];

    const [startHour, startMinute] = startTime.split(':').map(Number);
    const [endHour, endMinute] = endTime.split(':').map(Number);

    let currentHour = startHour;
    let currentMinute = startMinute;

    while (
      currentHour < endHour ||
      (currentHour === endHour && currentMinute < endMinute)
    ) {
      const slotStart = `${currentHour.toString().padStart(2, '0')}:${currentMinute
        .toString()
        .padStart(2, '0')}`;

      // Calculate end time
      let slotEndMinute = currentMinute + duration;
      let slotEndHour = currentHour;

      if (slotEndMinute >= 60) {
        slotEndHour += Math.floor(slotEndMinute / 60);
        slotEndMinute = slotEndMinute % 60;
      }

      const slotEnd = `${slotEndHour.toString().padStart(2, '0')}:${slotEndMinute
        .toString()
        .padStart(2, '0')}`;

      // Check if slot end time is within schedule
      if (
        slotEndHour < endHour ||
        (slotEndHour === endHour && slotEndMinute <= endMinute)
      ) {
        slots.push({
          startTime: slotStart,
          endTime: slotEnd,
        });
      }

      // Move to next slot
      currentMinute += duration;
      if (currentMinute >= 60) {
        currentHour += Math.floor(currentMinute / 60);
        currentMinute = currentMinute % 60;
      }
    }

    return slots;
  }

  /**
   * Convert day number to DayOfWeek enum
   */
  private getDayOfWeekEnum(day: number): DayOfWeek {
    const days: DayOfWeek[] = [
      DayOfWeek.SUNDAY,
      DayOfWeek.MONDAY,
      DayOfWeek.TUESDAY,
      DayOfWeek.WEDNESDAY,
      DayOfWeek.THURSDAY,
      DayOfWeek.FRIDAY,
      DayOfWeek.SATURDAY,
    ];
    return days[day];
  }

  /**
   * Generate QR code for doctor booking URL
   */
  async generateQRCode(doctorId: string, baseUrl: string): Promise<string> {
    const doctor = await this.getDoctorById(doctorId);

    const bookingUrl = `${baseUrl}/book/${doctor.bookingUrl}`;

    try {
      // Generate QR code as data URL
      const qrCodeDataUrl = await QRCode.toDataURL(bookingUrl, {
        width: 300,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
      });

      // In production, you would upload this to cloud storage and save the URL
      // For now, we'll just return the data URL

      return qrCodeDataUrl;
    } catch (error) {
      throw ApiError.internal('Failed to generate QR code');
    }
  }

  /**
   * Create new doctor
   */
  async createDoctor(data: {
    userId: string;
    clinicId: string;
    specialty: string;
    experience: number;
    qualifications?: string;
    bio?: string;
    slotDuration?: number;
    bookingUrl: string;
  }) {
    const doctor = await prisma.doctor.create({
      data: {
        userId: data.userId,
        clinicId: data.clinicId,
        specialty: data.specialty,
        experience: data.experience,
        qualifications: data.qualifications,
        bio: data.bio,
        slotDuration: data.slotDuration || 30,
        bookingUrl: data.bookingUrl,
        isActive: true,
      },
      include: {
        user: true,
        clinic: true,
      },
    });

    return doctor;
  }

  /**
   * Update doctor
   */
  async updateDoctor(id: string, data: any) {
    const doctor = await prisma.doctor.update({
      where: { id },
      data,
      include: {
        user: true,
        clinic: true,
        schedules: true,
      },
    });

    return doctor;
  }

  /**
   * Delete doctor (soft delete)
   */
  async deleteDoctor(id: string) {
    await prisma.doctor.update({
      where: { id },
      data: { isActive: false },
    });

    return { message: 'Doctor deleted successfully' };
  }
}

export const doctorService = new DoctorService();
