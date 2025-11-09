# API Documentation

## Base URL

```
http://localhost:4000/api/v1
```

## Authentication

Hầu hết các endpoints yêu cầu JWT token trong header:

```
Authorization: Bearer <your-jwt-token>
```

## Response Format

Tất cả responses đều có format:

```json
{
  "success": true,
  "data": { ... },
  "message": "Optional message"
}
```

Error responses:

```json
{
  "success": false,
  "message": "Error message"
}
```

---

## Authentication Endpoints

### POST /auth/login

Đăng nhập

**Request Body:**
```json
{
  "email": "admin@medicclinic.vn",
  "password": "admin123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "...",
      "email": "admin@medicclinic.vn",
      "fullName": "Quản Trị Viên",
      "role": "ADMIN"
    }
  }
}
```

### POST /auth/register

Đăng ký tài khoản mới (Patient)

**Request Body:**
```json
{
  "email": "patient@example.com",
  "password": "password123",
  "fullName": "Nguyễn Văn A",
  "phone": "0909123456",
  "gender": "MALE",
  "yearOfBirth": 1990
}
```

### GET /auth/me

Lấy thông tin user hiện tại

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "...",
    "email": "admin@medicclinic.vn",
    "fullName": "Quản Trị Viên",
    "role": "ADMIN"
  }
}
```

---

## OTP Endpoints

### POST /otp/send

Gửi OTP đến số điện thoại

**Request Body:**
```json
{
  "phone": "0909123456",
  "purpose": "BOOKING"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "message": "OTP sent successfully",
    "expiresIn": 300,
    "otp": "123456"  // Chỉ có trong development mode
  }
}
```

**Rate Limit:** 5 requests per 15 minutes

### POST /otp/verify

Xác thực OTP

**Request Body:**
```json
{
  "phone": "0909123456",
  "otp": "123456",
  "purpose": "BOOKING"
}
```

**Response:**
```json
{
  "success": true,
  "message": "OTP verified successfully"
}
```

---

## Doctor Endpoints

### GET /doctors

Lấy danh sách bác sĩ

**Query Parameters:**
- `clinicId` (optional): Filter by clinic ID

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "...",
      "specialty": "Nội Khoa",
      "experience": 15,
      "slotDuration": 30,
      "bookingUrl": "dr-nguyen-van-a",
      "user": {
        "fullName": "BS. Nguyễn Văn A",
        "email": "dr.nguyen@medicclinic.vn"
      },
      "clinic": {
        "name": "Phòng Khám Đa Khoa Medic"
      }
    }
  ]
}
```

### GET /doctors/booking/:bookingUrl

