import { customerAuthApi } from './authApi.js';
import { storage } from '../utils/storage.js';

const defaultApiBaseUrl =
  typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:3000/api`
    : 'http://localhost:3000/api';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || defaultApiBaseUrl;
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');
export const resolveApiUrl = (path) => new URL(path, `${API_ORIGIN}/`).toString();

const AUTH_KEY = 'cinema.customer.auth';

export const customerAuthStorage = {
  get() {
    return storage.get(AUTH_KEY, null);
  },
  set(value) {
    storage.set(AUTH_KEY, value);
  },
  clear() {
    localStorage.removeItem(AUTH_KEY);
  },
};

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
  const {
    protected: isProtected = false,
    headers: optionHeaders = {},
    ...fetchOptions
  } = options;

  const session = customerAuthStorage.get();
  const headersObj = {
    ...(isProtected
      ? {
          'x-user-role': session?.authHeaders?.['x-user-role'] || session?.user?.role || 'CUSTOMER',
          'x-user-id': session?.authHeaders?.['x-user-id'] || session?.user?.id || '',
        }
      : {}),
    ...optionHeaders,
  };

  const headers = {};
  Object.entries(headersObj).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      headers[key.toLowerCase()] = value;
    }
  });

  const isFormData = typeof FormData !== 'undefined' && fetchOptions.body instanceof FormData;
  if (!headers['content-type'] && !isFormData && fetchOptions.body !== undefined) {
    headers['content-type'] = 'application/json';
  }

  if (isProtected) {
    const token = session?.tokens?.accessToken || session?.authHeaders?.Authorization?.replace('Bearer ', '');
    if (token) {
      headers.authorization = `Bearer ${token}`;
    }
  }

  const url = `${API_BASE_URL}${path}${path.includes('?') ? '&' : '?'}_t=${Date.now()}`;
  const response = await fetch(url, {
    ...fetchOptions,
    headers,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message || 'Yeu cau that bai');
  }

  return payload.data;
};

export const customerApi = {
  authLogin: customerAuthApi.login,
  authRegister: customerAuthApi.register,
  getMovies: () => request('/customer/movies'),
  getMovieById: (movieId) => request(`/customer/movies/${movieId}`),
  getCombos: () => request('/customer/combos'),
  getCinemas(filters = {}) {
    const params = new URLSearchParams(filters).toString();
    const query = params ? `?${params}` : '';
    return request(`/customer/cinemas${query}`);
  },
  getCinemaMovies(cinemaId) {
    return request(`/customer/cinemas/${cinemaId}/movies`);
  },
  getCinemaById(cinemaId) {
    return request(`/customer/cinemas/${cinemaId}`);
  },
  getRoomsByCinema: (cinemaId) => request(`/customer/cinemas/${cinemaId}/rooms`),
  getSchedules: (params) => request(`/customer/schedules${buildQuery(params)}`),
  getSeatMap: (scheduleId) => request(`/customer/schedules/${scheduleId}/seats`),
  holdSeats: (scheduleId, payload) => request(`/customer/schedules/${scheduleId}/hold-seats`, { method: 'POST', body: JSON.stringify(payload), protected: true }),
  mockPayment: (payload) => request('/customer/bookings/mock-payment', { method: 'POST', body: JSON.stringify(payload), protected: true }),
  updateProfile: (payload) => request('/customer/account/profile', { method: 'PUT', body: JSON.stringify(payload), protected: true }),
  uploadAvatar: (formData) => request('/customer/account/avatar', { method: 'POST', body: formData, protected: true }),
  getMyBookings: () => request('/customer/account/bookings', { protected: true }),

  // MoMo Real Integration
  createMomoPayment: (payload) => request('/customer/bookings/momo', { method: 'POST', body: JSON.stringify(payload), protected: true }),
  handleMomoReturn: (query) => request(`/customer/thanh-toan/momo/return${buildQuery(query)}`),

  // ZaloPay Real Integration
  createZaloPayment: (payload) => request('/customer/bookings/zalopay', { method: 'POST', body: JSON.stringify(payload), protected: true }),
};

