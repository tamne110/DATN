import { BookingChannel, BookingStatus, HoldStatus, PaymentMethod, PaymentStatus, ScheduleStatus, TicketStatus } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/app-error.js';
import { momoService } from './momo.service.js';
import { seatStateService } from './seat-state.service.js';
import { ticketDeliveryService } from './ticket-delivery.service.js';

const ACTIVE_TICKET_STATUSES = [TicketStatus.BOOKED, TicketStatus.CHECKED_IN, TicketStatus.RESERVED];
const makeUniqueSuffix = () => `${Date.now()}${Math.floor(Math.random() * 1000)}`;
const buildBookingCode = () => `BKG-${makeUniqueSuffix()}`;
const buildMomoRequestId = (partnerCode) => `${partnerCode}${Date.now()}`;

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

const validateSeatsBelongToScheduleRoom = (seatIds, seatMap) => {
  seatIds.forEach((seatId) => {
    if (!seatMap.has(seatId)) {
      throw new AppError(400, `Seat ${seatId} does not belong to the schedule room`);
    }
  });
};

const assertNoSoldTickets = async (scheduleId, seatIds, currentUserBookingId = null) => {
  const soldTickets = await prisma.ticket.findMany({
    where: {
      scheduleId,
      seatId: { in: seatIds },
      status: { in: ACTIVE_TICKET_STATUSES },
      ...(currentUserBookingId ? { NOT: { bookingId: currentUserBookingId } } : {}),
    },
  });

  if (soldTickets.length > 0) {
    throw new AppError(409, 'Some seats have already been reserved or sold', {
      seatIds: soldTickets.map((ticket) => ticket.seatId),
    });
  }
};

/**
 * Aggressively clean up previous PENDING attempts for the same seats by THIS user
 * to avoid P2002 unique constraint on Ticket(scheduleId, seatId)
 */
const cleanupPreviousAttemptsByThisUser = async (scheduleId, seatIds, actor) => {
  const existingPending = await prisma.booking.findMany({
    where: {
      scheduleId,
      status: BookingStatus.PENDING,
      customerId: actor.userId, // Only clean up for the same user
      tickets: {
        some: {
          seatId: { in: seatIds },
        },
      },
    },
    include: { tickets: true },
  });

  for (const booking of existingPending) {
    await prisma.$transaction([
      prisma.payment.deleteMany({ where: { bookingId: booking.id } }),
      prisma.ticket.deleteMany({ where: { bookingId: booking.id } }),
      prisma.bookingCombo.deleteMany({ where: { bookingId: booking.id } }),
      prisma.booking.delete({ where: { id: booking.id } }),
    ]);
  }
};

