import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/app-error.js';
import { parsePagination } from '../utils/parsers.js';

export const adminBookingService = {
  async listBookings(query) {
    console.log('[DEBUG] listBookings started with query:', query);
    const { page, limit, skip } = parsePagination(query);
    const where = {};

    if (query.status) {
      // Vì BookingStatus không có USED, ta xử lý logic riêng nếu cần hoặc map tương ứng
      if (query.status === 'USED') {
         // Logic cho vé đã soát: có ít nhất 1 ticket ở trạng thái CHECKED_IN
         where.tickets = { some: { status: 'CHECKED_IN' } };
      } else {
         where.status = query.status;
      }
    }

    if (query.keyword) {
      where.OR = [
        { code: { contains: query.keyword, mode: 'insensitive' } },
        { customer: { name: { contains: query.keyword, mode: 'insensitive' } } },
        { customer: { email: { contains: query.keyword, mode: 'insensitive' } } },
      ];
    }

    if (query.date) {
      const startDate = new Date(query.date);
      if (!isNaN(startDate.getTime())) {
        const endDate = new Date(startDate);
        endDate.setDate(startDate.getDate() + 1);
        where.createdAt = {
          gte: startDate,
          lt: endDate
        };
      }
    }

    console.log('[DEBUG] Final where object:', JSON.stringify(where, null, 2));

    try {
      console.log('[DEBUG] Executing prisma.booking.findMany...');
      const items = await prisma.booking.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: true,
          schedule: {
            include: {
              movie: true,
              room: { include: { cinema: true } },
            },
          },
          tickets: { include: { seat: true } },
          bookingCombos: { include: { combo: true } },
        },
      });
      
      console.log(`[DEBUG] Found ${items.length} items. Executing count...`);
      const total = await prisma.booking.count({ where });

      console.log(`[DEBUG] Count success: ${total}. Sanitizing...`);
      const sanitizedItems = items.map((item) => {
        const sanitized = { ...item };
        // Chuyển Decimal sang Number cho JSON
        if (sanitized.totalAmount) sanitized.totalAmount = Number(sanitized.totalAmount);
        if (sanitized.subtotalAmount) sanitized.subtotalAmount = Number(sanitized.subtotalAmount);
        if (sanitized.discountAmount) sanitized.discountAmount = Number(sanitized.discountAmount);
        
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

      return { items: sanitizedItems, pagination: { page, limit, total } };
    } catch (err) {
      console.error('[CRITICAL DATABASE ERROR] listBookings:', err);
      throw err;
    }
  },

  async getBookingById(bookingId) {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        customer: true,
        schedule: {
          include: {
            movie: true,
            room: { include: { cinema: true } },
          },
        },
        tickets: { include: { seat: true } },
        bookingCombos: { include: { combo: true } },
      },
    });

    if (!booking) {
      throw new AppError(404, 'Booking not found');
    }

    // Sanitize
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
  },

  async markAsUsed(bookingId) {
    const booking = await this.getBookingById(bookingId);

    if (booking.status !== 'CONFIRMED') {
      throw new AppError(400, `Chỉ có thể soát vé cho đơn hàng đã xác nhận. Hiện tại là ${booking.status}`);
    }

    // Soát vé bằng cách đổi trạng thái TẤT CẢ các tickets sang CHECKED_IN
    return prisma.$transaction([
        prisma.ticket.updateMany({
            where: { bookingId },
            data: { status: 'CHECKED_IN', checkedInAt: new Date() }
        })
    ]);
  },

  async cancelBooking(bookingId) {
    const booking = await this.getBookingById(bookingId);
    
    // Kiểm tra nếu đã soát vé thì không cho hủy
    const isUsed = booking.tickets?.some(t => t.status === 'CHECKED_IN');
    if (isUsed) {
       throw new AppError(400, 'Không thể hủy vé đã được soát tại rạp');
    }

    return prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'CANCELLED', cancelledAt: new Date() },
    });
  },
};
