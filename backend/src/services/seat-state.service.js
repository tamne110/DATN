import { HoldStatus, SeatStatus, TicketStatus } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { emitToScheduleRoom, socketSeatService } from './socket-seat.service.js';

const SOLD_TICKET_STATUSES = [TicketStatus.BOOKED, TicketStatus.CHECKED_IN];

export const seatStateService = {
  async releaseExpiredHolds(scheduleId) {
    await prisma.seatHold.updateMany({
      where: {
        scheduleId,
        status: HoldStatus.ACTIVE,
        expiresAt: { lte: new Date() },
      },
      data: {
        status: HoldStatus.EXPIRED,
      },
    });
  },

  async getScheduleSeatState(scheduleId) {
    await this.releaseExpiredHolds(scheduleId);

    const schedule = await prisma.schedule.findUnique({
      where: { id: scheduleId },
      include: {
        room: {
          include: {
            seats: {
              orderBy: [{ rowLabel: 'asc' }, { columnNumber: 'asc' }],
            },
          },
        },
        tickets: {
          where: {
            status: { in: SOLD_TICKET_STATUSES },
          },
        },
        seatHolds: {
          where: {
            status: HoldStatus.ACTIVE,
            expiresAt: { gt: new Date() },
          },
        },
      },
    });

    if (!schedule) {
      return null;
    }

    const soldSeatIds = new Set(schedule.tickets.map((ticket) => ticket.seatId));
    const heldSeatMap = new Map(
      schedule.seatHolds.map((hold) => [hold.seatId, { status: 'held', expiresAt: hold.expiresAt, userId: hold.userId, sessionToken: hold.sessionToken }]),
    );
    const previewSeatMap = socketSeatService.getPreviewSeatMap(scheduleId);

    return {
      scheduleId: schedule.id,
      roomId: schedule.roomId,
      updatedAt: new Date().toISOString(),
      seats: schedule.room.seats.map((seat) => {
        let realtimeStatus = 'available';
        let meta = null;

        if (seat.status !== SeatStatus.ACTIVE) {
          realtimeStatus = 'unavailable';
        } else if (soldSeatIds.has(seat.id)) {
          realtimeStatus = 'sold';
        } else if (heldSeatMap.has(seat.id)) {
          realtimeStatus = 'held';
          meta = heldSeatMap.get(seat.id);
        } else if (previewSeatMap.has(seat.id)) {
          realtimeStatus = 'selecting';
          meta = previewSeatMap.get(seat.id);
        }

        return {
          id: seat.id,
          rowLabel: seat.rowLabel,
          columnNumber: seat.columnNumber,
          seatNumber: seat.seatNumber,
          seatType: seat.seatType,
          status: realtimeStatus,
          meta,
        };
      }),
    };
  },

  async broadcastScheduleSeatState(scheduleId) {
    const payload = await this.getScheduleSeatState(scheduleId);
    if (!payload) {
      return;
    }

    emitToScheduleRoom(scheduleId, 'seat-map:updated', payload);
  },
};
