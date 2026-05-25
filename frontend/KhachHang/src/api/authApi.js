const defaultApiBaseUrl =
  typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:3000/api`
    : 'http://localhost:3000/api';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || defaultApiBaseUrl;

const postJson = async (path, body) => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message || 'Yêu cầu thất bại');
  }

  return payload.data;
};

export const customerAuthApi = {
  login: (payload) => postJson('/auth/login', payload),
  register: (payload) => postJson('/auth/register', payload),
  forgotPassword: (payload) => postJson('/auth/forgot-password', payload),
  resetPassword: (payload) => postJson('/auth/reset-password', payload),
};
