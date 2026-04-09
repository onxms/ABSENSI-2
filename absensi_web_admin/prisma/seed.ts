import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const employees = [
    { name: 'Galuh Zakiyatun', jobRole: 'Administration', department: 'OFFICE', email: 'galuh@nustech.com', phone: '0812-1111-0001' },
    { name: 'Dimas Farid Awaludin', jobRole: 'System Engineer', department: 'ENGINEER', email: 'dimas@nustech.com', phone: '0812-1111-0002' },
    { name: 'Desi Halisna Ariani', jobRole: 'HR Specialist', department: 'OFFICE', email: 'desi@nustech.com', phone: '0812-1111-0003' },
    { name: 'Baiq Nana Erlina', jobRole: 'Finance Officer', department: 'OFFICE', email: 'baiq@nustech.com', phone: '0812-1111-0004' },
    { name: 'Misdan', jobRole: 'NOC Specialist', department: 'NOC', email: 'misdan@nustech.com', phone: '0812-1111-0005' },
    { name: 'Lalu Taufiq Wijaya', jobRole: 'Field Technician', department: 'ENGINEER', email: 'lalu.taufiq@nustech.com', phone: '0812-1111-0006' },
    { name: 'Rossie Masulana Septian', jobRole: 'Graphic Designer', department: 'ADMIN & MEDIA KREATIF', email: 'rossie@nustech.com', phone: '0812-1111-0007' },
    { name: 'Raden Kukuh Ahadi Ridho', jobRole: 'Operations Lead', department: 'OFFICE', email: 'raden@nustech.com', phone: '0812-1111-0008' },
    { name: 'Hendra Hadi Pratama', jobRole: 'Safety Engineer', department: 'ENGINEER', email: 'hendra@nustech.com', phone: '0812-1111-0009' },
    { name: 'Wahyu Septia Candrika', jobRole: 'Multimedia Creator', department: 'ADMIN & MEDIA KREATIF', email: 'wahyu@nustech.com', phone: '0812-1111-0010' },
    { name: 'Muhammad Azlul', jobRole: 'Network Support', department: 'NOC', email: 'azlul@nustech.com', phone: '0812-1111-0011' },
    { name: 'Iwan vani', jobRole: 'Public Relations', department: 'ADMIN & MEDIA KREATIF', email: 'iwan@nustech.com', phone: '0812-1111-0012' },
    { name: 'Aditya Marandika Rachman', jobRole: 'System Security', department: 'ENGINEER', email: 'aditya@nustech.com', phone: '0812-1111-0013' },
    { name: 'Andri Pratama', jobRole: 'NOC Support', department: 'NOC', email: 'andri@nustech.com', phone: '0812-1111-0014' },
  ];

  console.log('Seeding employees...');

  for (const emp of employees) {
    await prisma.user.upsert({
      where: { email: emp.email },
      update: {},
      create: {
        name: emp.name,
        email: emp.email,
        password: 'password123',
        role: emp.name === 'Galuh Zakiyatun' ? 'ADMIN' : 'STAFF',
        jobRole: emp.jobRole,
        department: emp.department,
        phone: emp.phone,
        joinDate: new Date().toISOString().split('T')[0],
      },
    });
  }

  console.log('Seeding logbooks...');
  const staff = await prisma.user.findMany({ where: { role: 'STAFF' } });
  const today = new Date();
  
  for (let i = 0; i < 3; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    
    for (const member of staff) {
      // Not everyone fills every day (simulating reality)
      if (Math.random() > 0.1) {
        await prisma.logbook.upsert({
          where: { userId_date: { userId: member.id, date: dateStr } },
          update: {},
          create: {
            userId: member.id,
            date: dateStr,
            deskripsi: `Mengerjakan tugas rutin sebagai ${member.jobRole}. Melakukan monitoring sistem dan koordinasi tim.`,
            hasilKerja: `Laporan selesai 100%. Semua sistem berjalan normal.`,
            kendala: Math.random() > 0.7 ? "Koneksi internet sempat tidak stabil di sore hari." : null,
            durasi: "8 JAM",
            category: member.department === 'NOC' ? "Support" : (member.department === 'ENGINEER' ? "Maintenance" : "Development")
          }
        });
      }
    }
  }

  console.log('Seeding completed!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
