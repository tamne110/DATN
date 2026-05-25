import { Router } from 'express';
import { ADMIN_ROLES } from '../constants/roles.js';
import { adminAccountController } from '../controllers/admin-account.controller.js';
import { adminCinemaController } from '../controllers/admin-cinema.controller.js';
import { adminMovieController } from '../controllers/admin-movie.controller.js';
import { adminComboController } from '../controllers/admin-combo.controller.js';
import { adminBookingController } from '../controllers/admin-booking.controller.js';
import { adminReportController, adminScheduleController } from '../controllers/admin-schedule-report.controller.js';
import { requireRoles } from '../middlewares/auth.middleware.js';
import { asyncHandler } from '../utils/async-handler.js';
import { upload } from '../middlewares/upload.middleware.js';

export const adminRouter = Router();

adminRouter.use(requireRoles(ADMIN_ROLES));

adminRouter.get('/users', asyncHandler(adminAccountController.listUsers));
adminRouter.patch('/users/:userId/role', asyncHandler(adminAccountController.updateUserRole));
adminRouter.patch('/users/:userId/ban', asyncHandler(adminAccountController.banUser));
adminRouter.patch('/users/:userId/unban', asyncHandler(adminAccountController.unbanUser));

adminRouter.get('/profile', asyncHandler(adminAccountController.getProfile));
adminRouter.patch('/profile', asyncHandler(adminAccountController.updateProfile));
adminRouter.post('/change-password', asyncHandler(adminAccountController.changePassword));

adminRouter.get('/cinemas', asyncHandler(adminCinemaController.listCinemas));
adminRouter.get('/cinemas/:cinemaId', asyncHandler(adminCinemaController.getCinemaById));
adminRouter.post('/cinemas', asyncHandler(adminCinemaController.createCinema));
adminRouter.put('/cinemas/:cinemaId', asyncHandler(adminCinemaController.updateCinema));
adminRouter.delete('/cinemas/:cinemaId', asyncHandler(adminCinemaController.deleteCinema));

adminRouter.get('/rooms', asyncHandler(adminCinemaController.listRooms));
adminRouter.get('/rooms/:roomId', asyncHandler(adminCinemaController.getRoomById));
adminRouter.post('/rooms', asyncHandler(adminCinemaController.createRoom));
adminRouter.put('/rooms/:roomId', asyncHandler(adminCinemaController.updateRoom));
adminRouter.delete('/rooms/:roomId', asyncHandler(adminCinemaController.deleteRoom));

adminRouter.get('/movies', asyncHandler(adminMovieController.listMovies));
adminRouter.get('/movies/:movieId', asyncHandler(adminMovieController.getMovieById));
adminRouter.post('/movies', asyncHandler(adminMovieController.createMovie));
adminRouter.post('/movies/upload', upload.single('file'), asyncHandler(adminMovieController.uploadFile));
adminRouter.put('/movies/:movieId', asyncHandler(adminMovieController.updateMovie));
adminRouter.delete('/movies/:movieId', asyncHandler(adminMovieController.deleteMovie));

adminRouter.get('/combos', asyncHandler(adminComboController.listCombos));
adminRouter.get('/combos/:comboId', asyncHandler(adminComboController.getComboById));
adminRouter.post('/combos', asyncHandler(adminComboController.createCombo));
adminRouter.put('/combos/:comboId', asyncHandler(adminComboController.updateCombo));
adminRouter.delete('/combos/:comboId', asyncHandler(adminComboController.deleteCombo));

adminRouter.get('/bookings', asyncHandler(adminBookingController.listBookings));
adminRouter.get('/bookings/:bookingId', asyncHandler(adminBookingController.getBookingById));
adminRouter.patch('/bookings/:bookingId/use', asyncHandler(adminBookingController.markAsUsed));
adminRouter.patch('/bookings/:bookingId/cancel', asyncHandler(adminBookingController.cancelBooking));

adminRouter.get('/schedules', asyncHandler(adminScheduleController.listSchedules));
adminRouter.post('/schedules', asyncHandler(adminScheduleController.createSchedule));
adminRouter.post('/schedules/batch', asyncHandler(adminScheduleController.createBatchSchedules));
adminRouter.patch('/schedules/:scheduleId/cancel', asyncHandler(adminScheduleController.cancelSchedule));

adminRouter.get('/reports/revenue-by-cinema', asyncHandler(adminReportController.revenueByCinema));
adminRouter.get('/reports/top-movies', asyncHandler(adminReportController.topMovies));
adminRouter.get('/reports/occupancy', asyncHandler(adminReportController.occupancy));
adminRouter.get('/reports/ticket-types', asyncHandler(adminReportController.ticketTypes));
adminRouter.get('/reports/dashboard', asyncHandler(adminReportController.dashboardStats));
adminRouter.get('/reports/booking-trend', asyncHandler(adminReportController.bookingTrend));
