import axios, { AxiosInstance, AxiosError } from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: `${API_URL}/api/v1`,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        // Add auth token if exists
        if (typeof window !== 'undefined') {
          const token = localStorage.getItem('token');
          if (token) {
            config.headers.Authorization = `Bearer ${token}`;
          }
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => response.data,
      (error: AxiosError<any>) => {
        const message = error.response?.data?.message || 'An error occurred';
        return Promise.reject(new Error(message));
      }
    );
  }

  // Auth
  async login(email: string, password: string) {
    return this.client.post('/auth/login', { email, password });
  }

  async register(data: any) {
    return this.client.post('/auth/register', data);
  }

  async getCurrentUser() {
    return this.client.get('/auth/me');
  }

  // OTP
  async sendOTP(phone: string, purpose = 'BOOKING') {
    return this.client.post('/otp/send', { phone, purpose });
  }

  async verifyOTP(phone: string, otp: string, purpose = 'BOOKING') {
    return this.client.post('/otp/verify', { phone, otp, purpose });
  }

  // Doctors
  async getDoctors(clinicId?: string) {
    return this.client.get('/doctors', { params: { clinicId } });
  }

  async getDoctorByBookingUrl(bookingUrl: string) {
    return this.client.get(`/doctors/booking/${bookingUrl}`);
  }

  async getDoctorById(id: string) {
    return this.client.get(`/doctors/${id}`);
  }

  async getAvailableSlots(doctorId: string, date: string) {
    return this.client.get(`/doctors/${doctorId}/slots`, { params: { date } });
  }

  // Appointments
  async createAppointment(data: any) {
    return this.client.post('/appointments', data);
  }

  async getAppointmentByCode(bookingCode: string) {
    return this.client.get(`/appointments/code/${bookingCode}`);
  }

  async getPatientAppointments(phone: string) {
    return this.client.get('/appointments/patient', { params: { phone } });
  }

  async getDoctorAppointments(doctorId: string, params?: any) {
    return this.client.get(`/appointments/doctor/${doctorId}`, { params });
  }

  async cancelAppointment(bookingCode: string) {
    return this.client.put(`/appointments/${bookingCode}/cancel`);
  }

  async updateAppointmentStatus(bookingCode: string, status: string) {
    return this.client.put(`/appointments/${bookingCode}/status`, { status });
  }

  async getStatistics(params?: any) {
    return this.client.get('/appointments/statistics', { params });
  }
}

export const api = new ApiClient();
