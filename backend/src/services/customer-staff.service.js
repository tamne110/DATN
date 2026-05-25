import { BookingChannel, BookingStatus, HoldStatus, PaymentMethod, PaymentStatus, ScheduleStatus, TicketStatus } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/app-error.js';
import { getFullImageUrl } from '../utils/file.util.js';
import { seatStateService } from './seat-state.service.js';
import { ticketDeliveryService } from './ticket-delivery.service.js';

const ACTIVE_TICKET_STATUSES = [TicketStatus.BOOKED, TicketStatus.CHECKED_IN];
const ONLINE_PAYMENT_METHODS = [PaymentMethod.MOMO, PaymentMethod.ZALOPAY, PaymentMethod.ATM_CARD, PaymentMethod.VISA, PaymentMethod.MASTER_CARD, PaymentMethod.VNPAY];

const makeUniqueSuffix = () => `${Date.now()}${Math.floor(Math.random() * 1000)}`;
const normalizeUserAvatar = (user) => (user ? { ...user, avatarUrl: getFullImageUrl(user.avatarUrl) } : user);
const VN_TZ = 'Asia/Ho_Chi_Minh';
const formatScheduleDate = (value) => new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', timeZone: VN_TZ }).format(new Date(value));
const formatScheduleTime = (value) => new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: VN_TZ }).format(new Date(value));
const normalizeMovie = (movie) => {
  if (!movie) return null;
  return { 
    ...movie, 
    duration: movie.durationMinutes, 
    posterUrl: getFullImageUrl(movie.posterUrl),
    director: movie.director || null,
    actors: movie.actors || null,
    genres: Array.isArray(movie.genres) ? movie.genres : []
  };
};
const normalizeCinema = (cinema) => (cinema ? { ...cinema } : cinema);
const normalizeRoom = (room) => (room ? { ...room, cinema: normalizeCinema(room.cinema) } : room);
const normalizeSchedule = (schedule) => schedule ? ({
  ...schedule,
  movie: normalizeMovie(schedule.movie),
  room: normalizeRoom(schedule.room),
  startTime: formatScheduleTime(schedule.startAt),
  endTime: formatScheduleTime(schedule.endAt),
  roomName: schedule.room?.name || null,
  date: formatScheduleDate(schedule.startAt),
}) : schedule;
const normalizeStaffAdjustmentResponse = (booking) => {
  if (!booking) return null;
  return {
    bookingId: booking.id,
    bookingCode: booking.code,
    scheduleId: booking.scheduleId,
    movieTitle: booking.schedule.movie.title,
    startTime: booking.schedule.startAt,
    roomName: booking.schedule.room.name,
    seats: booking.tickets.map(t => ({
      id: t.seat.id,
      seatNumber: t.seat.seatNumber,
      type: t.seat.seatType,
    })),
    ticketPrice: Number(booking.tickets.reduce((sum, t) => sum + Number(t.unitPrice), 0)),
    totalAmount: Number(booking.totalAmount),
    basePrice: Number(booking.schedule.basePrice),
    combos: booking.bookingCombos.map(bc => ({
      comboId: bc.comboId,
      combo: bc.combo,
      price: Number(bc.unitPrice),
      quantity: bc.quantity,
      totalPrice: Number(bc.totalPrice),
      customization: bc.customization
    })),
    createdAt: booking.createdAt,
  };
};

const normalizeBooking = (booking) => booking ? ({
  ...booking,
  schedule: normalizeSchedule(booking.schedule),
}) : booking;


const resolveActor = (reqBody, auth) => ({
  userId: auth?.userId || reqBody.userId || null,
  sessionToken: reqBody.sessionToken || null,
});

const ensureActor = (actor) => {
  if (!actor.userId && !actor.sessionToken) {
    throw new AppError(400, 'userId header or sessionToken is required');
  }
};

const loadScheduleOrThrow = async (scheduleId) => {
  const schedule = await prisma.schedule.findUnique({
    where: { id: scheduleId },
    include: {
      movie: true,
      room: {
        include: {
          cinema: true,
          seats: true,
        },
      },
    },
  });

  if (!schedule || schedule.status !== ScheduleStatus.SCHEDULED) {
    throw new AppError(404, 'Schedule not found or unavailable');
  }

  return schedule;
};

const getSeatMap = (schedule) => new Map(schedule.room.seats.map((seat) => [seat.id, seat]));

const buildTicketCode = (seatNumber) => `TKT-${seatNumber}-${makeUniqueSuffix()}`;
const buildBookingCode = () => `BKG-${makeUniqueSuffix()}`;
const buildPaymentTxnId = (method) => `PAY-${method}-${makeUniqueSuffix()}`;

const validateSeatsBelongToScheduleRoom = (seatIds, seatMap) => {
  seatIds.forEach((seatId) => {
    if (!seatMap.has(seatId)) {
      throw new AppError(400, `Seat ${seatId} does not belong to the schedule room`);
    }
  });
};

