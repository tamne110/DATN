import crypto from 'crypto';
import { transporter } from '../config/mail.js';
import { env } from '../config/env.js';
import { UserRole, UserStatus } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/app-error.js';
import { getFullImageUrl } from '../utils/file.util.js';
import { comparePassword, hashPassword } from '../utils/password.js';
import { tokenUtil } from '../utils/token.util.js';

const sanitizeUser = (user) => ({
  id: user.id,
  fullName: user.fullName,
  email: user.email,
  phoneNumber: user.phoneNumber,
  role: user.role,
  status: user.status,
  avatarUrl: getFullImageUrl(user.avatarUrl),
  hometown: user.hometown,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
  lastLoginAt: user.lastLoginAt,
});

export const authService = {
  async login(payload) {
    const account = payload.email || payload.phoneNumber;
    const password = payload.password || '';

    if (!account || !password) {
      throw new AppError(400, 'email or phoneNumber and password are required');
    }

    const user = await prisma.user.findFirst({
      where: payload.email ? { email: payload.email } : { phoneNumber: payload.phoneNumber },
    });

    if (!user || !user.passwordHash || !comparePassword(password, user.passwordHash)) {
      throw new AppError(401, 'Sai thông tin đăng nhập');
    }

    if (user.status === UserStatus.BLOCKED) {
      throw new AppError(403, 'Tài khoản đang bị khóa');
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const accessToken = tokenUtil.generateAccessToken(updatedUser);
    const refreshToken = tokenUtil.generateRefreshToken(updatedUser);

    await prisma.userSession.create({
      data: {
        userId: updatedUser.id,
        refreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    return {
      user: sanitizeUser(updatedUser),
      tokens: {
        accessToken,
        refreshToken,
      },
      authHeaders: {
        'x-user-role': updatedUser.role,
        'x-user-id': updatedUser.id,
        Authorization: `Bearer ${accessToken}`,
      },
    };
  },

  async registerCustomer(payload) {
    if (!payload.fullName || !payload.password || (!payload.email && !payload.phoneNumber)) {
      throw new AppError(400, 'fullName, password and email or phoneNumber are required');
    }

    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          ...(payload.email ? [{ email: payload.email }] : []),
          ...(payload.phoneNumber ? [{ phoneNumber: payload.phoneNumber }] : []),
        ],
      },
    });

    if (existing) {
      throw new AppError(409, 'Tài khoản đã tồn tại');
    }

    const user = await prisma.user.create({
      data: {
        fullName: payload.fullName,
        email: payload.email || null,
        phoneNumber: payload.phoneNumber || null,
        passwordHash: hashPassword(payload.password),
        hometown: payload.hometown || null,
        role: UserRole.CUSTOMER,
        status: UserStatus.ACTIVE,
      },
    });

    const accessToken = tokenUtil.generateAccessToken(user);
    const refreshToken = tokenUtil.generateRefreshToken(user);

    await prisma.userSession.create({
      data: {
        userId: user.id,
        refreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    return {
      user: sanitizeUser(user),
      tokens: {
        accessToken,
        refreshToken,
      },
      authHeaders: {
        'x-user-role': user.role,
        'x-user-id': user.id,
        Authorization: `Bearer ${accessToken}`,
      },
    };
  },

  async requestPasswordReset(email, origin) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 3600000); // 1 hour

    await prisma.passwordReset.create({
      data: { email, token, expiresAt },
    });

    const resetUrl = `${origin}/reset-password?token=${token}`;

    const html = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; background: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.1); border: 1px solid #f1f5f9;">
        <div style="background: linear-gradient(135deg, #e11d48 0%, #fb7185 100%); padding: 40px 20px; text-align: center; color: #fff;">
          <h1 style="margin: 0; font-size: 28px; text-transform: uppercase; letter-spacing: 2px;">Flame Cinema</h1>
          <p style="margin: 10px 0 0; opacity: 0.9; font-style: italic;">Khôi phục mật khẩu</p>
        </div>
        <div style="padding: 30px;">
          <p>Chào <strong>${user.fullName}</strong>,</p>
          <p>Chúng tôi nhận được yêu cầu khôi phục mật khẩu cho tài khoản của bạn. Vui lòng nhấn vào nút bên dưới để thiết lập mật khẩu mới:</p>
          <div style="text-align: center; margin: 40px 0;">
            <a href="${resetUrl}" style="background: #e11d48; color: #ffffff; padding: 16px 32px; text-decoration: none; border-radius: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; box-shadow: 0 10px 20px rgba(225, 29, 72, 0.3);">Đặt lại mật khẩu</a>
          </div>
          <p style="font-size: 13px; color: #64748b;">Link này sẽ hết hạn sau <strong>1 giờ</strong>. Nếu bạn không yêu cầu thay đổi mật khẩu, vui lòng bỏ qua email này.</p>
          <hr style="border: none; border-top: 1px solid #f1f5f9; margin: 30px 0;" />
          <p style="font-size: 11px; color: #94a3b8; word-break: break-all;">Nếu nút trên không hoạt động, bạn có thể copy link sau: <br/> ${resetUrl}</p>
        </div>
      </div>
    `;

    await transporter.sendMail({
      from: env.mailFrom,
      to: email,
      subject: '[Flame Cinema] Khôi phục mật khẩu',
      html,
    });
  },

  async resetPassword(token, newPassword) {
    const resetRequest = await prisma.passwordReset.findUnique({
      where: { token },
    });

    if (!resetRequest || resetRequest.usedAt || resetRequest.expiresAt < new Date()) {
      throw new AppError(400, 'Mã khôi phục không hợp lệ hoặc đã hết hạn');
    }

    const user = await prisma.user.findUnique({
      where: { email: resetRequest.email },
    });

    if (!user) {
      throw new AppError(404, 'Người dùng không tồn tại');
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: hashPassword(newPassword) },
      }),
      prisma.passwordReset.update({
        where: { id: resetRequest.id },
        data: { usedAt: new Date() },
      }),
    ]);
  },
};

