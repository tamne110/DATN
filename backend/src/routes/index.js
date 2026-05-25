import { Router } from 'express';
import { adminRouter } from './admin.routes.js';
import { authRouter } from './auth.routes.js';
import { customerRouter } from './customer.routes.js';
import { publicRouter } from './public.routes.js';
import { staffRouter } from './staff.routes.js';

export const apiRouter = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/public', publicRouter);
apiRouter.use('/admin', adminRouter);
apiRouter.use('/customer', customerRouter);
apiRouter.use('/staff', staffRouter);
