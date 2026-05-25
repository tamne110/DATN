import { adminBookingService } from '../services/admin-booking.service.js';
import { sendSuccess } from '../utils/response.js';

export const adminBookingController = {
  async listBookings(req, res) {
    try {
      const data = await adminBookingService.listBookings(req.query);
      return sendSuccess(res, data, 'Fetched bookings successfully');
    } catch (error) {
      console.error('[adminBookingController.listBookings] Error:', error);
      throw error;
    }
  },

  async getBookingById(req, res) {
    try {
      const data = await adminBookingService.getBookingById(req.params.bookingId);
      return sendSuccess(res, data, 'Fetched booking details successfully');
    } catch (error) {
      console.error('[adminBookingController.getBookingById] Error:', error);
      throw error;
    }
  },

  async markAsUsed(req, res) {
    try {
      const data = await adminBookingService.markAsUsed(req.params.bookingId);
      return sendSuccess(res, data, 'Ticket marked as used successfully');
    } catch (error) {
      console.error('[adminBookingController.markAsUsed] Error:', error);
      throw error;
    }
  },

  async cancelBooking(req, res) {
    try {
      const data = await adminBookingService.cancelBooking(req.params.bookingId);
      return sendSuccess(res, data, 'Booking cancelled successfully');
    } catch (error) {
      console.error('[adminBookingController.cancelBooking] Error:', error);
      throw error;
    }
  },
};