const assertNoSoldTickets = async (scheduleId, seatIds) => {
  const soldTickets = await prisma.ticket.findMany({
    where: {
      scheduleId,
      seatId: { in: seatIds },
      status: { in: ACTIVE_TICKET_STATUSES },
    },
  });

  if (soldTickets.length > 0) {
    throw new AppError(409, 'Some seats have already been sold', {
      seatIds: soldTickets.map((ticket) => ticket.seatId),
    });
  }
};

const assertNoActiveHoldByOthers = async (scheduleId, seatIds, actor = {}) => {
  await seatStateService.releaseExpiredHolds(scheduleId);

  const holds = await prisma.seatHold.findMany({
    where: {
      scheduleId,
      seatId: { in: seatIds },
      status: HoldStatus.ACTIVE,
      expiresAt: { gt: new Date() },
    },
  });

  const conflicts = holds.filter((hold) => {
    if (actor.userId && hold.userId === actor.userId) {
      return false;
    }

    if (actor.sessionToken && hold.sessionToken === actor.sessionToken) {
      return false;
    }

    return true;
  });

  if (conflicts.length > 0) {
    throw new AppError(409, 'Some seats are currently held by another customer', {
      seatIds: conflicts.map((hold) => hold.seatId),
    });
  }
};

const computeComboTotals = async (tx, combos) => {
  if (!combos?.length) {
    return { subtotal: 0, items: [] };
  }

  const comboIds = combos.map((item) => item.comboId || item.id);
  const comboRecords = await tx.combo.findMany({ where: { id: { in: comboIds } } });
  const comboMap = new Map(comboRecords.map((combo) => [combo.id, combo]));

  const items = combos.map((item) => {
    const resolvedComboId = item.comboId || item.id;
    const combo = comboMap.get(resolvedComboId);
    if (!combo) {
      throw new AppError(404, `Combo ${resolvedComboId} not found`);
    }

    const quantity = Number(item.quantity) || 1;
    const unitPrice = Number(combo.price);
    return {
      comboId: combo.id,
      quantity,
      unitPrice,
      totalPrice: unitPrice * quantity,
    };
  });

  return {
    subtotal: items.reduce((sum, item) => sum + item.totalPrice, 0),
    items,
  };
};

const attachTicketQrCodes = async (tickets) => {
  const enrichedTickets = [];

  for (const ticket of tickets) {
    const qr = await ticketDeliveryService.generateQrCode({
      ticketCode: ticket.code,
      qrCode: ticket.qrCode,
      scheduleId: ticket.scheduleId,
      seatNumber: ticket.seat.seatNumber,
    });

    enrichedTickets.push({
      ...ticket,
      qrImage: qr.imageData,
    });
  }

  return enrichedTickets;
};

const resolveRecipientEmail = async (payload, actorUserId) => {
  if (payload.email) {
    return payload.email;
  }
  
  if (payload.customerEmail) {
    return payload.customerEmail;
  }

  if (!actorUserId) {
    return null;
  }

  const user = await prisma.user.findUnique({ where: { id: actorUserId } });
  return user?.email || null;
};

