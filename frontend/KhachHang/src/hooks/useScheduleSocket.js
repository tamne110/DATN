import { useEffect, useState } from 'react';
import { getSocket } from '../api/socket.js';

export const useScheduleSocket = (scheduleId, selectedSeatIds, onSeatMapUpdated) => {
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const socket = getSocket();

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, []);

  useEffect(() => {
    if (!scheduleId) return undefined;
    const socket = getSocket();

    const handleSeatMapUpdated = (payload) => {
      if (payload.scheduleId === scheduleId) {
        onSeatMapUpdated(payload);
      }
    };

    socket.emit('schedule:join', { scheduleId });
    socket.on('seat-map:updated', handleSeatMapUpdated);

    return () => {
      socket.emit('schedule:leave', { scheduleId });
      socket.off('seat-map:updated', handleSeatMapUpdated);
    };
  }, [scheduleId, onSeatMapUpdated]);

  useEffect(() => {
    if (!scheduleId) return;
    const socket = getSocket();
    socket.emit('seat:selected', { scheduleId, seatIds: selectedSeatIds });
  }, [scheduleId, selectedSeatIds]);

  return { connected };
};
