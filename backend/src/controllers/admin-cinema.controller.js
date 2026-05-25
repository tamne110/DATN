import { adminCinemaService } from '../services/admin-cinema.service.js';
import { sendSuccess } from '../utils/response.js';

export const adminCinemaController = {
  async listCinemas(req, res) {
    const data = await adminCinemaService.listCinemas(req.query);
    return sendSuccess(res, data, 'Fetched cinemas successfully');
  },

  async getCinemaById(req, res) {
    const data = await adminCinemaService.getCinemaById(req.params.cinemaId);
    return sendSuccess(res, data, 'Fetched cinema successfully');
  },

  async createCinema(req, res) {
    const data = await adminCinemaService.createCinema(req.body);
    return sendSuccess(res, data, 'Created cinema successfully', 201);
  },

  async updateCinema(req, res) {
    const data = await adminCinemaService.updateCinema(req.params.cinemaId, req.body);
    return sendSuccess(res, data, 'Updated cinema successfully');
  },

  async deleteCinema(req, res) {
    const data = await adminCinemaService.deleteCinema(req.params.cinemaId);
    return sendSuccess(res, data, 'Deleted cinema successfully');
  },

  async listRooms(req, res) {
    const data = await adminCinemaService.listRooms(req.query);
    return sendSuccess(res, data, 'Fetched rooms successfully');
  },

  async getRoomById(req, res) {
    const data = await adminCinemaService.getRoomById(req.params.roomId);
    return sendSuccess(res, data, 'Fetched room successfully');
  },

  async createRoom(req, res) {
    const data = await adminCinemaService.createRoom(req.body);
    return sendSuccess(res, data, 'Created room and seat matrix successfully', 201);
  },

  async updateRoom(req, res) {
    const data = await adminCinemaService.updateRoom(req.params.roomId, req.body);
    return sendSuccess(res, data, 'Updated room successfully');
  },

  async deleteRoom(req, res) {
    const data = await adminCinemaService.deleteRoom(req.params.roomId);
    return sendSuccess(res, data, 'Deleted room successfully');
  },
};