const computeComboTotals = async (tx, combos) => {
  if (!combos?.length) {
    return { subtotal: 0, items: [] };
  }

  const comboIds = combos.map((item) => item.comboId);
  const comboRecords = await tx.combo.findMany({ where: { id: { in: comboIds } } });
  const comboMap = new Map(comboRecords.map((combo) => [combo.id, combo]));

  const items = combos.map((item) => {
    const combo = comboMap.get(item.comboId);
    if (!combo) {
      throw new AppError(404, `Combo ${item.comboId} not found`);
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

const getActiveHoldsOrThrow = async (scheduleId, seatIds, actor) => {
  const holds = await prisma.seatHold.findMany({
    where: {
      scheduleId,
      seatId: { in: seatIds },
      status: HoldStatus.ACTIVE,
      expiresAt: { gt: new Date() },
      ...(actor.userId ? { userId: actor.userId } : { sessionToken: actor.sessionToken }),
    },
  });

  if (holds.length !== seatIds.length) {
    throw new AppError(409, 'All selected seats must be actively held before payment');
  }

  return holds;
};

const cleanupExpiredPendingBookings = async (scheduleId, seatIds) => {
  const expiredBookings = await prisma.booking.findMany({
    where: {
      scheduleId,
      status: BookingStatus.PENDING,
      expiresAt: { lt: new Date() },
      tickets: {
        some: {
          seatId: { in: seatIds },
          status: TicketStatus.RESERVED,
        },
      },
    },
    include: {
      tickets: true,
      payments: true,
    },
  });

  for (const booking of expiredBookings) {
    await prisma.$transaction(async (tx) => {
      await tx.payment.updateMany({
        where: {
          bookingId: booking.id,
          status: PaymentStatus.PENDING,
        },
        data: {
          status: PaymentStatus.EXPIRED,
        },
      });

      await tx.ticket.deleteMany({
        where: {
          bookingId: booking.id,
          status: TicketStatus.RESERVED,
        },
      });

      await tx.booking.update({
        where: { id: booking.id },
        data: {
          status: BookingStatus.EXPIRED,
        },
      });

      await tx.seatHold.updateMany({
        where: {
          scheduleId: booking.scheduleId,
          seatId: { in: booking.tickets.map((ticket) => ticket.seatId) },
          status: HoldStatus.ACTIVE,
        },
        data: {
          status: HoldStatus.EXPIRED,
        },
      });
    });
  }
};
const createPendingBooking = async ({ payload, actor, seatIds, schedule, seatMap, holds, requestId }) => {
  const seatSubtotal = Number(schedule.basePrice) * seatIds.length;

  return prisma.$transaction(async (tx) => {
    const comboSummary = await computeComboTotals(tx, payload.combos || []);
    const totalAmount = seatSubtotal + comboSummary.subtotal;

    const booking = await tx.booking.create({
      data: {
        code: buildBookingCode(),
        scheduleId: payload.scheduleId,
        customerId: actor.userId,
        channel: BookingChannel.ONLINE,
        status: BookingStatus.PENDING,
        subtotalAmount: totalAmount,
        discountAmount: 0,
        totalAmount,
        expiresAt: holds[0].expiresAt,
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
        method: PaymentMethod.MOMO,
        status: PaymentStatus.PENDING,
        gatewayTxnId: requestId,
        amount: totalAmount,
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
          code: `TKT-${seat.seatNumber}-${makeUniqueSuffix()}`,
          bookingId: booking.id,
          scheduleId: payload.scheduleId,
          seatId,
          ownerUserId: actor.userId,
          qrCode: qrPayload.rawValue,
          unitPrice: Number(schedule.basePrice),
          status: TicketStatus.RESERVED,
        },
      });
    }

    return tx.booking.findUnique({
      where: { id: booking.id },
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
};

const updateBookingAfterPayment = async ({ orderId, requestId, resultCode }) => {
  const booking = await prisma.booking.findUnique({
    where: { code: orderId },
    include: {
      customer: true,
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

  if (!booking) {
    throw new AppError(404, 'Booking not found for MoMo order');
  }

  const payment = booking.payments.find((item) => item.method === PaymentMethod.MOMO);
  if (!payment) {
    throw new AppError(404, 'MoMo payment record not found');
  }

  if (resultCode === 0) {
    if (payment.status === PaymentStatus.PAID && booking.status === BookingStatus.CONFIRMED) {
      return booking;
    }

    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.PAID,
          paidAt: new Date(),
          gatewayTxnId: payment.gatewayTxnId || requestId,
        },
      });

      await tx.booking.update({
        where: { id: booking.id },
        data: {
          status: BookingStatus.CONFIRMED,
          confirmedAt: new Date(),
        },
      });

      await tx.ticket.updateMany({
        where: {
          bookingId: booking.id,
          status: TicketStatus.RESERVED,
        },
        data: {
          status: TicketStatus.BOOKED,
        },
      });

      await tx.seatHold.updateMany({
        where: {
          scheduleId: booking.scheduleId,
          seatId: { in: booking.tickets.map((ticket) => ticket.seatId) },
          status: HoldStatus.ACTIVE,
        },
        data: {
          status: HoldStatus.CONVERTED,
        },
      });

      // Trừ tồn kho bắp nước (Combo)
      for (const bc of booking.bookingCombos) {
        if (bc.combo.stockQuantity !== null) {
          await tx.combo.update({
            where: { id: bc.comboId },
            data: {
              stockQuantity: {
                decrement: bc.quantity,
              },
            },
          });
        }
      }
    });

    await seatStateService.broadcastScheduleSeatState(booking.scheduleId);
    
    // Gửi mail xác nhận sau khi thanh toán thành công
    try {
      await ticketDeliveryService.sendBookingConfirmation({
        to: booking.customer?.email || booking.customer?.phoneNumber,
        booking: booking,
        tickets: booking.tickets,
      });
    } catch (mailError) {
      console.error('[MAIL ERROR] Failed to send confirmation email:', mailError);
    }

    return booking;
  }

  if (payment.status !== PaymentStatus.FAILED) {
    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.FAILED,
          failedAt: new Date(),
        },
      });

      await tx.booking.update({
        where: { id: booking.id },
        data: {
          status: BookingStatus.CANCELLED,
          cancelledAt: new Date(),
        },
      });

      await tx.ticket.deleteMany({
        where: {
          bookingId: booking.id,
          status: TicketStatus.RESERVED,
        },
      });

      await tx.seatHold.updateMany({
        where: {
          scheduleId: booking.scheduleId,
          seatId: { in: booking.tickets.map((ticket) => ticket.seatId) },
          status: HoldStatus.ACTIVE,
        },
        data: {
          status: HoldStatus.RELEASED,
        },
      });
    });

    await seatStateService.broadcastScheduleSeatState(booking.scheduleId);
  }

  return booking;
};

