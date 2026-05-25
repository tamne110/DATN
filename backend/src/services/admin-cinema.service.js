import { RoomType } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/app-error.js';
import { parsePagination, parsePositiveIntOrThrow } from '../utils/parsers.js';
import { generateSeatMatrix } from '../utils/seat-layout.js';
import { makeCode } from '../utils/string.js';

const buildCinemaData = (payload, existingCinema = null) => ({
  code: payload.code || existingCinema?.code || makeCode('CIN', payload.name),
  name: payload.name ?? existingCinema?.name,
  addressLine: payload.addressLine ?? existingCinema?.addressLine,
  ward: payload.ward ?? existingCinema?.ward ?? null,
  district: payload.district ?? existingCinema?.district ?? null,
  city: payload.city ?? existingCinema?.city,
  phoneNumber: payload.phoneNumber ?? existingCinema?.phoneNumber ?? null,
  email: payload.email ?? existingCinema?.email ?? null,
  imageUrl: payload.imageUrl ?? existingCinema?.imageUrl ?? null,
  latitude: payload.latitude ?? existingCinema?.latitude ?? null,
  longitude: payload.longitude ?? existingCinema?.longitude ?? null,
  isActive: payload.isActive ?? existingCinema?.isActive ?? true,
});

const buildRoomPayload = async (payload, existingRoom = null) => {
  const totalRows = payload.totalRows ? parsePositiveIntOrThrow(payload.totalRows, 'totalRows') : existingRoom?.totalRows;
  const totalColumns = payload.totalColumns ? parsePositiveIntOrThrow(payload.totalColumns, 'totalColumns') : existingRoom?.totalColumns;
  const roomType = String(payload.roomType || existingRoom?.roomType || 'STANDARD').toUpperCase();
  const cinemaId = payload.cinemaId || existingRoom?.cinemaId;

  if (!Object.values(RoomType).includes(roomType)) {
    throw new AppError(400, `roomType '${roomType}' is invalid`);
  }

  const cinema = await prisma.cinema.findUnique({ where: { id: cinemaId } });
  if (!cinema) {
    throw new AppError(404, 'Cinema not found');
  }

  // Ensure seatLayoutRules is an object
  const seatLayoutRules = payload.seatLayoutRules || existingRoom?.seatLayoutRules || {};
  const sanitizedRules = typeof seatLayoutRules === 'object' ? seatLayoutRules : {};

  return {
    cinemaId,
    code: payload.code || existingRoom?.code || makeCode('ROOM', payload.name || 'room'),
    name: payload.name || existingRoom?.name,
    roomType,
    imageUrl: payload.imageUrl ?? existingRoom?.imageUrl ?? null,
    totalRows,
    totalColumns,
    isActive: payload.isActive ?? existingRoom?.isActive ?? true,
    seatLayoutRules: sanitizedRules,
    seats: generateSeatMatrix({
      totalRows,
      totalColumns,
      seatLayoutRules: sanitizedRules,
    }),
  };
};

