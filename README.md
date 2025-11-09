# Hệ Thống Đặt Lịch Khám Bệnh

Website đặt lịch khám bệnh trực tuyến cho phép bệnh nhân đặt lịch với bác sĩ thông qua mã QR, với xác thực OTP qua Zalo và quản lý lịch hẹn linh hoạt.

## Tính Năng Chính

- 📱 Đặt lịch khám qua mã QR
- 🔐 Xác thực OTP qua Zalo
- 👨‍⚕️ Quản lý thông tin bác sĩ và lịch làm việc
- 📅 Quản lý lịch hẹn theo thời gian thực
- 🔔 Thông báo tự động qua Zalo
- 📊 Admin panel quản lý toàn diện
- 📱 PWA - Responsive trên mọi thiết bị

## Công Nghệ Sử Dụng

### Backend
- Node.js + Express + TypeScript
- Prisma ORM + PostgreSQL
- JWT Authentication
- Zalo API Integration

### Frontend
- Next.js 14 (App Router)
- React + TypeScript
- Tailwind CSS
- PWA Support

## Cấu Trúc Dự Án

```
medical-appointment-booking/
├── apps/
│   ├── backend/          # API Server
│   └── frontend/         # Next.js Web App
├── packages/             # Shared packages
└── docker-compose.yml    # PostgreSQL setup
```

## Cài Đặt Nhanh

### Yêu Cầu
- Node.js >= 18.0.0
- PostgreSQL >= 14 (hoặc Docker)
- npm >= 9.0.0

### Bước 1: Clone và cài đặt

```bash
git clone <repository-url>
cd medical-appointment-booking
npm install
```

### Bước 2: Khởi động database

```bash
docker-compose up -d
```

### Bước 3: Setup backend

```bash
cd apps/backend
cp .env.example .env
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

### Bước 4: Setup frontend

```bash
cd apps/frontend
cp .env.local.example .env.local
```

### Bước 5: Chạy ứng dụng

```bash
# Từ thư mục root
npm run dev
```

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:4000
- **Prisma Studio**: `npm run prisma:studio` (trong apps/backend)

**Xem hướng dẫn chi tiết tại [SETUP.md](./SETUP.md)**

## Tài Liệu

- **[SETUP.md](./SETUP.md)** - Hướng dẫn cài đặt chi tiết
- **[API.md](./API.md)** - API Documentation đầy đủ
- **API Health Check**: http://localhost:4000/health

## Tài Khoản Demo

- **Admin**: admin@medicclinic.vn / admin123
- **Doctor**: dr.nguyen@medicclinic.vn / doctor123
- **Patient**: patient@example.com / patient123

## Hướng Dẫn Sử Dụng

### Đặt Lịch Khám (Bệnh Nhân)

1. Quét mã QR tại phòng khám
2. Chọn bác sĩ (nếu được phép)
3. Chọn ngày và giờ khám
4. Nhập thông tin cá nhân
5. Xác thực OTP qua Zalo
6. Nhận xác nhận đặt lịch

### Quản Trị (Admin)

1. Đăng nhập vào admin panel
2. Quản lý bác sĩ và lịch làm việc
3. Xem và quản lý lịch hẹn
4. Gửi thông báo nhắc lịch
5. Xuất báo cáo

## License

MIT

## Liên Hệ

Để được hỗ trợ, vui lòng liên hệ: support@clinic.com
