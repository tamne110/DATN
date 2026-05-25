import { PaymentStatus, ScheduleStatus, TicketStatus } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/app-error.js';
import { decimalToNumber, parseDateOrThrow } from '../utils/parsers.js';

const ACTIVE_SCHEDULE_STATUSES = [ScheduleStatus.SCHEDULED, ScheduleStatus.COMPLETED];
const VALID_TICKET_STATUSES = [TicketStatus.BOOKED, TicketStatus.CHECKED_IN];

const addMinutes = (date, minutes) => new Date(date.getTime() + minutes * 60 * 1000);

const formatScheduleConflict = (schedule) => ({
  scheduleId: schedule.id,
  roomId: schedule.roomId,
  movieTitle: schedule.movie.title,
  startAt: schedule.startAt,
  endAt: schedule.endAt,
  cleanupEndsAt: schedule.cleanupEndsAt,
});

// Helper formatted date YYYY-MM-DD in UTC+7 (Vietnam)
const toVNDataString = (date) => {
  const d = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  return d.toISOString().split('T')[0];
};

export const adminScheduleService = {
  async listSchedules(query) {
    const where = {};

    if (query.roomId) {
      where.roomId = query.roomId;
    }

    if (query.movieId) {
      where.movieId = query.movieId;
    }

    if (query.cinemaId) {
      where.room = { cinemaId: query.cinemaId };
    }

    if (query.date) {
      const startOfDay = new Date(`${query.date}T00:00:00+07:00`);
      const endOfDay = new Date(`${query.date}T23:59:59+07:00`);
      where.startAt = { gte: startOfDay, lte: endOfDay };
    }

    return prisma.schedule.findMany({
      where,
      orderBy: { startAt: 'asc' },
      include: {
        movie: true,
        room: { include: { cinema: true } },
      },
    });
  },

  async createSchedule(payload) {
    const movie = await prisma.movie.findUnique({ where: { id: payload.movieId } });
    if (!movie) {
      throw new AppError(404, 'Movie not found');
    }

    const room = await prisma.room.findUnique({
      where: { id: payload.roomId },
      include: { cinema: true },
    });
    if (!room) {
      throw new AppError(404, 'Room not found');
    }

    if (!room.isActive) {
      throw new AppError(400, `Phòng '${room.name}' đang ở trạng thái bảo trì hoặc không hoạt động.`);
    }

    const startAt = parseDateOrThrow(payload.startAt, 'startAt');
    if (startAt < new Date()) {
      throw new AppError(400, 'Thời gian bắt đầu phải ở trong tương lai.');
    }

    const cleaningBufferMinutes = Number(payload.cleaningBufferMinutes ?? 15);
    if (!Number.isInteger(cleaningBufferMinutes) || cleaningBufferMinutes < 0) {
      throw new AppError(400, 'cleaningBufferMinutes must be an integer >= 0');
    }

    const endAt = payload.endAt ? parseDateOrThrow(payload.endAt, 'endAt') : addMinutes(startAt, movie.durationMinutes);
    const cleanupEndsAt = addMinutes(endAt, cleaningBufferMinutes);

    if (endAt <= startAt) {
      throw new AppError(400, 'endAt must be later than startAt');
    }

    const conflictingSchedules = await prisma.schedule.findMany({
      where: {
        roomId: payload.roomId,
        status: { in: ACTIVE_SCHEDULE_STATUSES },
        startAt: { lt: cleanupEndsAt },
        cleanupEndsAt: { gt: startAt },
      },
      include: {
        movie: true,
      },
      orderBy: { startAt: 'asc' },
    });

    if (conflictingSchedules.length > 0) {
      throw new AppError(409, 'Lịch chiếu bị trùng lặp với các ca khác trong cùng phòng.', {
        requested: {
          roomId: payload.roomId,
          startAt,
          endAt,
          cleanupEndsAt,
        },
        conflicts: conflictingSchedules.map(formatScheduleConflict),
      });
    }

    return prisma.schedule.create({
      data: {
        movieId: payload.movieId,
        roomId: payload.roomId,
        startAt,
        endAt,
        cleaningBufferMinutes,
        cleanupEndsAt,
        basePrice: payload.basePrice,
        status: ScheduleStatus.SCHEDULED,
      },
      include: {
        movie: true,
        room: { include: { cinema: true } },
      },
    });
  },

  async cancelSchedule(scheduleId) {
    const schedule = await prisma.schedule.findUnique({ where: { id: scheduleId } });
    if (!schedule) {
      throw new AppError(404, 'Schedule not found');
    }

    return prisma.schedule.update({
      where: { id: scheduleId },
      data: { status: ScheduleStatus.CANCELLED },
    });
  },

  async createBatchSchedules(payload) {
    const { movieId, roomId, basePrice, cleaningBufferMinutes: rawBuffer, dates, times } = payload;

    if (!movieId || !roomId || !dates?.length || !times?.length) {
      throw new AppError(400, 'movieId, roomId, dates và times là bắt buộc.');
    }

    const movie = await prisma.movie.findUnique({ where: { id: movieId } });
    if (!movie) throw new AppError(404, 'Movie not found');

    const room = await prisma.room.findUnique({ where: { id: roomId }, include: { cinema: true } });
    if (!room) throw new AppError(404, 'Room not found');
    if (!room.isActive) throw new AppError(400, `Phòng '${room.name}' không hoạt động.`);

    const cleaningBufferMinutes = Number(rawBuffer ?? 15);
    const created = [];
    const skipped = [];

    for (const dateStr of dates) {
      for (const timeStr of times) {
        const startAt = new Date(`${dateStr}T${timeStr}:00+07:00`);
        const endAt = addMinutes(startAt, movie.durationMinutes);
        const cleanupEndsAt = addMinutes(endAt, cleaningBufferMinutes);

        const conflicts = await prisma.schedule.findMany({
          where: {
            roomId,
            status: { in: ACTIVE_SCHEDULE_STATUSES },
            startAt: { lt: cleanupEndsAt },
            cleanupEndsAt: { gt: startAt },
          },
        });

        if (conflicts.length > 0) {
          skipped.push({ date: dateStr, time: timeStr, reason: 'Xung đột lịch chiếu' });
          continue;
        }

        const schedule = await prisma.schedule.create({
          data: {
            movieId,
            roomId,
            startAt,
            endAt,
            cleaningBufferMinutes,
            cleanupEndsAt,
            basePrice,
            status: ScheduleStatus.SCHEDULED,
          },
        });
        created.push(schedule);
      }
    }

    return {
      created: created.length,
      skipped: skipped.length,
      skippedDetails: skipped,
      schedules: created,
    };
  },
};

