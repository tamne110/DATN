import { AppError } from '../utils/app-error.js';
import { storageService } from '../services/storage.service.js';

export const publicController = {
  async getStorageFile(req, res) {
    const fileName = decodeURIComponent(req.params.fileName || '');
    if (!fileName) {
      throw new AppError(400, 'fileName is required');
    }

    try {
      const metadata = await storageService.statFile(fileName);
      const stream = await storageService.getFileStream(fileName);
      const contentType = metadata?.metaData?.['content-type'] || metadata?.metaData?.['Content-Type'] || 'application/octet-stream';

      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      stream.pipe(res);
    } catch (error) {
      console.error('Public Storage Error:', error);
      throw new AppError(404, 'File not found');
    }
  },
};
