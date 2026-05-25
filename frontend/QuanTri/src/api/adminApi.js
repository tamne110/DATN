import { adminAuthStorage } from './authApi.js';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

const buildQuery = (params = {}) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.append(key, value);
    }
  });
  const query = search.toString();
  return query ? `?${query}` : '';
};

const request = async (path, options = {}) => {
  const session = adminAuthStorage.get();
  const url = `${API_BASE_URL}${path}${path.includes('?') ? '&' : '?'}_t=${Date.now()}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(session?.authHeaders || {}),
      ...(options.headers || {}),
    },
    ...options,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(payload.message || 'Yêu cầu thất bại');
    error.status = response.status;
    error.details = payload.details;
    throw error;
  }

  return payload.data;
};

export const adminApi = {
  getUsers: (params) => request(`/admin/users${buildQuery(params)}`),
  updateUserRole: (userId, role) => request(`/admin/users/${userId}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),
  banUser: (userId) => request(`/admin/users/${userId}/ban`, { method: 'PATCH' }),
  unbanUser: (userId) => request(`/admin/users/${userId}/unban`, { method: 'PATCH' }),
  getProfile: () => request('/admin/profile'),
  updateProfile: (payload) => request('/admin/profile', { method: 'PATCH', body: JSON.stringify(payload) }),
  changePassword: (payload) => request('/admin/change-password', { method: 'POST', body: JSON.stringify(payload) }),
  getCinemas: (params) => request(`/admin/cinemas${buildQuery(params)}`),
  createCinema: (payload) => request('/admin/cinemas', { method: 'POST', body: JSON.stringify(payload) }),
  updateCinema: (cinemaId, payload) => request(`/admin/cinemas/${cinemaId}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteCinema: (cinemaId) => request(`/admin/cinemas/${cinemaId}`, { method: 'DELETE' }),
  getRooms: (params) => request(`/admin/rooms${buildQuery(params)}`),
  createRoom: (payload) => request('/admin/rooms', { method: 'POST', body: JSON.stringify(payload) }),
  updateRoom: (roomId, payload) => request(`/admin/rooms/${roomId}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteRoom: (roomId) => request(`/admin/rooms/${roomId}`, { method: 'DELETE' }),
  getMovies: (params) => request(`/admin/movies${buildQuery(params)}`),
  createMovie: (payload) => request('/admin/movies', { method: 'POST', body: JSON.stringify(payload) }),
  updateMovie: (movieId, payload) => request(`/admin/movies/${movieId}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteMovie: (movieId) => request(`/admin/movies/${movieId}`, { method: 'DELETE' }),
  getCombos: (params) => request(`/admin/combos${buildQuery(params)}`),
  createCombo: (payload) => request('/admin/combos', { method: 'POST', body: JSON.stringify(payload) }),
  updateCombo: (comboId, payload) => request(`/admin/combos/${comboId}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteCombo: (comboId) => request(`/admin/combos/${comboId}`, { method: 'DELETE' }),
  getBookings: (params) => request(`/admin/bookings${buildQuery(params)}`),
  getBookingById: (bookingId) => request(`/admin/bookings/${bookingId}`),
  markBookingAsUsed: (bookingId) => request(`/admin/bookings/${bookingId}/use`, { method: 'PATCH' }),
  cancelBooking: (bookingId) => request(`/admin/bookings/${bookingId}/cancel`, { method: 'PATCH' }),
  uploadMovieFile: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const session = adminAuthStorage.get();
    return fetch(`${API_BASE_URL}/admin/movies/upload`, {
      method: 'POST',
      headers: {
        ...(session?.authHeaders || {}),
      },
      body: formData,
    }).then(res => res.json()).then(payload => payload.data);
  },
  getSchedules: (params) => request(`/admin/schedules${buildQuery(params)}`),
  createSchedule: (payload) => request('/admin/schedules', { method: 'POST', body: JSON.stringify(payload) }),
  createBatchSchedules: (payload) => request('/admin/schedules/batch', { method: 'POST', body: JSON.stringify(payload) }),
  cancelSchedule: (scheduleId) => request(`/admin/schedules/${scheduleId}/cancel`, { method: 'PATCH' }),
  getRevenueByCinema: (params) => request(`/admin/reports/revenue-by-cinema${buildQuery(params)}`),
  getTopMovies: (params) => request(`/admin/reports/top-movies${buildQuery(params)}`),
  getOccupancy: (params) => request(`/admin/reports/occupancy${buildQuery(params)}`),
  getTicketTypes: (params) => request(`/admin/reports/ticket-types${buildQuery(params)}`),
  getDashboardStats: () => request('/admin/reports/dashboard'),
  getBookingTrend: () => request('/admin/reports/booking-trend'),
};
