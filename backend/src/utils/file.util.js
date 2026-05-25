/**
 * Build a stable API path for files stored in MinIO.
 * DB only stores the object key, frontend loads it through backend.
 */
export const getFullImageUrl = (path) => {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  if (path.startsWith('/')) return path;
  return `/api/public/storage/${encodeURIComponent(path)}`;
};
