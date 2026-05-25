import { customerService } from '../services/customer-staff.service.js';
import { momoCheckoutService } from '../services/momo-checkout.service.js';
import { zalopayCheckoutService } from '../services/zalopay-checkout.service.js';
import { sendSuccess } from '../utils/response.js';

export const customerController = {
  async listMovies(_req, res) {
    const data = await customerService.listMovies();
    return sendSuccess(res, data, 'Fetched movies successfully');
  },

  async getMovieById(req, res) {
    const data = await customerService.getMovieById(req.params.movieId);
    return sendSuccess(res, data, 'Fetched movie successfully');
  },

  async listCombos(_req, res) {
    const data = await customerService.listCombos();
    return sendSuccess(res, data, 'Fetched combos successfully');
  },

  async listCinemas(req, res) {
    const data = await customerService.listCinemas(req.query);
    return sendSuccess(res, data, 'Fetched cinemas successfully');
  },

  async listCinemaMovies(req, res) {
    const data = await customerService.getCinemaMovies(req.params.cinemaId);
    return sendSuccess(res, data, 'Fetched movies for the cinema successfully');
  },

  async getCinemaById(req, res) {
    const data = await customerService.getCinemaById(req.params.cinemaId);
    return sendSuccess(res, data, 'Fetched cinema successfully');
  },

  async listRoomsByCinema(req, res) {
    const data = await customerService.listRoomsByCinema(req.params.cinemaId);
    return sendSuccess(res, data, 'Fetched rooms successfully');
  },

  async listSchedules(req, res) {
    const data = await customerService.listSchedules(req.query);
    return sendSuccess(res, data, 'Fetched schedules successfully');
  },

  async getSeatMap(req, res) {
    const data = await customerService.getSeatMap(req.params.scheduleId);
    return sendSuccess(res, data, 'Fetched realtime seat map successfully');
  },

  async holdSeats(req, res) {
    const data = await customerService.holdSeats(req.params.scheduleId, req.body, req.auth);
    return sendSuccess(res, data, 'Held seats successfully');
  },

  async mockPayment(req, res) {
    const data = await customerService.mockPayment(req.body, req.auth);
    return sendSuccess(res, data, 'Mock payment completed and tickets issued successfully');
  },

  async createMomoPayment(req, res) {
    const data = await momoCheckoutService.createPayment(req.body, req.auth);
    return sendSuccess(res, data, 'MoMo payment created successfully');
  },

  async handleMomoIpn(req, res) {
    const data = await momoCheckoutService.handleIpn(req.body);
    return res.status(200).json(data);
  },

  async handleMomoReturn(req, res) {
    const data = await momoCheckoutService.handleReturn(req.query);
    return sendSuccess(res, data, 'MoMo return processed successfully');
  },

  async createZaloPayment(req, res) {
    const data = await zalopayCheckoutService.createOrder(req.body, req.auth);
    return sendSuccess(res, data, 'ZaloPay order created successfully');
  },

  async handleZaloCallback(req, res) {
    const data = await zalopayCheckoutService.handleCallback(req.body);
    return res.status(200).json(data);
  },

  async updateProfile(req, res) {
    const data = await customerService.updateProfile(req.auth.userId, req.body);
    return sendSuccess(res, data, 'Cập nhật thông tin thành công');
  },

  async uploadAvatar(req, res) {
    if (!req.file) {
      throw new Error('Vui lòng chọn ảnh để tải lên');
    }
    const data = await customerService.uploadAvatar(
      req.auth.userId,
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype
    );
    return sendSuccess(res, data, 'Cập nhật ảnh đại diện thành công');
  },

  async getMyBookings(req, res) {
    const data = await customerService.getMyBookings(req.auth.userId);
    return sendSuccess(res, data, 'Fetched booking history successfully');
  },
};


