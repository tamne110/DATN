import { authService } from '../services/auth.service.js';
import { sendSuccess } from '../utils/response.js';

export const authController = {
  async login(req, res) {
    const data = await authService.login(req.body);
    return sendSuccess(res, data, 'Đăng nhập thành công');
  },

  async register(req, res) {
    const data = await authService.registerCustomer(req.body);
    return sendSuccess(res, data, 'Đăng ký thành công', 201);
  },

  async forgotPassword(req, res) {
    const { email } = req.body;
    const origin = req.get('origin') || `${req.protocol}://${req.get('host')}`;
    await authService.requestPasswordReset(email, origin);
    return sendSuccess(res, null, 'Nếu email tồn tại, chúng tôi đã gửi một link khôi phục mật khẩu');
  },

  async resetPassword(req, res) {
    const { token, newPassword } = req.body;
    await authService.resetPassword(token, newPassword);
    return sendSuccess(res, null, 'Cập nhật mật khẩu thành công');
  },
};
