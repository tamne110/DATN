import { UserRole, UserStatus } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/app-error.js';
import { parsePagination } from '../utils/parsers.js';
import { comparePassword, hashPassword } from '../utils/password.js';

export const adminAccountService = {
  async listUsers(query) {
    const { page, limit, skip } = parsePagination(query);
    const where = {};

    if (query.role && Object.values(UserRole).includes(query.role.toUpperCase())) {
      where.role = query.role.toUpperCase();
    }

    if (query.status && Object.values(UserStatus).includes(query.status.toUpperCase())) {
      where.status = query.status.toUpperCase();
    }

    if (query.keyword) {
      where.OR = [
        { fullName: { contains: query.keyword, mode: 'insensitive' } },
        { email: { contains: query.keyword, mode: 'insensitive' } },
        { phoneNumber: { contains: query.keyword, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          authAccounts: true,
        },
      }),
      prisma.user.count({ where }),
    ]);

    return { items, pagination: { page, limit, total } };
  },

  async updateUserRole(userId, role) {
    const normalizedRole = String(role || '').toUpperCase();

    if (!Object.values(UserRole).includes(normalizedRole)) {
      throw new AppError(400, 'role is invalid');
    }

    return prisma.user.update({
      where: { id: userId },
      data: { role: normalizedRole },
    });
  },

  async updateUserStatus(userId, status) {
    const normalizedStatus = String(status || '').toUpperCase();

    if (!Object.values(UserStatus).includes(normalizedStatus)) {
      throw new AppError(400, 'status is invalid');
    }

    return prisma.user.update({
      where: { id: userId },
      data: { status: normalizedStatus },
    });
  },

  async getProfile(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { authAccounts: true }
    });
    if (!user) throw new AppError(404, 'User not found');
    return user;
  },

  async updateProfile(userId, payload) {
    const data = {};
    if (payload.fullName) data.fullName = payload.fullName;
    if (payload.phoneNumber) data.phoneNumber = payload.phoneNumber;
    if (payload.avatarUrl) data.avatarUrl = payload.avatarUrl;
    if (payload.hometown) data.hometown = payload.hometown;

    return prisma.user.update({
      where: { id: userId },
      data
    });
  },

  async changePassword(userId, { oldPassword, newPassword }) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.passwordHash) {
      throw new AppError(404, 'User not found or has no password');
    }

    if (!comparePassword(oldPassword, user.passwordHash)) {
      throw new AppError(400, 'Mật khẩu hiện tại không chính xác');
    }

    return prisma.user.update({
      where: { id: userId },
      data: { passwordHash: hashPassword(newPassword) }
    });
  }
};
