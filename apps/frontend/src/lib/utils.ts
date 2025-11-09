import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date | string, formatStr: string = 'dd/MM/yyyy'): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return format(dateObj, formatStr, { locale: vi });
}

export function formatTime(time: string): string {
  return time;
}

export function formatPhoneNumber(phone: string): string {
  // Convert +84 to 0
  if (phone.startsWith('+84')) {
    return '0' + phone.substring(3);
  }
  return phone;
}

export function validateVietnamesePhone(phone: string): boolean {
  const regex = /^(0|\+84)[0-9]{9}$/;
  return regex.test(phone);
}

export function getDayOfWeek(date: Date): string {
  const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  return days[date.getDay()];
}