export const momoCheckoutService = {
  async createPayment(payload, auth) {
    const actor = resolveActor(payload, auth);
    ensureActor(actor);

    const seatIds = Array.from(new Set(payload.seatIds || []));
    if (!payload.scheduleId || !seatIds.length) {
      throw new AppError(400, 'scheduleId and seatIds are required');
    }

    const schedule = await loadScheduleOrThrow(payload.scheduleId);
    const seatMap = getSeatMap(schedule);
    validateSeatsBelongToScheduleRoom(seatIds, seatMap);
    await cleanupExpiredPendingBookings(payload.scheduleId, seatIds);
    await cleanupPreviousAttemptsByThisUser(payload.scheduleId, seatIds, actor);
    await assertNoSoldTickets(payload.scheduleId, seatIds);
    const holds = await getActiveHoldsOrThrow(payload.scheduleId, seatIds, actor);

    const requestId = buildMomoRequestId('MOMO');
    const booking = await createPendingBooking({ payload, actor, seatIds, schedule, seatMap, holds, requestId });
    const amount = Number(booking.totalAmount);
    const orderInfo = payload.orderInfo || `Thanh toan ve xem phim ${booking.code}`;
    const extraData = Buffer.from(JSON.stringify({ bookingId: booking.id, bookingCode: booking.code })).toString('base64');

    let momoResult;

    try {
      momoResult = await momoService.createPayment({
        orderId: booking.code,
        requestId,
        orderInfo,
        amount,
        extraData,
      });
    } catch (error) {
      await updateBookingAfterPayment({ orderId: booking.code, requestId, resultCode: -1 });
      throw error;
    }

    if (Number(momoResult.response?.resultCode) !== 0) {
      await updateBookingAfterPayment({ orderId: booking.code, requestId, resultCode: Number(momoResult.response?.resultCode || -1) });
      throw new AppError(400, momoResult.response?.message || 'MoMo create payment failed', momoResult.response);
    }

    return {
      bookingCode: booking.code,
      requestId,
      orderId: booking.code,
      amount,
      payUrl: momoResult.response?.payUrl || null,
      deeplink: momoResult.response?.deeplink || null,
      qrCodeUrl: momoResult.response?.qrCodeUrl || null,
      resultCode: momoResult.response?.resultCode,
      message: momoResult.response?.message,
      momoResponse: momoResult.response,
    };
  },

  async handleIpn(payload) {
    const { valid, rawSignature } = momoService.verifyNotificationSignature(payload);
    if (!valid) {
      throw new AppError(400, 'Invalid MoMo signature', { rawSignature });
    }

    const resultCode = Number(payload.resultCode || -1);
    await updateBookingAfterPayment({
      orderId: payload.orderId,
      requestId: payload.requestId,
      resultCode,
    });

    return {
      partnerCode: payload.partnerCode,
      orderId: payload.orderId,
      requestId: payload.requestId,
      resultCode,
      message: payload.message,
    };
  },

  async handleReturn(query) {
    const resultCode = Number(query.resultCode || -1);

    if (query.orderId && query.requestId) {
      await updateBookingAfterPayment({
        orderId: query.orderId,
        requestId: query.requestId,
        resultCode,
      });
    }

    return {
      orderId: query.orderId || null,
      requestId: query.requestId || null,
      resultCode,
      message: query.message || null,
      payType: query.payType || null,
      transId: query.transId || null,
    };
  },
};





