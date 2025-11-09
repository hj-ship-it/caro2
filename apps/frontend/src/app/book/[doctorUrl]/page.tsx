'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import { Calendar, Clock, User, CheckCircle, ArrowLeft } from 'lucide-react'

// Simplified booking flow component
export default function BookingPage() {
  const params = useParams()
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [doctor, setDoctor] = useState<any>(null)
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedSlot, setSelectedSlot] = useState<any>(null)
  const [availableSlots, setAvailableSlots] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    gender: 'MALE',
    yearOfBirth: new Date().getFullYear() - 30,
    reason: '',
    notes: ''
  })
  const [otp, setOtp] = useState('')
  const [bookingResult, setBookingResult] = useState<any>(null)

  useEffect(() => {
    loadDoctor()
  }, [params.doctorUrl])

  const loadDoctor = async () => {
    try {
      const response = await api.getDoctorByBookingUrl(params.doctorUrl as string)
      setDoctor(response.data)
      setLoading(false)
    } catch (error) {
      console.error('Failed to load doctor:', error)
      setLoading(false)
    }
  }

  const loadSlots = async (date: string) => {
    try {
      const response = await api.getAvailableSlots(doctor.id, date)
      setAvailableSlots(response.data)
    } catch (error) {
      console.error('Failed to load slots:', error)
    }
  }

  const handleDateSelect = (date: string) => {
    setSelectedDate(date)
    loadSlots(date)
  }

  const handleSlotSelect = (slot: any) => {
    setSelectedSlot(slot)
    setStep(3)
  }

  const handleSubmitInfo = async () => {
    try {
      // Send OTP
      await api.sendOTP(formData.phone)
      setStep(4)
    } catch (error: any) {
      alert(error.message)
    }
  }

  const handleVerifyOTP = async () => {
    try {
      // Verify OTP
      await api.verifyOTP(formData.phone, otp)

      // Create appointment
      const response = await api.createAppointment({
        doctorId: doctor.id,
        appointmentDate: selectedDate,
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
        patientInfo: formData
      })

      setBookingResult(response.data)
      setStep(5)
    } catch (error: any) {
      alert(error.message)
    }
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  if (!doctor) {
    return <div className="min-h-screen flex items-center justify-center">Không tìm thấy bác sĩ</div>
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-2xl">
        {/* Progress indicator */}
        <div className="mb-8 flex items-center justify-between">
          {[1, 2, 3, 4, 5].map((s) => (
            <div key={s} className={`flex-1 h-2 mx-1 rounded ${s <= step ? 'bg-primary-600' : 'bg-gray-300'}`} />
          ))}
        </div>

        {/* Doctor info */}
        <div className="card mb-6">
          <h2 className="text-2xl font-bold mb-2">{doctor.user.fullName}</h2>
          <p className="text-gray-600">{doctor.specialty}</p>
          <p className="text-sm text-gray-500">{doctor.experience} năm kinh nghiệm</p>
        </div>

        {/* Step 1: Select Date */}
        {step === 1 && (
          <div className="card">
            <h3 className="text-xl font-semibold mb-4 flex items-center">
              <Calendar className="w-5 h-5 mr-2" />
              Chọn ngày khám
            </h3>
            <input
              type="date"
              className="input"
              min={new Date().toISOString().split('T')[0]}
              onChange={(e) => {
                handleDateSelect(e.target.value)
                setStep(2)
              }}
            />
          </div>
        )}

        {/* Step 2: Select Time Slot */}
        {step === 2 && selectedDate && (
          <div className="card">
            <button onClick={() => setStep(1)} className="btn btn-secondary mb-4">
              <ArrowLeft className="w-4 h-4 mr-2 inline" />
              Quay lại
            </button>
            <h3 className="text-xl font-semibold mb-4 flex items-center">
              <Clock className="w-5 h-5 mr-2" />
              Chọn giờ khám
            </h3>
            <div className="grid grid-cols-3 gap-3">
              {availableSlots.filter(s => s.available).map((slot, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSlotSelect(slot)}
                  className="btn btn-primary text-sm"
                >
                  {slot.startTime}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 3: Patient Info */}
        {step === 3 && (
          <div className="card">
            <button onClick={() => setStep(2)} className="btn btn-secondary mb-4">
              <ArrowLeft className="w-4 h-4 mr-2 inline" />
              Quay lại
            </button>
            <h3 className="text-xl font-semibold mb-4 flex items-center">
              <User className="w-5 h-5 mr-2" />
              Thông tin bệnh nhân
            </h3>
            <div className="space-y-4">
              <div>
                <label className="label">Họ và tên *</label>
                <input
                  type="text"
                  className="input"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                />
              </div>
              <div>
                <label className="label">Số điện thoại *</label>
                <input
                  type="tel"
                  className="input"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Giới tính *</label>
                  <select
                    className="input"
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                  >
                    <option value="MALE">Nam</option>
                    <option value="FEMALE">Nữ</option>
                    <option value="OTHER">Khác</option>
                  </select>
                </div>
                <div>
                  <label className="label">Năm sinh *</label>
                  <input
                    type="number"
                    className="input"
                    value={formData.yearOfBirth}
                    onChange={(e) => setFormData({ ...formData, yearOfBirth: parseInt(e.target.value) })}
                  />
                </div>
              </div>
              <div>
                <label className="label">Lý do khám</label>
                <textarea
                  className="input"
                  rows={3}
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                />
              </div>
              <button onClick={handleSubmitInfo} className="btn btn-primary w-full">
                Tiếp tục
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Verify OTP */}
        {step === 4 && (
          <div className="card">
            <h3 className="text-xl font-semibold mb-4">Xác thực OTP</h3>
            <p className="text-gray-600 mb-4">
              Mã OTP đã được gửi đến số {formData.phone}
            </p>
            <div>
              <label className="label">Nhập mã OTP</label>
              <input
                type="text"
                className="input text-center text-2xl tracking-widest"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
              />
            </div>
            <button onClick={handleVerifyOTP} className="btn btn-primary w-full mt-4">
              Xác nhận
            </button>
          </div>
        )}

        {/* Step 5: Success */}
        {step === 5 && bookingResult && (
          <div className="card text-center">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h3 className="text-2xl font-semibold mb-2">Đặt lịch thành công!</h3>
            <p className="text-gray-600 mb-6">
              Mã đặt lịch của bạn là:
            </p>
            <div className="text-3xl font-bold text-primary-600 mb-6">
              {bookingResult.bookingCode}
            </div>
            <div className="text-left bg-gray-50 p-4 rounded-lg mb-6">
              <p className="mb-2"><strong>Bác sĩ:</strong> {bookingResult.doctor.user.fullName}</p>
              <p className="mb-2"><strong>Ngày:</strong> {selectedDate}</p>
              <p className="mb-2"><strong>Giờ:</strong> {selectedSlot.startTime}</p>
            </div>
            <button onClick={() => router.push('/')} className="btn btn-primary">
              Về trang chủ
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
