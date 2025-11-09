import Link from 'next/link'
import { Calendar, User, ClipboardList } from 'lucide-react'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-primary-50 to-white">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            Đặt Lịch Khám Bệnh
          </h1>
          <p className="text-xl text-gray-600">
            Hệ thống đặt lịch khám bệnh trực tuyến nhanh chóng và tiện lợi
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          <Link href="/book" className="card hover:shadow-lg transition-shadow">
            <Calendar className="w-12 h-12 text-primary-600 mb-4" />
            <h2 className="text-2xl font-semibold mb-2">Đặt Lịch Khám</h2>
            <p className="text-gray-600">
              Đặt lịch khám nhanh chóng với bác sĩ yêu thích của bạn
            </p>
          </Link>

          <Link href="/appointments" className="card hover:shadow-lg transition-shadow">
            <ClipboardList className="w-12 h-12 text-primary-600 mb-4" />
            <h2 className="text-2xl font-semibold mb-2">Tra Cứu Lịch Hẹn</h2>
            <p className="text-gray-600">
              Tra cứu và quản lý lịch hẹn của bạn
            </p>
          </Link>

          <Link href="/admin" className="card hover:shadow-lg transition-shadow">
            <User className="w-12 h-12 text-primary-600 mb-4" />
            <h2 className="text-2xl font-semibold mb-2">Quản Trị</h2>
            <p className="text-gray-600">
              Dành cho bác sĩ và quản trị viên
            </p>
          </Link>
        </div>

        <div className="mt-16 text-center">
          <h3 className="text-2xl font-semibold mb-6">Quy Trình Đặt Lịch</h3>
          <div className="grid md:grid-cols-4 gap-6 max-w-4xl mx-auto">
            <div className="text-center">
              <div className="w-12 h-12 bg-primary-600 text-white rounded-full flex items-center justify-center mx-auto mb-3 text-xl font-bold">
                1
              </div>
              <p className="text-sm text-gray-600">Quét mã QR hoặc chọn bác sĩ</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-primary-600 text-white rounded-full flex items-center justify-center mx-auto mb-3 text-xl font-bold">
                2
              </div>
              <p className="text-sm text-gray-600">Chọn ngày và giờ khám</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-primary-600 text-white rounded-full flex items-center justify-center mx-auto mb-3 text-xl font-bold">
                3
              </div>
              <p className="text-sm text-gray-600">Nhập thông tin cá nhân</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-primary-600 text-white rounded-full flex items-center justify-center mx-auto mb-3 text-xl font-bold">
                4
              </div>
              <p className="text-sm text-gray-600">Xác thực OTP và hoàn tất</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
