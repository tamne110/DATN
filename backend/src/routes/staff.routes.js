import { Router } from 'express';
import { STAFF_ROLES } from '../constants/roles.js';
import { staffController } from '../controllers/staff.controller.js';
import { requireRoles } from '../middlewares/auth.middleware.js';
import { asyncHandler } from '../utils/async-handler.js';

import { upload } from '../middlewares/upload.middleware.js';

export const staffRouter = Router();

staffRouter.use(requireRoles(STAFF_ROLES));

staffRouter.post('/counter-sales', asyncHandler(staffController.createCounterSale));
staffRouter.get('/bookings', asyncHandler(staffController.getMySalesHistory));
staffRouter.post('/check-in', asyncHandler(staffController.checkIn));
staffRouter.get('/bookings/search-adjustment/:code', asyncHandler(staffController.getBookingForAdjustment));
staffRouter.patch('/bookings/:bookingId/combos', asyncHandler(staffController.updateBookingCombos));
staffRouter.patch('/bookings/:bookingId/seats', asyncHandler(staffController.updateBookingSeats));
staffRouter.patch('/bookings/:bookingId/adjustment', asyncHandler(staffController.adjustBooking));

staffRouter.get('/account/profile', asyncHandler(staffController.getProfile));
staffRouter.put('/account/profile', asyncHandler(staffController.updateProfile));
staffRouter.post('/account/avatar', upload.single('avatar'), asyncHandler(staffController.uploadAvatar));
staffRouter.post('/account/change-password', asyncHandler(staffController.changePassword));
