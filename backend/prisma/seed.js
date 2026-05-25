import { PrismaClient, UserRole, UserStatus } from '@prisma/client';
import { hashPassword } from '../src/utils/password.js';

const prisma = new PrismaClient();

const users = [
  {
    fullName: 'Quan Tri He Thong',
    email: 'quantri@cinema.local',
    phoneNumber: '0901000001',
    password: 'QuanTri@123',
    role: UserRole.ADMIN,
  },
  {
    fullName: 'Nhan Vien Rap',
    email: 'nhanvien@cinema.local',
    phoneNumber: '0901000002',
    password: 'NhanVien@123',
    role: UserRole.STAFF,
  },
  {
    fullName: 'Thanh Binh',
    email: 'thanhbinh6a7@gmail.com',
    phoneNumber: '0901000003',
    password: 'KhachHang@123',
    role: UserRole.CUSTOMER,
  },
];

async function main() {
  for (const user of users) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        fullName: user.fullName,
        phoneNumber: user.phoneNumber,
        passwordHash: hashPassword(user.password),
        role: user.role,
        status: UserStatus.ACTIVE,
      },
      create: {
        fullName: user.fullName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        passwordHash: hashPassword(user.password),
        role: user.role,
        status: UserStatus.ACTIVE,
      },
    });
  }

  console.log('Seeded auth users successfully');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
