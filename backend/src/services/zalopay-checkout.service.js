import { BookingChannel, BookingStatus, HoldStatus, PaymentMethod, PaymentStatus, ScheduleStatus, TicketStatus } from '@prisma/client';

import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/app-error.js';
import { zalopayService } from './zalopay.service.js';
import { seatStateService } from './seat-state.service.js';
import { ticketDeliveryService } from './ticket-delivery.service.js';
import { env } from '../config/env.js';

const ACTIVE_TICKET_STATUSES = [TicketStatus.BOOKED, TicketStatus.CHECKED_IN, TicketStatus.RESERVED];
const makeUniqueSuffix = () => `${Date.now()}${Math.floor(Math.random() * 1000)}`;
const buildBookingCode = () => `BKG-${makeUniqueSuffix()}`;

const resolveActor = (reqBody, auth) => ({
  userId: auth?.userId || reqBody.userId || null,
  sessionToken: reqBody.sessionToken || null,
});

const loadScheduleOrThrow = async (scheduleId) => {
  const schedule = await prisma.schedule.findUnique({
    where: { id: scheduleId },
    include: {
      movie: true,
      room: { include: { cinema: true, seats: true } },
    },
  });
  if (!schedule || schedule.status !== ScheduleStatus.SCHEDULED) {
    throw new AppError(404, 'Schedule not found or unavailable');
  }
  return schedule;
};

const cleanupPreviousAttemptsByThisUser = async (scheduleId, seatIds, actor) => {
    const existingPending = await prisma.booking.findMany({
      where: {
        scheduleId,
        status: BookingStatus.PENDING,
        customerId: actor.userId,
        tickets: { some: { seatId: { in: seatIds } } },
      },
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

const createPendingBooking = async ({ payload, actor, seatIds, schedule, holds, transId }) => {
  const seatSubtotal = Number(schedule.basePrice) * seatIds.length;

  return prisma.$transaction(async (tx) => {
    const comboIds = (payload.combos || []).map(c => c.comboId);
    const comboRecords = await tx.combo.findMany({ where: { id: { in: comboIds } } });
    const comboMap = new Map(comboRecords.map(c => [c.id, c]));
    
    let comboSubtotal = 0;
    const comboItems = (payload.combos || []).map(item => {
        const c = comboMap.get(item.comboId);
        const qty = Number(item.quantity) || 1;
        const price = Number(c.price);
        const total = price * qty;
        comboSubtotal += total;
        return { comboId: item.comboId, quantity: qty, unitPrice: price, totalPrice: total };
    });

    const totalAmount = seatSubtotal + comboSubtotal;

    const booking = await tx.booking.create({
      data: {
        code: buildBookingCode(),
        scheduleId: payload.scheduleId,
        customerId: actor.userId,
        channel: BookingChannel.ONLINE,
        status: BookingStatus.PENDING,
        subtotalAmount: totalAmount,
        totalAmount,
        expiresAt: holds[0].expiresAt,
      },
    });

    if (comboItems.length) {
      await tx.bookingCombo.createMany({
        data: comboItems.map(item => ({ bookingId: booking.id, ...item })),
      });
    }

    await tx.payment.create({
      data: {
        bookingId: booking.id,
        method: PaymentMethod.ZALOPAY,
        status: PaymentStatus.PENDING,
        gatewayTxnId: transId,
        amount: totalAmount,
      },
    });

    for (const seatId of seatIds) {
      const seat = schedule.room.seats.find(s => s.id === seatId);
      await tx.ticket.create({
        data: {
          code: `TKT-${seat.seatNumber}-${makeUniqueSuffix()}`,
          bookingId: booking.id,
          scheduleId: payload.scheduleId,
          seatId,
          ownerUserId: actor.userId,
          qrCode: `BKG-${booking.code}-S-${seat.seatNumber}`,
          unitPrice: Number(schedule.basePrice),
          status: TicketStatus.RESERVED,
        },
      });
    }

    return tx.booking.findUnique({
      where: { id: booking.id },
      include: {
        customer: true,
        tickets: { include: { seat: true } },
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
};

export const zalopayCheckoutService = {
  async createOrder(payload, auth) {
    const actor = resolveActor(payload, auth);
    const seatIds = Array.from(new Set(payload.seatIds || []));
    const schedule = await loadScheduleOrThrow(payload.scheduleId);
    
    await cleanupPreviousAttemptsByThisUser(payload.scheduleId, seatIds, actor);
    
    const holds = await prisma.seatHold.findMany({
        where: { scheduleId: payload.scheduleId, seatId: { in: seatIds }, status: HoldStatus.ACTIVE, expiresAt: { gt: new Date() } }
    });
    if (holds.length !== seatIds.length) throw new AppError(409, 'Seats not held');

    const now = new Date();
    const dateStr = now.toISOString().slice(2, 10).replace(/-/g, '');
    const transId = `${dateStr}_${Date.now()}`;
    const booking = await createPendingBooking({ payload, actor, seatIds, schedule, holds, transId });

    const zpOrder = zalopayService.createPayment({
      app_trans_id: transId,
      app_user: actor.userId || 'Guest',
      amount: Number(booking.totalAmount),
      description: `Flame Cinema - Dat ve ${booking.code}`,
      embed_data: JSON.stringify({ bookingId: booking.id, redirecturl: env.zalopay.redirectUrl }),
      item: JSON.stringify(booking.bookingCombos.map(bc => ({ id: bc.comboId, name: bc.combo.name, quantity: bc.quantity, price: Number(bc.unitPrice) })))
    });

    const result = await zalopayService.requestCreateOrder(zpOrder);
    
    return {
      orderId: booking.code,
      orderUrl: result.order_url,
      zpTransToken: result.zp_trans_token,
      orderToken: result.order_token,
    };
  },

  async handleCallback(payload) {
    const data = JSON.parse(payload.data);
    const booking = await prisma.booking.findFirst({
        where: { payments: { some: { gatewayTxnId: data.app_trans_id, method: PaymentMethod.ZALOPAY } } },
        include: { tickets: true, customer: true, bookingCombos: { include: { combo: true } }, schedule: { include: { movie: true, room: { include: { cinema: true } } } } }
    });

    if (booking) {
        await prisma.$transaction(async (tx) => {
            await tx.payment.updateMany({ where: { bookingId: booking.id }, data: { status: PaymentStatus.PAID, paidAt: new Date() } });
            await tx.booking.update({ where: { id: booking.id }, data: { status: BookingStatus.CONFIRMED, confirmedAt: new Date() } });
            await tx.ticket.updateMany({ where: { bookingId: booking.id, status: TicketStatus.RESERVED }, data: { status: TicketStatus.BOOKED } });
            await tx.seatHold.updateMany({ where: { scheduleId: booking.scheduleId, seatId: { in: booking.tickets.map(t => t.seatId) } }, data: { status: HoldStatus.CONVERTED } });

            // Trừ tồn kho bắp nước (Combo)
            for (const bc of booking.bookingCombos) {
              if (bc.combo.stockQuantity !== null) {
                await tx.combo.update({
                  where: { id: bc.comboId },
                  data: { stockQuantity: { decrement: bc.quantity } }
                });
              }
            }
        });

        await seatStateService.broadcastScheduleSeatState(booking.scheduleId);
        try { await ticketDeliveryService.sendBookingConfirmation({ to: booking.customer?.email, booking, tickets: booking.tickets }); } catch(e){}
    }

    return { return_code: 1, return_message: 'Success' };
  }
};
