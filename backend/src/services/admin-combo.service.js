import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/app-error.js';
import { parsePagination, parsePositiveIntOrThrow } from '../utils/parsers.js';
import { makeCode } from '../utils/string.js';

const buildComboData = (payload, existingCombo = null) => ({
  code: payload.code || existingCombo?.code || makeCode('COMB', payload.name),
  name: payload.name ?? existingCombo?.name,
  description: payload.description ?? existingCombo?.description ?? null,
  price: payload.price !== undefined ? parseFloat(payload.price) : existingCombo?.price,
  stockQuantity: payload.stockQuantity !== undefined ? parseInt(payload.stockQuantity) : existingCombo?.stockQuantity ?? null,
  imageUrl: payload.imageUrl ?? existingCombo?.imageUrl ?? null,
  status: payload.status ?? existingCombo?.status ?? 'ACTIVE',
  category: payload.category ?? existingCombo?.category ?? 'combo',
  isCustom: payload.isCustom ?? existingCombo?.isCustom ?? false,
});

export const adminComboService = {
  async listCombos(query) {
    const { page, limit, skip } = parsePagination(query);
    const where = {};

    if (query.keyword) {
      where.OR = [
        { name: { contains: query.keyword, mode: 'insensitive' } },
        { code: { contains: query.keyword, mode: 'insensitive' } },
      ];
    }

    if (query.category) {
      where.category = query.category;
    }

    if (query.status) {
      where.status = query.status;
    }

    const [items, total] = await Promise.all([
      prisma.combo.findMany({
        where,
        skip,
        take: limit,
        orderBy: { category: 'asc' },
      }),
      prisma.combo.count({ where }),
    ]);

    return { items, pagination: { page, limit, total } };
  },

  async getComboById(comboId) {
    const combo = await prisma.combo.findUnique({
      where: { id: comboId },
    });

    if (!combo) {
      throw new AppError(404, 'Combo not found');
    }

    return combo;
  },

  async createCombo(payload) {
    if (!payload.name || payload.price === undefined) {
      throw new AppError(400, 'name and price are required');
    }

    return prisma.combo.create({ data: buildComboData(payload) });
  },

  async updateCombo(comboId, payload) {
    const existingCombo = await this.getComboById(comboId);
    return prisma.combo.update({ 
      where: { id: comboId }, 
      data: buildComboData(payload, existingCombo) 
    });
  },

  async deleteCombo(comboId) {
    await this.getComboById(comboId);
    
    // Check if combo is used in any bookings
    const usedCount = await prisma.bookingCombo.count({
      where: { comboId },
    });

    if (usedCount > 0) {
      // Soft delete/deactivate instead of deleting if it has history
      return prisma.combo.update({
        where: { id: comboId },
        data: { status: 'INACTIVE' },
      });
    }

    await prisma.combo.delete({ where: { id: comboId } });
    return { id: comboId };
  },
};
