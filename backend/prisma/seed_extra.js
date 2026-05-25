import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting extra seeding...');

  // 1. Cinema
  const cinema1 = await prisma.cinema.create({
    data: {
      code: 'CINE-002',
      name: 'CGV Vincom Bà Triệu',
      addressLine: '191 Bà Triệu',
      city: 'Hà Nội',
      district: 'Hai Bà Trưng',
    },
  });
  const cinema2 = await prisma.cinema.create({
    data: {
      code: 'CINE-003',
      name: 'Lotte Cinema Gò Vấp',
      addressLine: '242 Nguyễn Văn Lượng',
      city: 'TP. Hồ Chí Minh',
      district: 'Gò Vấp',
    },
  });
  console.log('Added 2 Cinemas');

  // 2. Room
  const room1 = await prisma.room.create({
    data: {
      cinemaId: cinema1.id,
      code: 'P01-BT',
      name: 'Phòng Chiếu 1',
      roomType: 'STANDARD',
      totalRows: 10,
      totalColumns: 12,
    },
  });
  const room2 = await prisma.room.create({
    data: {
      cinemaId: cinema2.id,
      code: 'P01-GV',
      name: 'Phòng Chiếu 1',
      roomType: 'IMAX',
      totalRows: 15,
      totalColumns: 20,
    },
  });
  console.log('Added 2 Rooms');

  // 3. Seat (Mỗi phòng 2 ghế mẫu)
  await prisma.seat.createMany({
    data: [
      { roomId: room1.id, rowLabel: 'A', columnNumber: 1, seatNumber: 'A1', seatType: 'STANDARD' },
      { roomId: room1.id, rowLabel: 'A', columnNumber: 2, seatNumber: 'A2', seatType: 'STANDARD' },
      { roomId: room2.id, rowLabel: 'I', columnNumber: 5, seatNumber: 'I5', seatType: 'VIP' },
      { roomId: room2.id, rowLabel: 'I', columnNumber: 6, seatNumber: 'I6', seatType: 'VIP' },
    ],
  });
  console.log('Added seats');

  // 4. Movie
  const movie1 = await prisma.movie.create({
    data: {
      code: 'MOV-002',
      title: 'Dune: Part Two',
      slug: 'dune-part-two',
      durationMinutes: 166,
      genres: ['Action', 'Adventure', 'Sci-Fi'],
      status: 'NOW_SHOWING',
      gallery: {
        create: [
          { imageUrl: 'movies/dune-gallery-1.jpg', displayOrder: 1 },
          { imageUrl: 'movies/dune-gallery-2.jpg', displayOrder: 2 },
        ]
      }
    },
  });
  const movie2 = await prisma.movie.create({
    data: {
      code: 'MOV-003',
      title: 'Oppenheimer',
      slug: 'oppenheimer',
      durationMinutes: 180,
      genres: ['Biography', 'Drama', 'History'],
      status: 'NOW_SHOWING',
      gallery: {
        create: [
          { imageUrl: 'movies/oppenheimer-gallery-1.jpg', displayOrder: 1 },
          { imageUrl: 'movies/oppenheimer-gallery-2.jpg', displayOrder: 2 },
        ]
      }
    },
  });
  console.log('Added 2 Movies');

  // 5. Schedule
  const schedule1 = await prisma.schedule.create({
    data: {
      movieId: movie1.id,
      roomId: room1.id,
      startAt: new Date('2026-05-01T10:00:00Z'),
      endAt: new Date('2026-05-01T12:46:00Z'),
      cleanupEndsAt: new Date('2026-05-01T13:00:00Z'),
      basePrice: 90000,
    },
  });
  const schedule2 = await prisma.schedule.create({
    data: {
      movieId: movie2.id,
      roomId: room2.id,
      startAt: new Date('2026-05-01T14:00:00Z'),
      endAt: new Date('2026-05-01T17:00:00Z'),
      cleanupEndsAt: new Date('2026-05-01T17:15:00Z'),
      basePrice: 150000,
    },
  });
  console.log('Added 2 Schedules');

  // 6. Combo
  const combo1 = await prisma.combo.create({
    data: {
      code: 'CB-001',
      name: 'Combo Bắp Nước Solo',
      price: 85000,
      status: 'ACTIVE',
    },
  });
  const combo2 = await prisma.combo.create({
    data: {
      code: 'CB-002',
      name: 'Combo Couple Siêu To',
      price: 155000,
      status: 'ACTIVE',
    },
  });
  console.log('Added 2 Combos');

  // 7. Booking
  // Lấy 1 user bất kỳ để gắn vào booking
  const user = await prisma.user.findFirst();
  const booking1 = await prisma.booking.create({
    data: {
      code: 'BK-00001',
      scheduleId: schedule1.id,
      customerId: user?.id,
      channel: 'ONLINE',
      status: 'CONFIRMED',
      subtotalAmount: 90000,
      totalAmount: 90000,
    },
  });
  const booking2 = await prisma.booking.create({
    data: {
      code: 'BK-00002',
      scheduleId: schedule2.id,
      customerId: user?.id,
      channel: 'ONLINE',
      status: 'PENDING',
      subtotalAmount: 150000,
      totalAmount: 150000,
    },
  });
  console.log('Added 2 Bookings');

  // 8. Payment
  await prisma.payment.create({
    data: {
      bookingId: booking1.id,
      method: 'MOMO',
      status: 'PAID',
      amount: 90000,
      paidAt: new Date(),
    },
  });
  await prisma.payment.create({
    data: {
      bookingId: booking2.id,
      method: 'ZALOPAY',
      status: 'PENDING',
      amount: 150000,
    },
  });
  console.log('Added 2 Payments');

  console.log('Extra seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
