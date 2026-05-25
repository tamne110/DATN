import { getSocketServer } from '../config/socket.js';

const previewSelections = new Map();

const getScheduleStore = (scheduleId) => {
  if (!previewSelections.has(scheduleId)) {
    previewSelections.set(scheduleId, new Map());
  }

  return previewSelections.get(scheduleId);
};

export const socketSeatService = {
  syncPreviewSelection({ scheduleId, socketId, seatIds = [] }) {
    const scheduleStore = getScheduleStore(scheduleId);

    if (!seatIds.length) {
      scheduleStore.delete(socketId);
      if (scheduleStore.size === 0) {
        previewSelections.delete(scheduleId);
      }
      return;
    }

    scheduleStore.set(socketId, {
      seatIds,
      expiresAt: Date.now() + 4000,
    });
  },

  clearSocketSelections(socketId) {
    const affectedScheduleIds = [];

    previewSelections.forEach((scheduleStore, scheduleId) => {
      if (scheduleStore.delete(socketId)) {
        affectedScheduleIds.push(scheduleId);
      }

      if (scheduleStore.size === 0) {
        previewSelections.delete(scheduleId);
      }
    });

    return affectedScheduleIds;
  },

  getPreviewSeatMap(scheduleId) {
    const scheduleStore = getScheduleStore(scheduleId);
    const now = Date.now();
    const activeSeatMap = new Map();

    scheduleStore.forEach((selection, socketId) => {
      if (selection.expiresAt <= now) {
        scheduleStore.delete(socketId);
        return;
      }

      selection.seatIds.forEach((seatId) => {
        activeSeatMap.set(seatId, {
          status: 'selecting',
          source: 'socket',
          socketId,
          expiresAt: selection.expiresAt,
        });
      });
    });

    if (scheduleStore.size === 0) {
      previewSelections.delete(scheduleId);
    }

    return activeSeatMap;
  },
};

export const emitToScheduleRoom = (scheduleId, event, payload) => {
  const io = getSocketServer();
  if (!io) {
    return;
  }

  io.to(`schedule:${scheduleId}`).emit(event, payload);
};