Lấy thông tin bác sĩ theo booking URL

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "...",
    "specialty": "Nội Khoa",
    "experience": 15,
    "bio": "Chuyên điều trị các bệnh lý nội khoa...",
    "slotDuration": 30,
    "bookingUrl": "dr-nguyen-van-a",
    "user": {
      "fullName": "BS. Nguyễn Văn A"
    },
    "schedules": [
      {
        "dayOfWeek": "MONDAY",
        "startTime": "08:00",
        "endTime": "12:00"
      }
    ]
  }
}
```

### GET /doctors/:id

Lấy thông tin chi tiết bác sĩ

### GET /doctors/:id/slots

Lấy các khung giờ khả dụng của bác sĩ

**Query Parameters:**
- `date` (required): Ngày cần check (YYYY-MM-DD)

**Example:**
```
GET /doctors/123/slots?date=2024-01-15
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "startTime": "08:00",
      "endTime": "08:30",
      "available": true
    },
    {
      "startTime": "08:30",
      "endTime": "09:00",
      "available": false
    }
  ]
}
```

### POST /doctors (Admin only)

Tạo bác sĩ mới

**Headers:**
```
Authorization: Bearer <admin-token>
```

**Request Body:**
```json
{
  "userId": "...",
  "clinicId": "...",
  "specialty": "Nội Khoa",
  "experience": 15,
  "bookingUrl": "dr-nguyen-van-a",
  "slotDuration": 30
}
```

---

## Appointment Endpoints

### POST /appointments

Tạo lịch hẹn mới

**Request Body:**
```json
{
  "doctorId": "...",
  "appointmentDate": "2024-01-15",
  "startTime": "09:00",
  "endTime": "09:30",
  "patientInfo": {
    "fullName": "Nguyễn Văn A",
    "phone": "0909123456",
    "zaloPhone": "0909123456",
    "gender": "MALE",
    "yearOfBirth": 1990,
    "reason": "Khám tổng quát",
    "notes": "Ghi chú thêm"
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "Appointment created successfully",
  "data": {
    "id": "...",
    "bookingCode": "ABC-123456",
    "appointmentDate": "2024-01-15",
    "startTime": "09:00",
    "endTime": "09:30",
    "status": "CONFIRMED",
    "doctor": {
      "user": {
        "fullName": "BS. Nguyễn Văn A"
      },
      "clinic": {
        "name": "Phòng Khám Đa Khoa Medic",
        "address": "123 Nguyễn Huệ, Q1"
      }
    }
  }
}
```

**Business Rules:**
- Lịch hẹn phải đặt trước ít nhất 2 giờ
- Không được đặt quá 30 ngày trước
- Slot phải còn trống
- Ngăn chặn double booking bằng transaction

### GET /appointments/code/:bookingCode

Tra cứu lịch hẹn theo mã

**Example:**
```
GET /appointments/code/ABC-123456
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "...",
    "bookingCode": "ABC-123456",
    "appointmentDate": "2024-01-15",
    "startTime": "09:00",
    "status": "CONFIRMED",
    "doctor": { ... },
    "patient": { ... }
  }
}
```

### GET /appointments/patient

Lấy lịch hẹn của bệnh nhân

**Query Parameters:**
- `phone` (required): Số điện thoại

**Example:**
```
GET /appointments/patient?phone=0909123456
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "...",
      "bookingCode": "ABC-123456",
      "appointmentDate": "2024-01-15",
      "startTime": "09:00",
      "status": "CONFIRMED",
      "doctor": { ... }
    }
  ]
}
```

### GET /appointments/doctor/:doctorId (Auth required)

Lấy lịch hẹn của bác sĩ

**Query Parameters:**
- `startDate` (optional): Từ ngày (YYYY-MM-DD)
- `endDate` (optional): Đến ngày (YYYY-MM-DD)
- `status` (optional): PENDING, CONFIRMED, COMPLETED, CANCELLED, NO_SHOW

**Example:**
```
GET /appointments/doctor/123?startDate=2024-01-01&endDate=2024-01-31&status=CONFIRMED
```

### PUT /appointments/:bookingCode/cancel

Hủy lịch hẹn

**Example:**
```
PUT /appointments/ABC-123456/cancel
```

**Response:**
```json
{
  "success": true,
  "message": "Appointment cancelled successfully",
  "data": {
    "id": "...",
    "status": "CANCELLED"
  }
}
```

### PUT /appointments/:bookingCode/status (Admin/Doctor only)

Cập nhật trạng thái lịch hẹn

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "status": "COMPLETED"
}
```

**Valid statuses:**
- `PENDING`: Chờ xác nhận
- `CONFIRMED`: Đã xác nhận
- `COMPLETED`: Đã khám
- `CANCELLED`: Đã hủy
- `NO_SHOW`: Không đến

### GET /appointments/statistics (Admin/Doctor only)

Lấy thống kê lịch hẹn

**Query Parameters:**
- `doctorId` (optional): Filter by doctor
- `startDate` (optional): From date
- `endDate` (optional): To date

**Response:**
```json
{
  "success": true,
  "data": {
    "total": 150,
    "confirmed": 120,
    "completed": 100,
    "cancelled": 20,
    "noShow": 10
  }
}
```

---

## Error Codes

| Status Code | Description |
|------------|-------------|
| 400 | Bad Request - Invalid input |
| 401 | Unauthorized - Missing or invalid token |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found - Resource not found |
| 409 | Conflict - Duplicate resource or double booking |
| 429 | Too Many Requests - Rate limit exceeded |
| 500 | Internal Server Error |

---

## Rate Limiting

- General API: 100 requests per 15 minutes
- OTP Send: 5 requests per 15 minutes

---

## Webhooks (Future)

### Appointment Reminder

System tự động gửi reminder qua Zalo:
- 1 ngày trước lịch hẹn
- 2 giờ trước lịch hẹn

Có thể setup cron job hoặc sử dụng scheduler để gọi endpoint:

```bash
POST /api/v1/appointments/send-reminders
```

(Admin only, nên được gọi bởi cron job)
