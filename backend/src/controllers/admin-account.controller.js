import { adminAccountService } from '../services/admin-account.service.js';
import { sendSuccess } from '../utils/response.js';

export const adminAccountController = {
  async listUsers(req, res) {
    const data = await adminAccountService.listUsers(req.query);
    return sendSuccess(res, data, 'Fetched users successfully');
  },

  async updateUserRole(req, res) {
    const data = await adminAccountService.updateUserRole(req.params.userId, req.body.role);
    return sendSuccess(res, data, 'Updated user role successfully');
  },

  async banUser(req, res) {
    const data = await adminAccountService.updateUserStatus(req.params.userId, 'BLOCKED');
    return sendSuccess(res, data, 'User has been blocked');
  },

  async unbanUser(req, res) {
    const data = await adminAccountService.updateUserStatus(req.params.userId, 'ACTIVE');
    return sendSuccess(res, data, 'User has been unblocked');
  },

  async getProfile(req, res) {
    const data = await adminAccountService.getProfile(req.auth.userId);
    return sendSuccess(res, data, 'Fetched profile successfully');
  },

  async updateProfile(req, res) {
    const data = await adminAccountService.updateProfile(req.auth.userId, req.body);
    return sendSuccess(res, data, 'Updated profile successfully');
  },

  async changePassword(req, res) {
    await adminAccountService.changePassword(req.auth.userId, req.body);
    return sendSuccess(res, null, 'Mật khẩu đã được thay đổi thành công');
  },
};
