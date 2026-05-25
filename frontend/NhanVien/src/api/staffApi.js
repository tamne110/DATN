import { staffAuthStorage } from './authApi.js';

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
  const session = staffAuthStorage.get();
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers = {
    ...(session?.authHeaders || {}),
    ...(options.headers || {}),
  };

  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message || 'Yêu cầu thất bại');
  }

  return payload.data;
};

export const staffApi = {
  getMovies: () => request('/customer/movies'),
  getCinemas: () => request('/customer/cinemas'),
  getRoomsByCinema: (cinemaId) => request(`/customer/cinemas/${cinemaId}/rooms`),
  getSchedules: (params) => request(`/customer/schedules${buildQuery(params)}`),
  getSeatMap: (scheduleId) => request(`/customer/schedules/${scheduleId}/seats`),
  getCombos: () => request('/customer/combos'),
  createCounterSale: (payload) => request('/staff/counter-sales', { method: 'POST', body: JSON.stringify(payload) }),
  getSalesHistory: () => request('/staff/bookings'),
  checkIn: (qrCode) => request('/staff/check-in', { method: 'POST', body: JSON.stringify({ qrCode }) }),
  searchAdjustment: (code) => request(`/staff/bookings/search-adjustment/${code}`),
  updateBookingCombos: (bookingId, payload) => request(`/staff/bookings/${bookingId}/combos`, { method: 'PATCH', body: JSON.stringify(payload) }),
  updateBookingSeats: (bookingId, seatIds) => request(`/staff/bookings/${bookingId}/seats`, { method: 'PATCH', body: JSON.stringify({ seatIds }) }),
  adjustBooking: (bookingId, payload) => request(`/staff/bookings/${bookingId}/adjustment`, { method: 'PATCH', body: JSON.stringify(payload) }),
  
  getProfile: () => request('/staff/account/profile'),
  updateProfile: (payload) => request('/staff/account/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  uploadAvatar: (file) => {
    const formData = new FormData();
    formData.append('avatar', file);
    return request('/staff/account/avatar', { method: 'POST', body: formData });
  },
  changePassword: (payload) => request('/staff/account/change-password', { method: 'POST', body: JSON.stringify(payload) }),
};