export const adminCinemaService = {
  async listCinemas(query) {
    const { page, limit, skip } = parsePagination(query);
    const where = {};

    if (query.keyword) {
      where.OR = [
        { name: { contains: query.keyword, mode: 'insensitive' } },
        { city: { contains: query.keyword, mode: 'insensitive' } },
        { addressLine: { contains: query.keyword, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.cinema.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          rooms: {
            include: {
              seats: true,
            },
          },
        },
      }),
      prisma.cinema.count({ where }),
    ]);

    return { items, pagination: { page, limit, total } };
  },

  async getCinemaById(cinemaId) {
    const cinema = await prisma.cinema.findUnique({
      where: { id: cinemaId },
      include: {
        rooms: {
          include: {
            seats: {
              orderBy: [{ rowLabel: 'asc' }, { columnNumber: 'asc' }],
            },
          },
        },
      },
    });

    if (!cinema) {
      throw new AppError(404, 'Cinema not found');
    }

    return cinema;
  },

  async createCinema(payload) {
    if (!payload.name || !payload.addressLine || !payload.city) {
      throw new AppError(400, 'name, addressLine and city are required');
    }

    return prisma.cinema.create({ data: buildCinemaData(payload) });
  },

  async updateCinema(cinemaId, payload) {
    const existingCinema = await this.getCinemaById(cinemaId);
    return prisma.cinema.update({ where: { id: cinemaId }, data: buildCinemaData(payload, existingCinema) });
  },

  async deleteCinema(cinemaId) {
    await this.getCinemaById(cinemaId);
    await prisma.cinema.delete({ where: { id: cinemaId } });
    return { id: cinemaId };
  },

  async listRooms(query) {
    const where = query.cinemaId ? { cinemaId: query.cinemaId } : {};

    return prisma.room.findMany({
      where,
      orderBy: [{ cinemaId: 'asc' }, { code: 'asc' }],
      include: {
        cinema: true,
        seats: {
          orderBy: [{ rowLabel: 'asc' }, { columnNumber: 'asc' }],
        },
      },
    });
  },

  async getRoomById(roomId) {
    const room = await prisma.room.findUnique({
      where: { id: roomId },
      include: {
        cinema: true,
        seats: {
          orderBy: [{ rowLabel: 'asc' }, { columnNumber: 'asc' }],
        },
      },
    });

    if (!room) {
      throw new AppError(404, 'Room not found');
    }

    return room;
  },

  async createRoom(payload) {
    if (!payload.cinemaId || !payload.name) {
      throw new AppError(400, 'cinemaId and name are required');
    }

    const roomPayload = await buildRoomPayload(payload);

    return prisma.room.create({
      data: {
        cinemaId: roomPayload.cinemaId,
        code: roomPayload.code,
        name: roomPayload.name,
        roomType: roomPayload.roomType,
        imageUrl: roomPayload.imageUrl,
        totalRows: roomPayload.totalRows,
        totalColumns: roomPayload.totalColumns,
        isActive: roomPayload.isActive,
        seatLayoutRules: roomPayload.seatLayoutRules,
        seats: {
          create: roomPayload.seats,
        },
      },
      include: {
        seats: true,
      },
    });
  },

  async updateRoom(roomId, payload) {
    try {
      const existingRoom = await this.getRoomById(roomId);
      const shouldRegenerateSeats = Boolean(payload.regenerateSeatMap);

      if (!shouldRegenerateSeats) {
        const roomPayload = await buildRoomPayload(payload, existingRoom);

        return prisma.room.update({
          where: { id: roomId },
          data: {
            cinemaId: roomPayload.cinemaId,
            code: roomPayload.code,
            name: roomPayload.name,
            roomType: roomPayload.roomType,
            imageUrl: roomPayload.imageUrl,
            totalRows: roomPayload.totalRows,
            totalColumns: roomPayload.totalColumns,
            isActive: roomPayload.isActive,
            seatLayoutRules: roomPayload.seatLayoutRules,
          },
          include: { seats: true },
        });
      }

      const roomPayload = await buildRoomPayload(payload, existingRoom);

      return prisma.$transaction(async (tx) => {
        await tx.seat.deleteMany({ where: { roomId } });

        return tx.room.update({
          where: { id: roomId },
          data: {
            cinemaId: roomPayload.cinemaId,
            code: roomPayload.code,
            name: roomPayload.name,
            roomType: roomPayload.roomType,
            imageUrl: roomPayload.imageUrl,
            totalRows: roomPayload.totalRows,
            totalColumns: roomPayload.totalColumns,
            isActive: roomPayload.isActive,
            seatLayoutRules: roomPayload.seatLayoutRules,
            seats: {
              create: roomPayload.seats,
            },
          },
          include: { seats: true },
        });
      });
    } catch (err) {
      console.error('[ROOM_UPDATE_ERROR]', err);
      throw err;
    }
  },

  async deleteRoom(roomId) {
    await this.getRoomById(roomId);
    await prisma.room.delete({ where: { id: roomId } });
    return { id: roomId };
  },
};