export const adminReportService = {
  async revenueByCinema(query) {
    const paymentWhere = {
      status: PaymentStatus.PAID,
    };

    if (query.dateFrom || query.dateTo) {
      paymentWhere.paidAt = {};
      if (query.dateFrom) {
        paymentWhere.paidAt.gte = parseDateOrThrow(query.dateFrom, 'dateFrom');
      }
      if (query.dateTo) {
        paymentWhere.paidAt.lte = parseDateOrThrow(query.dateTo, 'dateTo');
      }
    }

    const payments = await prisma.payment.findMany({
      where: paymentWhere,
      include: {
        booking: {
          include: {
            schedule: {
              include: {
                room: {
                  include: {
                    cinema: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    const grouped = new Map();

    payments.forEach((payment) => {
      const cinema = payment.booking.schedule.room.cinema;
      const current = grouped.get(cinema.id) || {
        cinemaId: cinema.id,
        cinemaCode: cinema.code,
        cinemaName: cinema.name,
        totalRevenue: 0,
        paymentCount: 0,
      };

      current.totalRevenue += decimalToNumber(payment.amount);
      current.paymentCount += 1;
      grouped.set(cinema.id, current);
    });

    return Array.from(grouped.values()).sort((a, b) => b.totalRevenue - a.totalRevenue);
  },

  async topMovies(query) {
    const where = {
      status: { in: VALID_TICKET_STATUSES },
    };

    if (query.dateFrom || query.dateTo) {
      where.createdAt = {};
      if (query.dateFrom) {
        where.createdAt.gte = parseDateOrThrow(query.dateFrom, 'dateFrom');
      }
      if (query.dateTo) {
        where.createdAt.lte = parseDateOrThrow(query.dateTo, 'dateTo');
      }
    }

    const tickets = await prisma.ticket.findMany({
      where,
      include: {
        schedule: {
          include: {
            movie: true,
          },
        },
      },
    });

    const grouped = new Map();

    tickets.forEach((ticket) => {
      const movie = ticket.schedule.movie;
      const current = grouped.get(movie.id) || {
        movieId: movie.id,
        movieCode: movie.code,
        movieTitle: movie.title,
        ticketsSold: 0,
      };

      current.ticketsSold += 1;
      grouped.set(movie.id, current);
    });

    const limit = Number(query.limit) || 10;
    return Array.from(grouped.values())
      .sort((a, b) => b.ticketsSold - a.ticketsSold)
      .slice(0, limit);
  },

  async occupancy(query) {
    const today = new Date();
    const startOfDay = new Date(today.getTime());
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(today.getTime());
    endOfDay.setHours(23, 59, 59, 999);

    const schedules = await prisma.schedule.findMany({
      where: {
        status: ScheduleStatus.SCHEDULED,
        startAt: { gte: startOfDay, lte: endOfDay },
      },
      include: {
        movie: true,
        room: {
          include: {
            cinema: true,
            seats: {
              where: { status: 'ACTIVE' },
            },
          },
        },
        tickets: {
          where: {
            status: { in: VALID_TICKET_STATUSES },
          },
        },
      },
      orderBy: { startAt: 'asc' }
    });

    return schedules.map((schedule) => {
      const totalSeats = schedule.room.seats.length;
      const soldTickets = schedule.tickets.length;
      const occupancyRate = totalSeats === 0 ? 0 : Number(((soldTickets / totalSeats) * 100).toFixed(2));

      return {
        scheduleId: schedule.id,
        movieId: schedule.movieId,
        movieTitle: schedule.movie.title,
        cinemaId: schedule.room.cinemaId,
        cinemaName: schedule.room.cinema.name,
        roomId: schedule.roomId,
        roomName: schedule.room.name,
        startAt: schedule.startAt,
        endAt: schedule.endAt,
        totalSeats,
        soldTickets,
        occupancyRate,
      };
    });
  },

  async getTicketTypeDistribution() {
    const tickets = await prisma.ticket.findMany({
      where: { status: { in: VALID_TICKET_STATUSES } },
      include: { seat: true }
    });

    const dist = { REGULAR: 0, VIP: 0, COUPLE: 0 };
    tickets.forEach(t => {
      const type = t.seat.seatType || 'REGULAR';
      if (dist[type] !== undefined) dist[type]++;
      else dist.REGULAR++;
    });

    const total = tickets.length || 1;
    return Object.entries(dist).map(([type, count]) => ({
      type,
      count,
      percentage: Number(((count / total) * 100).toFixed(1))
    }));
  },

  async getDashboardStats() {
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const [
      cinemaCount,
      movieCount,
      scheduleStats,
      totalRevenueData,
      recentPayments
    ] = await Promise.all([
      prisma.cinema.count(),
      prisma.movie.count(),
      prisma.schedule.groupBy({
        by: ['status'],
        _count: { _all: true }
      }),
      prisma.payment.aggregate({
        where: { status: PaymentStatus.PAID },
        _sum: { amount: true }
      }),
      prisma.payment.findMany({
        where: {
          status: PaymentStatus.PAID,
          paidAt: { gte: sevenDaysAgo, lte: today }
        },
        select: {
          amount: true,
          paidAt: true
        }
      })
    ]);

    const stats = {
      SCHEDULED: 0,
      CANCELLED: 0,
      COMPLETED: 0,
      total: 0
    };
    scheduleStats.forEach(s => {
      stats[s.status] = s._count._all;
      stats.total += s._count._all;
    });

    const revenueTrend = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = toVNDataString(d); // Consistent date comparison in UTC+7
      
      const dayRevenue = recentPayments
        .filter(p => toVNDataString(p.paidAt) === dateStr)
        .reduce((sum, p) => sum + decimalToNumber(p.amount), 0);
        
      revenueTrend.push({
        date: dateStr,
        label: `Ngày ${d.getDate()}/${d.getMonth() + 1}`,
        revenue: dayRevenue
      });
    }

    return {
      cinemaCount,
      movieCount,
      schedules: stats,
      totalRevenue: decimalToNumber(totalRevenueData._sum.amount || 0),
      revenueTrend
    };
  },

  async getBookingTrend() {
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const tickets = await prisma.ticket.findMany({
      where: {
        status: { in: VALID_TICKET_STATUSES },
        createdAt: { gte: startOfToday, lte: today }
      },
      select: { createdAt: true }
    });

    // Group by hour (2h blocks)
    const blocks = Array(12).fill(0);
    tickets.forEach(t => {
      const hour = new Date(t.createdAt.getTime() + 7 * 60 * 60 * 1000).getHours();
      const blockIndex = Math.floor(hour / 2);
      if (blockIndex >= 0 && blockIndex < 12) {
        blocks[blockIndex]++;
      }
    });

    const max = Math.max(...blocks, 1);
    return blocks.map((count, i) => ({
      hour: `${i * 2}h`,
      count,
      percentage: Math.round((count / max) * 100)
    }));
  }
};
