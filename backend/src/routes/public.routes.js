import { Router } from 'express';
import { publicController } from '../controllers/public.controller.js';
import { asyncHandler } from '../utils/async-handler.js';

export const publicRouter = Router();

publicRouter.get('/storage/:fileName', asyncHandler(publicController.getStorageFile));
