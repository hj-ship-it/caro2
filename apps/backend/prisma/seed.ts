import { PrismaClient, UserRole, Gender, DayOfWeek } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // 1. Create Clinic
  const clinic = await prisma.clinic.upsert({
    where: { id: 'clinic-1' },
    update: {},
    create: {
      id: 'clinic-1',
      name: 'Phòng Khám Đa Khoa Medic',
      address: '123 Nguyễn Huệ, Quận 1, TP.HCM',
      phone: '0281234567',
      email: 'info@medicclinic.vn',
      description: 'Phòng khám đa khoa uy tín với đội ngũ bác sĩ giàu kinh nghiệm',
      allowDoctorSelection: true,
    },
  });
  console.log('✅ Created clinic:', clinic.name);

  // 2. Create Admin User
  const hashedPassword = await bcrypt.hash('admin123', 10);
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@medicclinic.vn' },
    update: {},
    create: {
      email: 'admin@medicclinic.vn',
      password: hashedPassword,
      role: UserRole.ADMIN,
      fullName: 'Quản Trị Viên',
      phone: '0900000000',
      gender: Gender.MALE,
      yearOfBirth: 1985,
    },
  });
  console.log('✅ Created admin user:', adminUser.email);

  // 3. Create Doctors
  const doctors = [
    {
      email: 'dr.nguyen@medicclinic.vn',
      fullName: 'BS. Nguyễn Văn A',
      specialty: 'Nội Khoa',
      experience: 15,
      qualifications: 'Bác sĩ Chuyên khoa I - Đại học Y Dược TP.HCM',
      bio: 'Chuyên điều trị các bệnh lý nội khoa, tim mạch',
      bookingUrl: 'dr-nguyen-van-a',
    },
    {
      email: 'dr.tran@medicclinic.vn',
      fullName: 'BS. Trần Thị B',
      specialty: 'Da Liễu',
      experience: 10,
      qualifications: 'Bác sĩ Chuyên khoa II - Đại học Y Hà Nội',
      bio: 'Chuyên điều trị các bệnh về da, mụn, nám',
      bookingUrl: 'dr-tran-thi-b',
    },
    {
      email: 'dr.le@medicclinic.vn',
      fullName: 'BS. Lê Văn C',
      specialty: 'Nhi Khoa',
      experience: 12,
      qualifications: 'Bác sĩ Chuyên khoa I - Đại học Y Dược TP.HCM',
      bio: 'Chuyên khám và điều trị các bệnh lý nhi khoa',
      bookingUrl: 'dr-le-van-c',
    },
  ];

  for (const doctorData of doctors) {
    const doctorPassword = await bcrypt.hash('doctor123', 10);

    const doctorUser = await prisma.user.upsert({
      where: { email: doctorData.email },
      update: {},
      create: {
        email: doctorData.email,
        password: doctorPassword,
        role: UserRole.DOCTOR,
        fullName: doctorData.fullName,
        phone: `090${Math.floor(1000000 + Math.random() * 9000000)}`,
        gender: Gender.MALE,
        yearOfBirth: 1980,
      },
    });

    const doctor = await prisma.doctor.upsert({
      where: { userId: doctorUser.id },
      update: {},
      create: {
        userId: doctorUser.id,
        clinicId: clinic.id,
        specialty: doctorData.specialty,
        experience: doctorData.experience,
        qualifications: doctorData.qualifications,
        bio: doctorData.bio,
        slotDuration: 30,
        maxPatientsPerSlot: 1,
        bookingUrl: doctorData.bookingUrl,
        isActive: true,
      },
    });

    // Create weekly schedule for doctor (Monday to Friday, 8:00-17:00)
    const workDays = [
      DayOfWeek.MONDAY,
      DayOfWeek.TUESDAY,
      DayOfWeek.WEDNESDAY,
      DayOfWeek.THURSDAY,
      DayOfWeek.FRIDAY,
    ];

    const timeSlots = [
      { start: '08:00', end: '12:00' }, // Morning
      { start: '13:00', end: '17:00' }, // Afternoon
    ];

    for (const day of workDays) {
      for (const slot of timeSlots) {
        await prisma.schedule.upsert({
          where: {
            doctorId_dayOfWeek_startTime: {
              doctorId: doctor.id,
              dayOfWeek: day,
              startTime: slot.start,
            },
          },
          update: {},
          create: {
            doctorId: doctor.id,
            dayOfWeek: day,
            startTime: slot.start,
            endTime: slot.end,
            isActive: true,
          },
        });
      }
    }

    console.log(`✅ Created doctor: ${doctorData.fullName} with schedule`);
  }

  // 4. Create Sample Patient
  const patientUser = await prisma.user.upsert({
    where: { email: 'patient@example.com' },
    update: {},
    create: {
      email: 'patient@example.com',
      password: await bcrypt.hash('patient123', 10),
      role: UserRole.PATIENT,
      fullName: 'Nguyễn Văn Bệnh Nhân',
      phone: '0909123456',
      gender: Gender.MALE,
      yearOfBirth: 1990,
    },
  });

  await prisma.patient.upsert({
    where: { userId: patientUser.id },
    update: {},
    create: {
      userId: patientUser.id,
      fullName: patientUser.fullName,
      phone: patientUser.phone,
      zaloPhone: patientUser.phone,
      gender: Gender.MALE,
      yearOfBirth: 1990,
    },
  });

  console.log('✅ Created sample patient:', patientUser.email);

  console.log('\n🎉 Seeding completed successfully!\n');
  console.log('📋 Login credentials:');
  console.log('   Admin: admin@medicclinic.vn / admin123');
  console.log('   Doctor: dr.nguyen@medicclinic.vn / doctor123');
  console.log('   Patient: patient@example.com / patient123');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
