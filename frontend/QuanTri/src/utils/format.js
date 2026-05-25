export const resolveUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http')) return url;
  // Giả sử backend chạy trên cổng 3000 (cần khớp với .env)
  const base = 'http://localhost:3000';
  if (url.startsWith('/')) return `${base}${url}`;
  return `${base}/api/public/storage/${url}`;
};

export const currency = (value) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(value || 0));

export const toVNTime = (iso) => {
  if (!iso) return '';
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Ho_Chi_Minh'
  }).format(new Date(iso));
};

export const dateTime = (value) => {
  if (!value) return '-';
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value));
};

export const shortDate = (value) => {
  if (!value) return '-';
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium' }).format(new Date(value));
};

export const percent = (value) => `${Number(value || 0).toFixed(2)}%`;

export const seatLayoutSummary = (seats = []) => {
  const grouped = seats.reduce((acc, seat) => {
    acc[seat.seatType] = (acc[seat.seatType] || 0) + 1;
    return acc;
  }, {});

  return Object.entries(grouped)
    .map(([key, count]) => `${key}: ${count}`)
    .join(' | ');
};
