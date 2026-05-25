import { staffService } from '../services/customer-staff.service.js';
import { adminAccountService } from '../services/admin-account.service.js';
import { sendSuccess } from '../utils/response.js';

export const staffController = {
  async createCounterSale(req, res) {
    const data = await staffService.createCounterSale(req.body, req.auth);
    return sendSuccess(res, data, 'Counter ticket sale created successfully', 201);
  },

  async getMySalesHistory(req, res) {
    const data = await staffService.getStaffSalesHistory(req.auth.userId);
    return sendSuccess(res, data, 'Sales history retrieved successfully');
  },

  async checkIn(req, res) {
    const data = await staffService.checkInByQr(req.body.qrCode, req.auth);
    return sendSuccess(res, data, 'Ticket checked in successfully');
  },

  async getBookingForAdjustment(req, res) {
    const data = await staffService.getBookingForAdjustment(req.params.code);
    return sendSuccess(res, data, 'Booking for adjustment retrieved successfully');
  },

  async updateBookingCombos(req, res) {
    const data = await staffService.updateBookingCombos(req.params.bookingId, req.body);
    return sendSuccess(res, data, 'Booking combos updated successfully');
  },

  async updateBookingSeats(req, res) {
    const data = await staffService.updateBookingSeats(req.params.bookingId, req.body.seatIds);
    return sendSuccess(res, data, 'Booking seats updated successfully');
  },

  async getProfile(req, res) {
    const data = await adminAccountService.getProfile(req.auth.userId);
    return sendSuccess(res, data, 'Profile retrieved successfully');
  },

  async updateProfile(req, res) {
    const data = await adminAccountService.updateProfile(req.auth.userId, req.body);
    return sendSuccess(res, data, 'Profile updated successfully');
  },

  async changePassword(req, res) {
    const data = await adminAccountService.changePassword(req.auth.userId, req.body);
    return sendSuccess(res, data, 'Password changed successfully');
  },

  async uploadAvatar(req, res) {
    const data = await staffService.uploadAvatar(
      req.auth.userId,
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype
    );
    return sendSuccess(res, data, 'Avatar uploaded successfully');
  },
  async adjustBooking(req, res) {
    const data = await staffService.adjustBooking(req.params.bookingId, req.body, req.auth);
    return sendSuccess(res, data, 'Booking adjusted successfully');
  },
};