export const customerService = {
  async listMovies() {
    const movies = await prisma.movie.findMany({
      where: {
        status: { in: ['NOW_SHOWING', 'UPCOMING'] },
        OR: [
          { endDate: null },
          { endDate: { gte: new Date() } }
        ],
      },
      orderBy: [{ status: 'asc' }, { releaseDate: 'asc' }],
    });

    return movies.map(normalizeMovie);
  },

  async getMovieById(movieId) {
    const movie = await prisma.movie.findUnique({
      where: { id: movieId },
      include: {
        gallery: {
          orderBy: { displayOrder: 'asc' },
        },
      },
    });

    if (!movie || !['NOW_SHOWING', 'UPCOMING'].includes(movie.status)) {
      throw new AppError(404, 'Movie not found');
    }

    return {
      ...normalizeMovie(movie),
      gallery: (movie.gallery || []).map((image) => ({
        ...image,
        imageUrl: getFullImageUrl(image.imageUrl),
      })),
    };
  },

  async listCombos() {
    const combos = await prisma.combo.findMany({
      where: { status: 'ACTIVE' },
      orderBy: { name: 'asc' },
    });
    return combos.map(combo => ({
      ...combo,
      comboId: combo.code,
      isCustom: combo.isCustom,
      category: combo.category,
      desc: combo.description
    }));
  },

  async listCinemas(query = {}) {
    const where = { isActive: true };
    if (query.city) {
      where.city = query.city;
    }
    return prisma.cinema.findMany({
      where,
      orderBy: { name: 'asc' },
    });
  },

  async getCinemaMovies(cinemaId) {
    // Tìm các movies có lịch chiếu (Schedule) tại rạp này
    const schedules = await prisma.schedule.findMany({
      where: {
        room: { cinemaId },
        status: ScheduleStatus.SCHEDULED,
        startAt: { gte: new Date() }
      },
      select: {
        movie: true
      },
      distinct: ['movieId']
    });

    return schedules.map((s) => normalizeMovie(s.movie));
  },

  async getCinemaById(cinemaId) {
    return prisma.cinema.findUnique({
      where: { id: cinemaId, isActive: true },
    });
  },

  async listRoomsByCinema(cinemaId) {
    return prisma.room.findMany({
      where: {
        cinemaId,
        isActive: true,
      },
      include: {
        seats: true,
      },
      orderBy: { name: 'asc' },
    });
  },

  async listSchedules(query) {
    const where = {
      status: ScheduleStatus.SCHEDULED,
    };

    if (query.movieId) {
      where.movieId = query.movieId;
    }

    if (query.roomId) {
      where.roomId = query.roomId;
    }

    if (query.cinemaId) {
      where.room = { cinemaId: query.cinemaId };
    }

    if (query.date) {
      const startOfDay = new Date(`${query.date}T00:00:00+07:00`);
      const endOfDay = new Date(`${query.date}T23:59:59+07:00`);
      where.startAt = { gte: startOfDay, lte: endOfDay };
    } else {
      where.startAt = { gte: new Date() };
    }

    const schedules = await prisma.schedule.findMany({
      where,
      include: {
        movie: true,
        room: {
          include: {
            cinema: true,
          },
        },
      },
      orderBy: { startAt: 'asc' },
    });

    return schedules.map(normalizeSchedule);
  },

  async getSeatMap(scheduleId) {
    const state = await seatStateService.getScheduleSeatState(scheduleId);
    if (!state) {
      throw new AppError(404, 'Schedule not found');
    }

    return state;
  },

  async holdSeats(scheduleId, payload, auth) {
    const actor = resolveActor(payload, auth);
    ensureActor(actor);

    const seatIds = Array.from(new Set(payload.seatIds || []));
    if (!seatIds.length) {
      throw new AppError(400, 'seatIds is required');
    }

    const schedule = await loadScheduleOrThrow(scheduleId);
    const seatMap = getSeatMap(schedule);
    validateSeatsBelongToScheduleRoom(seatIds, seatMap);
    await assertNoSoldTickets(scheduleId, seatIds);
    await assertNoActiveHoldByOthers(scheduleId, seatIds, actor);

    const holdExpiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await prisma.$transaction(async (tx) => {
      await tx.seatHold.updateMany({
        where: {
          scheduleId,
          seatId: { in: seatIds },
          status: HoldStatus.ACTIVE,
          ...(actor.userId ? { userId: actor.userId } : { sessionToken: actor.sessionToken }),
        },
        data: { status: HoldStatus.RELEASED },
      });

      await tx.seatHold.createMany({
        data: seatIds.map((seatId) => ({
          scheduleId,
          seatId,
          userId: actor.userId,
          sessionToken: actor.sessionToken,
          status: HoldStatus.ACTIVE,
          expiresAt: holdExpiresAt,
        })),
      });
    });

    await seatStateService.broadcastScheduleSeatState(scheduleId);

    return {
      scheduleId,
      seatIds,
      expiresAt: holdExpiresAt,
      message: 'Seats are held for 5 minutes',
    };
  },

  async mockPayment(payload, auth) {
    const actor = resolveActor(payload, auth);
    ensureActor(actor);

    const seatIds = Array.from(new Set(payload.seatIds || []));
    if (!payload.scheduleId || !seatIds.length) {
      throw new AppError(400, 'scheduleId and seatIds are required');
    }

    const paymentMethod = String(payload.paymentMethod || PaymentMethod.MOMO).toUpperCase();
    if (!ONLINE_PAYMENT_METHODS.includes(paymentMethod)) {
      throw new AppError(400, 'paymentMethod must be one of MOMO, ZALOPAY, ATM_CARD, VISA, MASTER_CARD, VNPAY');
    }

    const schedule = await loadScheduleOrThrow(payload.scheduleId);
    const seatMap = getSeatMap(schedule);
    validateSeatsBelongToScheduleRoom(seatIds, seatMap);
    await assertNoSoldTickets(payload.scheduleId, seatIds);

    const holds = await prisma.seatHold.findMany({
      where: {
        scheduleId: payload.scheduleId,
        seatId: { in: seatIds },
        status: HoldStatus.ACTIVE,
        expiresAt: { gt: new Date() },
        ...(actor.userId ? { userId: actor.userId } : { sessionToken: actor.sessionToken }),
      },
    });

    if (holds.length !== seatIds.length) {
      throw new AppError(409, 'All selected seats must be actively held before payment');
    }

    const seatSubtotal = Number(schedule.basePrice) * seatIds.length;

    const result = await prisma.$transaction(async (tx) => {
      const comboSummary = await computeComboTotals(tx, payload.combos || []);
      const totalAmount = seatSubtotal + comboSummary.subtotal;
      const booking = await tx.booking.create({
        data: {
          code: buildBookingCode(),
          scheduleId: payload.scheduleId,
          customerId: actor.userId,
          channel: BookingChannel.ONLINE,
          status: BookingStatus.CONFIRMED,
          subtotalAmount: totalAmount,
          discountAmount: 0,
          totalAmount,
          expiresAt: holds[0].expiresAt,
          confirmedAt: new Date(),
        },
      });

      if (comboSummary.items.length) {
        await tx.bookingCombo.createMany({
          data: comboSummary.items.map((item) => ({
            bookingId: booking.id,
            comboId: item.comboId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            totalPrice: item.totalPrice,
          })),
        });

        // Trừ tồn kho bắp nước (Combo)
        for (const item of comboSummary.items) {
          await tx.combo.update({
            where: { id: item.comboId },
            data: {
              stockQuantity: {
                decrement: item.quantity,
              },
            },
          });
        }
      }

      await tx.payment.create({
        data: {
          bookingId: booking.id,
          method: paymentMethod,
          status: PaymentStatus.PAID,
          gatewayTxnId: buildPaymentTxnId(paymentMethod),
          amount: totalAmount,
          paidAt: new Date(),
        },
      });

      for (const seatId of seatIds) {
        const seat = seatMap.get(seatId);
        const qrPayload = await ticketDeliveryService.generateQrCode({
          scheduleId: payload.scheduleId,
          seatId,
          seatNumber: seat.seatNumber,
          bookingCode: booking.code,
        });

        await tx.ticket.create({
          data: {
            code: buildTicketCode(seat.seatNumber),
            bookingId: booking.id,
            scheduleId: payload.scheduleId,
            seatId,
            ownerUserId: actor.userId,
            qrCode: qrPayload.rawValue,
            unitPrice: seat.seatType === 'VIP' ? Number(schedule.basePrice) + 20000 : (seat.seatType === 'COUPLE' ? Number(schedule.basePrice) * 2 : Number(schedule.basePrice)),
            status: TicketStatus.BOOKED,
          },
        });
      }

      await tx.seatHold.updateMany({
        where: {
          id: { in: holds.map((hold) => hold.id) },
        },
        data: {
          status: HoldStatus.CONVERTED,
        },
      });

      return tx.booking.findUnique({
        where: { id: booking.id },
        include: {
          schedule: {
            include: {
              movie: true,
              room: {
                include: { cinema: true },
              },
            },
          },
          tickets: {
            include: {
              seat: true,
            },
          },
          bookingCombos: {
            include: {
              combo: true,
            },
          },
          payments: true,
        },
      });
    });

    const enrichedTickets = await attachTicketQrCodes(result.tickets);
    const recipient = await resolveRecipientEmail(payload, actor.userId);
    const emailResult = await ticketDeliveryService.sendBookingConfirmation({
      to: recipient,
      booking: result,
      tickets: enrichedTickets,
    });

    await seatStateService.broadcastScheduleSeatState(payload.scheduleId);

    const normalizedBooking = normalizeBooking({
      ...result,
      tickets: enrichedTickets,
    });

    return {
      bookingId: normalizedBooking.id,
      bookingCode: normalizedBooking.code,
      totalAmount: normalizedBooking.totalAmount,
      seats: normalizedBooking.tickets?.map((ticket) => ticket.seat?.seatNumber).filter(Boolean) || [],
      booking: normalizedBooking,
      email: emailResult,
    };
  },

  async updateProfile(userId, payload) {
    if (!userId) {
      throw new AppError(401, 'Unauthorized');
    }

    const { fullName, phoneNumber, hometown } = payload;

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        fullName,
        phoneNumber,
        hometown,
      },
    });

    return normalizeUserAvatar(updatedUser);
  },

  async uploadAvatar(userId, fileBuffer, fileName, mimeType) {
    if (!userId) {
      throw new AppError(401, 'Unauthorized');
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new AppError(404, 'User not found');
    }

    try {
      // Import storageService here to avoid circular dependency if any
      const { storageService } = await import('./storage.service.js');
      
      // Delete old avatar if exists
      if (user.avatarUrl && !user.avatarUrl.startsWith('http')) {
        await storageService.deleteFile(user.avatarUrl);
      }

      // Upload new avatar
      const relativePath = await storageService.uploadFile(fileBuffer, fileName, mimeType);

      // Update user with relative path
      const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: { avatarUrl: relativePath },
      });

      return normalizeUserAvatar(updatedUser);
    } catch (error) {
      console.error('Upload Avatar Error:', error);
      throw new AppError(500, 'Lỗi khi tải ảnh lên hệ thống lưu trữ');
    }
  },

  async getMyBookings(userId) {
    if (!userId) throw new AppError(401, 'Unauthorized');

    const bookings = await prisma.booking.findMany({
      where: { customerId: userId },
      orderBy: { createdAt: 'desc' },
      include: {
        schedule: {
          include: {
            movie: true,
            room: { include: { cinema: true } },
          },
        },
        tickets: { include: { seat: true } },
        bookingCombos: { include: { combo: true } },
        payments: true,
      },
    });

    return bookings.map(booking => {
      const sanitized = { ...booking };
      if (sanitized.totalAmount) sanitized.totalAmount = Number(sanitized.totalAmount);
      if (sanitized.tickets) {
        sanitized.tickets = sanitized.tickets.map(t => ({
          ...t,
          unitPrice: t.unitPrice ? Number(t.unitPrice) : 0
        }));
      }
      if (sanitized.bookingCombos) {
        sanitized.bookingCombos = sanitized.bookingCombos.map(bc => ({
          ...bc,
          unitPrice: bc.unitPrice ? Number(bc.unitPrice) : 0,
          totalPrice: bc.totalPrice ? Number(bc.totalPrice) : 0
        }));
      }
      return sanitized;
    });
  },
};

