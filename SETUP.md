# Hướng Dẫn Cài Đặt và Chạy Hệ Thống

## Yêu Cầu Hệ Thống

- Node.js >= 18.0.0
- npm >= 9.0.0
- Docker & Docker Compose (cho PostgreSQL và Redis)
- Git

## Bước 1: Clone Repository

```bash
git clone <repository-url>
cd medical-appointment-booking
```

## Bước 2: Cài Đặt Dependencies

```bash
# Cài đặt dependencies cho toàn bộ project
npm install
```

## Bước 3: Khởi Động Database

```bash
# Khởi động PostgreSQL và Redis bằng Docker
docker-compose up -d

# Kiểm tra containers đang chạy
docker-compose ps
```

## Bước 4: Cấu Hình Environment Variables

### Backend

Tạo file `.env` trong thư mục `apps/backend`:

```bash
cd apps/backend
cp .env.example .env
```

Chỉnh sửa file `.env` với thông tin của bạn:

```env
NODE_ENV=development
PORT=4000

# Database
DATABASE_URL="postgresql://medical_user:medical_password@localhost:5432/medical_booking?schema=public"

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this
JWT_EXPIRES_IN=7d

# Redis
REDIS_URL=redis://localhost:6379

# Zalo API (cần đăng ký tại https://developers.zalo.me)
ZALO_APP_ID=your-zalo-app-id
ZALO_APP_SECRET=your-zalo-app-secret
ZALO_OA_ID=your-zalo-official-account-id
ZALO_OTP_TEMPLATE_ID=your-otp-template-id

# CORS
CORS_ORIGIN=http://localhost:3000

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# OTP Settings
OTP_LENGTH=6
OTP_EXPIRY_MINUTES=5
OTP_RESEND_DELAY_SECONDS=60

# Appointment Settings
MIN_BOOKING_ADVANCE_HOURS=2
MAX_BOOKING_ADVANCE_DAYS=30
```

### Frontend

Tạo file `.env.local` trong thư mục `apps/frontend`:

```bash
cd apps/frontend
cp .env.local.example .env.local
```

Nội dung:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
```

## Bước 5: Setup Database

```bash
cd apps/backend

# Generate Prisma Client
npm run prisma:generate

# Chạy migrations
npm run prisma:migrate

# Seed database với dữ liệu mẫu
npm run prisma:seed
```

## Bước 6: Chạy Ứng Dụng

### Chạy toàn bộ (Backend + Frontend)

```bash
# Từ thư mục root
npm run dev
```

### Hoặc chạy riêng từng phần

**Backend:**
```bash
cd apps/backend
npm run dev
```
Backend sẽ chạy tại: http://localhost:4000

**Frontend:**
```bash
cd apps/frontend
npm run dev
```
Frontend sẽ chạy tại: http://localhost:3000

## Bước 7: Truy Cập Ứng Dụng

- **Website**: http://localhost:3000
- **API**: http://localhost:4000/api/v1
- **API Health Check**: http://localhost:4000/health

## Tài Khoản Demo

Sau khi seed database, bạn có thể đăng nhập với các tài khoản sau:

### Admin
- Email: `admin@medicclinic.vn`
- Password: `admin123`

### Bác Sĩ
- Email: `dr.nguyen@medicclinic.vn`
- Password: `doctor123`

### Bệnh Nhân
- Email: `patient@example.com`
- Password: `patient123`

## Testing Booking Flow

1. Truy cập http://localhost:3000
2. Click "Đặt Lịch Khám"
3. Hoặc truy cập trực tiếp URL của bác sĩ:
   - http://localhost:3000/book/dr-nguyen-van-a
   - http://localhost:3000/book/dr-tran-thi-b
   - http://localhost:3000/book/dr-le-van-c

## Prisma Studio (Database GUI)

Để xem và chỉnh sửa database qua GUI:

```bash
cd apps/backend
npm run prisma:studio
```

Truy cập: http://localhost:5555

## Production Build

### Backend

```bash
cd apps/backend
npm run build
npm run start
```

### Frontend

```bash
cd apps/frontend
npm run build
npm run start
```

## Troubleshooting

### Database connection error

Kiểm tra Docker containers:
```bash
docker-compose ps
docker-compose logs postgres
```

### Port already in use

Thay đổi port trong file `.env` (backend) hoặc chạy với port khác:
```bash
# Backend
PORT=5000 npm run dev

# Frontend
npm run dev -- -p 4000
```

### Prisma migration error

Reset database:
```bash
cd apps/backend
npx prisma migrate reset
npm run prisma:seed
```

## Cấu Hình Zalo Integration

### 1. Đăng Ký Zalo Developer Account

1. Truy cập https://developers.zalo.me
2. Đăng ký tài khoản developer
3. Tạo Zalo Official Account (OA)
4. Tạo Zalo Mini App

### 2. Lấy Credentials

1. Trong Zalo Developer Console, lấy:
   - App ID
   - App Secret
   - OA ID

2. Cập nhật vào file `.env`:
```env
ZALO_APP_ID=your-app-id
ZALO_APP_SECRET=your-app-secret
ZALO_OA_ID=your-oa-id
```

### 3. Cấu Hình OTP Template

1. Tạo template message cho OTP trong Zalo OA
2. Lấy Template ID và cập nhật:
```env
ZALO_OTP_TEMPLATE_ID=your-template-id
```

## API Documentation

### Authentication

```bash
# Login
POST /api/v1/auth/login
{
  "email": "admin@medicclinic.vn",
  "password": "admin123"
}

# Get current user
GET /api/v1/auth/me
Headers: Authorization: Bearer <token>
```

### Doctors

```bash
# Get all doctors
GET /api/v1/doctors

# Get doctor by booking URL
GET /api/v1/doctors/booking/dr-nguyen-van-a

# Get available slots
GET /api/v1/doctors/:id/slots?date=2024-01-15
```

### Appointments

```bash
# Create appointment
POST /api/v1/appointments
{
  "doctorId": "...",
  "appointmentDate": "2024-01-15",
  "startTime": "09:00",
  "endTime": "09:30",
  "patientInfo": {
    "fullName": "Nguyễn Văn A",
    "phone": "0909123456",
    "gender": "MALE",
    "yearOfBirth": 1990
  }
}

# Get appointment by code
GET /api/v1/appointments/code/ABC-123456

# Get patient appointments
GET /api/v1/appointments/patient?phone=0909123456
```

### OTP

```bash
# Send OTP
POST /api/v1/otp/send
{
  "phone": "0909123456"
}

# Verify OTP
POST /api/v1/otp/verify
{
  "phone": "0909123456",
  "otp": "123456"
}
```

## Deployment

### Backend Deployment (VPS/Cloud)

1. Cài đặt Node.js và PostgreSQL trên server
2. Clone repository
3. Cấu hình environment variables
4. Chạy migrations
5. Build và start:

```bash
cd apps/backend
npm install
npm run prisma:generate
npm run prisma:migrate
npm run build
pm2 start dist/index.js --name medical-booking-api
```

### Frontend Deployment (Vercel)

1. Connect repository to Vercel
2. Set build command: `cd apps/frontend && npm run build`
3. Set output directory: `apps/frontend/.next`
4. Add environment variables
5. Deploy

## Support

Nếu gặp vấn đề, vui lòng tạo issue tại GitHub repository hoặc liên hệ: support@medicclinic.vn
