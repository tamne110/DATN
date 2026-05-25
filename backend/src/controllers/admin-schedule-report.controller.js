import { adminReportService, adminScheduleService } from '../services/admin-schedule-report.service.js';
import { sendSuccess } from '../utils/response.js';

export const adminScheduleController = {
  async listSchedules(req, res) {
    const data = await adminScheduleService.listSchedules(req.query);
    return sendSuccess(res, data, 'Fetched schedules successfully');
  },

  async createSchedule(req, res) {
    const data = await adminScheduleService.createSchedule(req.body);
    return sendSuccess(res, data, 'Created schedule successfully', 201);
  },

  async createBatchSchedules(req, res) {
    const data = await adminScheduleService.createBatchSchedules(req.body);
    return sendSuccess(res, data, `Created ${data.created} schedules successfully`, 201);
  },

  async cancelSchedule(req, res) {
    const data = await adminScheduleService.cancelSchedule(req.params.scheduleId);
    return sendSuccess(res, data, 'Cancelled schedule successfully');
  },
};

export const adminReportController = {
  async revenueByCinema(req, res) {
    const data = await adminReportService.revenueByCinema(req.query);
    return sendSuccess(res, data, 'Fetched cinema revenue report successfully');
  },

  async topMovies(req, res) {
    const data = await adminReportService.topMovies(req.query);
    return sendSuccess(res, data, 'Fetched top movies report successfully');
  },

  async occupancy(req, res) {
    const data = await adminReportService.occupancy(req.query);
    return sendSuccess(res, data, 'Fetched occupancy report successfully');
  },

  async ticketTypes(req, res) {
    const data = await adminReportService.getTicketTypeDistribution();
    return sendSuccess(res, data, 'Fetched ticket type distribution successfully');
  },

  async dashboardStats(req, res) {
    const data = await adminReportService.getDashboardStats();
    return sendSuccess(res, data, 'Fetched dashboard stats successfully');
  },

  async bookingTrend(req, res) {
    const data = await adminReportService.getBookingTrend();
    return sendSuccess(res, data, 'Fetched booking trend successfully');
  },
};