export const staffService = {
  async createCounterSale(payload, auth) {
    const staffId = auth?.userId || null;
    const seatIds = Array.from(new Set(payload.seatIds || []));

    if (!payload.scheduleId || !seatIds.length) {
      throw new AppError(400, 'scheduleId and seatIds are required');
    }

    const schedule = await loadScheduleOrThrow(payload.scheduleId);
    const seatMap = getSeatMap(schedule);
    validateSeatsBelongToScheduleRoom(seatIds, seatMap);
    await assertNoSoldTickets(payload.scheduleId, seatIds);
    await assertNoActiveHoldByOthers(payload.scheduleId, seatIds, {});

    const seatSubtotal = Number(schedule.basePrice) * seatIds.length;

    const result = await prisma.$transaction(async (tx) => {
      const comboSummary = await computeComboTotals(tx, payload.combos || []);
      const totalAmount = seatSubtotal + comboSummary.subtotal;
      const paymentMethod = payload.paymentMethod ? String(payload.paymentMethod).toUpperCase() : PaymentMethod.CASH;

      const booking = await tx.booking.create({
        data: {
          code: buildBookingCode(),
          scheduleId: payload.scheduleId,
          customerId: payload.customerId || null,
          handledByStaffId: staffId,
          channel: BookingChannel.COUNTER,
          status: BookingStatus.CONFIRMED,
          subtotalAmount: totalAmount,
          discountAmount: 0,
          totalAmount,
          confirmedAt: new Date(),
        },
      });

      if (comboSummary.items.length) {
        await tx.bookingCombo.createMany({
          data: comboSummary.items.map((item) => ({
            bookingId: booking.id,
            comboId: item.comboId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            totalPrice: item.totalPrice,
          })),
        });
      }

      await tx.payment.create({
        data: {
          bookingId: booking.id,
          method: paymentMethod,
          status: PaymentStatus.PAID,
          gatewayTxnId: buildPaymentTxnId(paymentMethod),
          amount: totalAmount,
          paidAt: new Date(),
        },
      });

      for (const seatId of seatIds) {
        const seat = seatMap.get(seatId);
        const qrPayload = await ticketDeliveryService.generateQrCode({
          scheduleId: payload.scheduleId,
          seatId,
          seatNumber: seat.seatNumber,
          bookingCode: booking.code,
        });

        await tx.ticket.create({
          data: {
            code: buildTicketCode(seat.seatNumber),
            bookingId: booking.id,
            scheduleId: payload.scheduleId,
            seatId,
            ownerUserId: payload.customerId || null,
            qrCode: qrPayload.rawValue,
            unitPrice: Number(schedule.basePrice),
            status: TicketStatus.BOOKED,
          },
        });
      }

      return tx.booking.findUnique({
        where: { id: booking.id },
        include: {
          tickets: { include: { seat: true } },
          payments: true,
          bookingCombos: { include: { combo: true } },
          schedule: {
            include: {
              movie: true,
              room: { include: { cinema: true } },
            },
          },
        },
      });
    });

    const enrichedTickets = await attachTicketQrCodes(result.tickets);
    const recipient = await resolveRecipientEmail(payload, null);
    
    if (recipient) {
      await ticketDeliveryService.sendBookingConfirmation({
        to: recipient,
        booking: result,
        tickets: enrichedTickets,
      });
    }

    await seatStateService.broadcastScheduleSeatState(payload.scheduleId);
    return result;
  },

  async getStaffSalesHistory(staffId) {
    if (!staffId) throw new AppError(401, 'Unauthorized');

    const bookings = await prisma.booking.findMany({
      where: { handledByStaffId: staffId },
      orderBy: { createdAt: 'desc' },
      include: {
        schedule: {
          include: {
            movie: true,
            room: { include: { cinema: true } },
          },
        },
        tickets: { include: { seat: true } },
        bookingCombos: { include: { combo: true } },
        payments: true,
      },
    });

    return bookings.map(booking => {
      const sanitized = { ...booking };
      if (sanitized.totalAmount) sanitized.totalAmount = Number(sanitized.totalAmount);
      if (sanitized.tickets) {
        sanitized.tickets = sanitized.tickets.map(t => ({
          ...t,
          unitPrice: t.unitPrice ? Number(t.unitPrice) : 0
        }));
      }
      return sanitized;
    });
  },

  async checkInByQr(code, auth) {
    if (!code) {
      throw new AppError(400, 'Code is required');
    }

    // Try finding by individual Ticket QR code first
    let ticket = await prisma.ticket.findUnique({
      where: { qrCode: code },
      include: {
        seat: true,
        booking: true,
        schedule: {
          include: {
            movie: true,
            room: { include: { cinema: true } },
          },
        },
      },
    });

    if (ticket) {
      if (ticket.status !== TicketStatus.BOOKED) {
        throw new AppError(409, `Vé ${ticket.seat.seatNumber} đã được soát hoặc không hợp lệ (${ticket.status})`);
      }

      const now = new Date();
      const startAt = ticket.schedule.startAt;
      const endAt = ticket.schedule.endAt;
      
      // Allow check-in from 30 mins before start until 20 mins after start
      const startWindow = new Date(startAt.getTime() - 30 * 60000);
      const endWindow = new Date(startAt.getTime() + 20 * 60000);

      if (now < startWindow) {
        throw new AppError(409, `Chưa đến giờ soát vé. Suất chiếu bắt đầu lúc ${startAt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`);
      }
      
      if (now > endWindow) {
        if (now > endAt) {
          throw new AppError(409, 'Vé đã hết hạn (Suất chiếu đã kết thúc)');
        }
        throw new AppError(409, 'Suất chiếu này đã bắt đầu quá lâu, không thể soát vé');
      }

      return prisma.ticket.update({
        where: { id: ticket.id },
        data: {
          status: TicketStatus.CHECKED_IN,
          checkedInAt: now,
          checkedInById: auth?.userId || null,
        },
        include: {
          seat: true,
          booking: true,
          schedule: {
            include: {
              movie: true,
              room: { include: { cinema: true } },
            },
          },
        },
      });
    }

    // If not a ticket QR, try finding by Booking code
    const booking = await prisma.booking.findUnique({
      where: { code: code },
      include: {
        tickets: {
          include: {
            seat: true,
          },
        },
        schedule: {
          include: {
            movie: true,
            room: { include: { cinema: true } },
          },
        },
      },
    });

    if (!booking) {
      throw new AppError(404, 'Không tìm thấy thông tin vé hoặc booking');
    }

    const availableTickets = booking.tickets.filter(t => t.status === TicketStatus.BOOKED);
    if (availableTickets.length === 0) {
      throw new AppError(409, 'Tất cả vé trong đơn này đã được soát hoặc đã hủy');
    }

    const now = new Date();
    const startAt = booking.schedule.startAt;
    const endAt = booking.schedule.endAt;
    
    // Window: 30 mins before to 20 mins after
    const startWindow = new Date(startAt.getTime() - 30 * 60000);
    const endWindow = new Date(startAt.getTime() + 20 * 60000);

    if (now < startWindow) {
      throw new AppError(409, `Chưa đến giờ soát vé. Suất chiếu bắt đầu lúc ${startAt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`);
    }
    
    if (now > endWindow) {
      if (now > endAt) {
        throw new AppError(409, 'Đơn hàng này đã hết hạn (Suất chiếu đã kết thúc)');
      }
      throw new AppError(409, 'Suất chiếu này đã bắt đầu quá lâu, không thể soát vé');
    }

    // Update all booked tickets to CHECKED_IN
    await prisma.ticket.updateMany({
      where: { 
        bookingId: booking.id,
        status: TicketStatus.BOOKED
      },
      data: {
        status: TicketStatus.CHECKED_IN,
        checkedInAt: now,
        checkedInById: auth?.userId || null,
      }
    });

    // Return a composite object similar to single ticket result
    return {
      bookingCode: booking.code,
      movieTitle: booking.schedule.movie.title,
      startTime: booking.schedule.startAt,
      roomName: booking.schedule.room.name,
      seats: availableTickets.map(t => t.seat.seatNumber),
      status: TicketStatus.CHECKED_IN,
      count: availableTickets.length,
      isMultiple: true,
      combos: booking.bookingCombos?.map(bc => ({
        name: bc.combo.name,
        quantity: bc.quantity
      })) || []
    };
  },

  async getBookingForAdjustment(code) {
    const booking = await prisma.booking.findFirst({
      where: {
        OR: [
          { code: code },
          { tickets: { some: { qrCode: code } } }
        ]
      },
      include: {
        tickets: { include: { seat: true } },
        bookingCombos: { include: { combo: true } },
        schedule: {
          include: {
            movie: true,
            room: {
              include: {
                cinema: true,
              }
            }
          }
        },
      },
    });

    if (!booking) {
      throw new AppError(404, 'Không tìm thấy thông tin đơn hàng này.');
    }

    if (booking.status !== BookingStatus.CONFIRMED) {
      throw new AppError(409, 'Đơn hàng này không hợp lệ (Đã hủy hoặc chưa thanh toán).');
    }

    const isAnyCheckedIn = booking.tickets.some(t => t.status === TicketStatus.CHECKED_IN);
    if (isAnyCheckedIn) {
      throw new AppError(409, 'Vé này đã được soát, không thể điều chỉnh dịch vụ.');
    }

    const now = new Date();
    if (now > booking.schedule.startAt) {
      throw new AppError(409, 'Suất chiếu đã bắt đầu hoặc kết thúc, không thể điều chỉnh dịch vụ.');
    }

    return normalizeStaffAdjustmentResponse(booking);
  },

  async adjustBooking(bookingId, payload, auth) {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        tickets: { include: { seat: true } },
        bookingCombos: { include: { combo: true } },
        schedule: { 
          include: { 
            movie: true,
            room: { include: { seats: true } } 
          } 
        },
      },
    });

    if (!booking) throw new AppError(404, 'Không tìm thấy đơn hàng');
    
    const isAnyCheckedIn = booking.tickets.some(t => t.status === TicketStatus.CHECKED_IN);
    if (isAnyCheckedIn) throw new AppError(409, 'Vé đã được soát, không thể điều chỉnh.');

    if (new Date() > booking.schedule.startAt) throw new AppError(409, 'Suất chiếu đã bắt đầu, không thể điều chỉnh.');

    const seatMap = new Map(booking.schedule.room.seats.map(s => [s.id, s]));
    const seatIds = payload.seatIds || booking.tickets.map(t => t.seatId);

    const result = await prisma.$transaction(async (tx) => {
      // 1. Handle Seats if changed
      let currentTicketTotal = 0;
      if (payload.seatIds) {
        await tx.ticket.deleteMany({ where: { bookingId } });
        for (const seatId of seatIds) {
          const seat = seatMap.get(seatId);
          const unitPrice = seat.seatType === 'VIP' ? Number(booking.schedule.basePrice) + 20000 : (seat.seatType === 'COUPLE' ? Number(booking.schedule.basePrice) * 2 : Number(booking.schedule.basePrice));
          currentTicketTotal += unitPrice;
          await tx.ticket.create({
            data: {
              code: `TKT-${seat.seatNumber}-${Date.now()}`,
              bookingId,
              scheduleId: booking.scheduleId,
              seatId,
              unitPrice,
              status: TicketStatus.BOOKED,
              qrCode: `${booking.code}-${seat.seatNumber}-${Date.now()}`,
            }
          });
        }
      } else {
        currentTicketTotal = booking.tickets.reduce((sum, t) => sum + Number(t.unitPrice), 0);
      }

      // 2. Handle Combos if changed
      let currentComboTotal = 0;
      if (payload.combos) {
        const comboSummary = await computeComboTotals(tx, payload.combos);
        await tx.bookingCombo.deleteMany({ where: { bookingId } });
        if (comboSummary.items.length) {
          await tx.bookingCombo.createMany({
            data: comboSummary.items.map((item) => ({
              bookingId,
              comboId: item.comboId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              totalPrice: item.totalPrice,
            })),
          });
        }
        currentComboTotal = comboSummary.subtotal;
      } else {
        currentComboTotal = booking.bookingCombos.reduce((sum, bc) => sum + Number(bc.totalPrice), 0);
      }

      const newTotal = currentTicketTotal + currentComboTotal;
      const amountDelta = newTotal - Number(booking.totalAmount);

      await tx.booking.update({
        where: { id: bookingId },
        data: {
          subtotalAmount: newTotal,
          totalAmount: newTotal,
        }
      });

      if (amountDelta > 0) {
        await tx.payment.create({
          data: {
            bookingId,
            amount: amountDelta,
            method: PaymentMethod.CASH,
            status: PaymentStatus.PAID,
            gatewayTxnId: `CASH-ADJ-${Date.now()}`,
            paidAt: new Date()
          }
        });
      }

      return tx.booking.findUnique({
        where: { id: bookingId },
        include: { 
          tickets: { include: { seat: true } }, 
          bookingCombos: { include: { combo: true } },
          schedule: { include: { movie: true, room: { include: { cinema: true } } } }
        }
      });
    });

    await seatStateService.broadcastScheduleSeatState(booking.scheduleId);
    return normalizeStaffAdjustmentResponse(result);
  },

  async updateBookingCombos(bookingId, payload) {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        tickets: true,
        bookingCombos: true,
      },
    });

    if (!booking) {
      throw new AppError(404, 'Booking not found');
    }

    const oldComboTotal = booking.bookingCombos.reduce((sum, item) => sum + Number(item.totalPrice), 0);

    const result = await prisma.$transaction(async (tx) => {
      const comboSummary = await computeComboTotals(tx, payload.combos || []);
      await tx.bookingCombo.deleteMany({ where: { bookingId } });

      if (comboSummary.items.length) {
        await tx.bookingCombo.createMany({
          data: comboSummary.items.map((item) => ({
            bookingId,
            comboId: item.comboId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            totalPrice: item.totalPrice,
          })),
        });
      }

      const seatSubtotal = booking.tickets.reduce((sum, ticket) => sum + Number(ticket.unitPrice), 0);
      const totalAmount = seatSubtotal + comboSummary.subtotal;
      const comboDelta = comboSummary.subtotal - oldComboTotal;

      await tx.booking.update({
        where: { id: bookingId },
        data: {
          subtotalAmount: totalAmount,
          totalAmount,
        },
      });

      if (comboDelta > 0) {
        await tx.payment.create({
          data: {
            bookingId,
            method: PaymentMethod.CASH,
            status: PaymentStatus.PAID,
            gatewayTxnId: buildPaymentTxnId(PaymentMethod.CASH),
            amount: comboDelta,
            paidAt: new Date(),
          },
        });
      }

      return tx.booking.findUnique({
        where: { id: bookingId },
        include: {
          tickets: { include: { seat: true } },
          bookingCombos: { include: { combo: true } },
          payments: true,
          schedule: {
            include: {
              movie: true,
              room: { include: { cinema: true } },
            },
          },
        },
      });
    });

    return {
      ...result,
      comboAdjustment: {
        previousComboTotal: oldComboTotal,
        newComboTotal: result.bookingCombos.reduce((sum, item) => sum + Number(item.totalPrice), 0),
      },
    };
  },

  async updateBookingSeats(bookingId, seatIds) {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        tickets: { include: { seat: true } },
        bookingCombos: { include: { combo: true } },
        schedule: { 
          include: { 
            movie: true,
            room: { include: { seats: true } } 
          } 
        },
      },
    });

    if (!booking) throw new AppError(404, 'Không tìm thấy đơn hàng');
    
    const isAnyCheckedIn = booking.tickets.some(t => t.status === TicketStatus.CHECKED_IN);
    if (isAnyCheckedIn) throw new AppError(409, 'Vé đã được soát, không thể đổi ghế.');

    if (new Date() > booking.schedule.startAt) throw new AppError(409, 'Suất chiếu đã bắt đầu, không thể đổi ghế.');

    const seatMap = new Map(booking.schedule.room.seats.map(s => [s.id, s]));
    seatIds.forEach(id => {
      if (!seatMap.has(id)) throw new AppError(400, `Ghế ID ${id} không thuộc phòng chiếu này.`);
    });

    const oldSeatIds = booking.tickets.map(t => t.seatId);
    const newSeatIds = seatIds.filter(id => !oldSeatIds.includes(id));
    
    const soldTickets = await prisma.ticket.findMany({
      where: {
        scheduleId: booking.scheduleId,
        seatId: { in: newSeatIds },
        status: { not: TicketStatus.CANCELLED },
      }
    });
    if (soldTickets.length > 0) throw new AppError(409, 'Một số ghế mới đã có người mua.');

    const activeHolds = await prisma.seatHold.findMany({
      where: {
        scheduleId: booking.scheduleId,
        seatId: { in: newSeatIds },
        status: HoldStatus.ACTIVE,
        expiresAt: { gt: new Date() },
      }
    });
    if (activeHolds.length > 0) throw new AppError(409, 'Một số ghế mới đang được người khác giữ.');

    const result = await prisma.$transaction(async (tx) => {
      await tx.ticket.deleteMany({ where: { bookingId } });
      
      let ticketTotal = 0;
      for (const seatId of seatIds) {
        const seat = seatMap.get(seatId);
        const unitPrice = seat.type === 'VIP' ? Number(booking.schedule.basePrice) + 20000 : (seat.type === 'COUPLE' ? Number(booking.schedule.basePrice) * 2 : Number(booking.schedule.basePrice));
        ticketTotal += unitPrice;
        
        await tx.ticket.create({
          data: {
            code: `TKT-${seat.seatNumber}-${Date.now()}`,
            bookingId,
            scheduleId: booking.scheduleId,
            seatId,
            unitPrice,
            status: TicketStatus.BOOKED,
            qrCode: `${booking.code}-${seat.seatNumber}-${Date.now()}`,
          }
        });
      }

      const comboTotal = booking.bookingCombos.reduce((sum, bc) => sum + Number(bc.totalPrice), 0);
      const newTotal = ticketTotal + comboTotal;
      const amountDelta = newTotal - Number(booking.totalAmount);

      await tx.booking.update({
        where: { id: bookingId },
        data: {
          subtotalAmount: newTotal,
          totalAmount: newTotal,
        }
      });

      if (amountDelta > 0) {
        await tx.payment.create({
          data: {
            bookingId,
            amount: amountDelta,
            method: PaymentMethod.CASH,
            status: PaymentStatus.PAID,
            gatewayTxnId: `CASH-${Date.now()}`,
            paidAt: new Date()
          }
        });
      }

      return tx.booking.findUnique({
        where: { id: bookingId },
        include: { 
          tickets: { include: { seat: true } }, 
          bookingCombos: { include: { combo: true } },
          schedule: { include: { movie: true, room: { include: { cinema: true } } } }
        }
      });
    });

    await seatStateService.broadcastScheduleSeatState(booking.scheduleId);
    
    return {
      ...result,
      seats: result.tickets.map(t => ({ seatNumber: t.seat.seatNumber, type: t.seat.type })),
      ticketPrice: Number(result.tickets.reduce((sum, t) => sum + Number(t.unitPrice), 0)),
      totalAmount: Number(result.totalAmount),
    };
  },

  async updateProfile(userId, payload) {
    const { fullName, phoneNumber, hometown } = payload;
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { fullName, phoneNumber, hometown },
    });
    return normalizeUserAvatar(updatedUser);
  },

  async uploadAvatar(userId, fileBuffer, fileName, mimeType) {
    if (!userId) throw new AppError(401, 'Unauthorized');
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError(404, 'User not found');

    try {
      const { storageService } = await import('./storage.service.js');
      if (user.avatarUrl && !user.avatarUrl.startsWith('http')) {
        await storageService.deleteFile(user.avatarUrl);
      }
      const relativePath = await storageService.uploadFile(fileBuffer, fileName, mimeType);
      const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: { avatarUrl: relativePath },
      });
      return normalizeUserAvatar(updatedUser);
    } catch (error) {
      console.error('Upload Avatar Error:', error);
      throw new AppError(500, 'Lỗi khi tải ảnh lên hệ thống lưu trữ');
    }
  },
};
