'use client'

import { useState } from 'react'
import { api } from '@/lib/api'
import { formatDate } from '@/lib/utils'

export default function AppointmentsPage() {
  const [phone, setPhone] = useState('')
  const [appointments, setAppointments] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const response = await api.getPatientAppointments(phone)
      setAppointments(response.data)
    } catch (error: any) {
      alert(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = async (bookingCode: string) => {
    if (!confirm('Bạn có chắc muốn hủy lịch hẹn này?')) return

    try {
      await api.cancelAppointment(bookingCode)
      alert('Đã hủy lịch hẹn thành công')
      handleSearch({ preventDefault: () => {} } as any)
    } catch (error: any) {
      alert(error.message)
    }
  }

  const getStatusText = (status: string) => {
    const map: any = {
      PENDING: 'Chờ xác nhận',
      CONFIRMED: 'Đã xác nhận',
      COMPLETED: 'Đã khám',
      CANCELLED: 'Đã hủy',
      NO_SHOW: 'Không đến',
    }
    return map[status] || status
  }

  const getStatusColor = (status: string) => {
    const map: any = {
      PENDING: 'bg-yellow-100 text-yellow-800',
      CONFIRMED: 'bg-green-100 text-green-800',
      COMPLETED: 'bg-blue-100 text-blue-800',
      CANCELLED: 'bg-red-100 text-red-800',
      NO_SHOW: 'bg-gray-100 text-gray-800',
    }
    return map[status] || 'bg-gray-100'
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        <h1 className="text-3xl font-bold mb-8">Tra Cứu Lịch Hẹn</h1>

        <form onSubmit={handleSearch} className="card mb-8">
          <label className="label">Nhập số điện thoại để tra cứu</label>
          <div className="flex gap-4">
            <input
              type="tel"
              className="input flex-1"
              placeholder="0xxx xxx xxx"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Đang tìm...' : 'Tìm kiếm'}
            </button>
          </div>
        </form>

        {appointments.length > 0 && (
          <div className="space-y-4">
            {appointments.map((apt) => (
              <div key={apt.id} className="card">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-semibold">{apt.doctor.user.fullName}</h3>
                    <p className="text-gray-600">{apt.doctor.specialty}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(apt.status)}`}>
                    {getStatusText(apt.status)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <p className="text-sm text-gray-600">Mã đặt lịch</p>
                    <p className="font-semibold">{apt.bookingCode}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Ngày khám</p>
                    <p className="font-semibold">{formatDate(apt.appointmentDate)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Giờ khám</p>
                    <p className="font-semibold">{apt.startTime}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Địa chỉ</p>
                    <p className="font-semibold">{apt.doctor.clinic.address}</p>
                  </div>
                </div>

                {apt.reason && (
                  <div className="mb-4">
                    <p className="text-sm text-gray-600">Lý do khám</p>
                    <p>{apt.reason}</p>
                  </div>
                )}

                {apt.status === 'CONFIRMED' && (
                  <button
                    onClick={() => handleCancel(apt.bookingCode)}
                    className="btn btn-danger"
                  >
                    Hủy lịch hẹn
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {appointments.length === 0 && phone && !loading && (
          <div className="text-center text-gray-600 py-8">
            Không tìm thấy lịch hẹn nào
          </div>
        )}
      </div>
    </div>
  )
}
