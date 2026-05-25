export const resolveUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http')) return url;
  
  const base = 'http://localhost:3000';
  
  if (url.startsWith('/')) return `${base}${url}`;
  
  return `${base}/api/public/storage/${url}`;
};

export const currency = (value) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(value || 0));
export const dateTime = (value) => value ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value)) : '-';
export const shortDate = (value) => value ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium' }).format(new Date(value)) : '-';
