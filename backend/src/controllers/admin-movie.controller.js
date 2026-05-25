import { adminMovieService } from '../services/admin-movie.service.js';
import { storageService } from '../services/storage.service.js';
import { sendSuccess } from '../utils/response.js';

export const adminMovieController = {
  async listMovies(req, res) {
    const data = await adminMovieService.listMovies(req.query);
    return sendSuccess(res, data, 'Fetched movies successfully');
  },

  async getMovieById(req, res) {
    const data = await adminMovieService.getMovieById(req.params.movieId);
    return sendSuccess(res, data, 'Fetched movie successfully');
  },

  async createMovie(req, res) {
    const data = await adminMovieService.createMovie(req.body);
    return sendSuccess(res, data, 'Created movie successfully', 201);
  },

  async updateMovie(req, res) {
    const data = await adminMovieService.updateMovie(req.params.movieId, req.body);
    return sendSuccess(res, data, 'Updated movie successfully');
  },

  async deleteMovie(req, res) {
    const data = await adminMovieService.deleteMovie(req.params.movieId);
    return sendSuccess(res, data, 'Deleted movie successfully');
  },

  async uploadFile(req, res) {
    if (!req.file) {
      throw new Error('Vui lòng chọn file để tải lên');
    }
    const fileName = await storageService.uploadFile(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype
    );
    // Return the full relative path used to access the file
    const url = `/api/public/storage/${fileName}`;
    return sendSuccess(res, { url }, 'Tải lên file thành công');
  },
};
