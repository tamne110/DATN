import { Router } from 'express';
import { CUSTOMER_ROLES } from '../constants/roles.js';
import { customerController } from '../controllers/customer.controller.js';
import { requireRoles } from '../middlewares/auth.middleware.js';
import { upload } from '../middlewares/upload.middleware.js';
import { asyncHandler } from '../utils/async-handler.js';

export const customerRouter = Router();

customerRouter.get('/movies', asyncHandler(customerController.listMovies));
customerRouter.get('/movies/:movieId', asyncHandler(customerController.getMovieById));
customerRouter.get('/combos', asyncHandler(customerController.listCombos));
customerRouter.get('/combos', asyncHandler(customerController.listCombos));
customerRouter.get('/cinemas', asyncHandler(customerController.listCinemas));
customerRouter.get('/cinemas/:cinemaId', asyncHandler(customerController.getCinemaById));
customerRouter.get('/cinemas/:cinemaId/movies', asyncHandler(customerController.listCinemaMovies));
customerRouter.get('/cinemas/:cinemaId/rooms', asyncHandler(customerController.listRoomsByCinema));
customerRouter.get('/schedules', asyncHandler(customerController.listSchedules));
customerRouter.get('/schedules/:scheduleId/seats', asyncHandler(customerController.getSeatMap));
customerRouter.get('/thanh-toan/momo/return', asyncHandler(customerController.handleMomoReturn));
customerRouter.post('/thanh-toan/momo/ipn', asyncHandler(customerController.handleMomoIpn));
customerRouter.post('/thanh-toan/zalopay/callback', asyncHandler(customerController.handleZaloCallback));

customerRouter.post('/schedules/:scheduleId/hold-seats', requireRoles(CUSTOMER_ROLES), asyncHandler(customerController.holdSeats));
customerRouter.post('/bookings/mock-payment', requireRoles(CUSTOMER_ROLES), asyncHandler(customerController.mockPayment));
customerRouter.post('/bookings/momo', requireRoles(CUSTOMER_ROLES), asyncHandler(customerController.createMomoPayment));
customerRouter.post('/bookings/zalopay', requireRoles(CUSTOMER_ROLES), asyncHandler(customerController.createZaloPayment));

customerRouter.put('/account/profile', requireRoles(CUSTOMER_ROLES), asyncHandler(customerController.updateProfile));
customerRouter.post('/account/avatar', requireRoles(CUSTOMER_ROLES), upload.single('avatar'), asyncHandler(customerController.uploadAvatar));
customerRouter.get('/account/bookings', requireRoles(CUSTOMER_ROLES), asyncHandler(customerController.getMyBookings));


