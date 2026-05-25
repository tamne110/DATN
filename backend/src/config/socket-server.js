import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { setSocketServer } from '../config/socket.js';
import { seatStateService } from '../services/seat-state.service.js';
import { emitToScheduleRoom, socketSeatService } from '../services/socket-seat.service.js';

export const setupSocketServer = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: env.corsAllowedOrigins,
      credentials: true,
    },
  });

  setSocketServer(io);

  io.on('connection', (socket) => {
    socket.on('schedule:join', async ({ scheduleId }) => {
      if (!scheduleId) {
        return;
      }

      socket.join(`schedule:${scheduleId}`);
      await seatStateService.broadcastScheduleSeatState(scheduleId);
    });

    socket.on('schedule:leave', async ({ scheduleId }) => {
      if (!scheduleId) {
        return;
      }

      socket.leave(`schedule:${scheduleId}`);
      socketSeatService.syncPreviewSelection({ scheduleId, socketId: socket.id, seatIds: [] });
      await seatStateService.broadcastScheduleSeatState(scheduleId);
    });

    socket.on('seat:selected', async ({ scheduleId, seatIds = [] }) => {
      if (!scheduleId) {
        return;
      }

      socketSeatService.syncPreviewSelection({ scheduleId, socketId: socket.id, seatIds });
      const previewSeatMap = socketSeatService.getPreviewSeatMap(scheduleId);
      emitToScheduleRoom(scheduleId, 'seat:preview', {
        scheduleId,
        updatedAt: new Date().toISOString(),
        selectingSeatIds: Array.from(previewSeatMap.keys()),
      });
      await seatStateService.broadcastScheduleSeatState(scheduleId);
    });

    socket.on('seat:clear', async ({ scheduleId }) => {
      if (!scheduleId) {
        return;
      }

      socketSeatService.syncPreviewSelection({ scheduleId, socketId: socket.id, seatIds: [] });
      await seatStateService.broadcastScheduleSeatState(scheduleId);
    });

    socket.on('disconnect', async () => {
      const affectedScheduleIds = socketSeatService.clearSocketSelections(socket.id);
      for (const scheduleId of affectedScheduleIds) {
        await seatStateService.broadcastScheduleSeatState(scheduleId);
      }
    });
  });

  return io;
};
