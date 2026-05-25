export const slugify = (value = '') =>
  String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || 'item';

export const makeCode = (prefix, seed) => `${prefix}-${slugify(seed).replace(/-/g, '').slice(0, 8) || '001'}`.toUpperCase();
