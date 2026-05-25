import QRCode from 'qrcode';
import { transporter } from '../config/mail.js';
import { env } from '../config/env.js';

export const ticketDeliveryService = {
  async generateQrCode(ticketPayload) {
    const rawValue = JSON.stringify(ticketPayload);
    const imageData = await QRCode.toDataURL(rawValue);

    return {
      rawValue,
      imageData,
    };
  },

  async sendBookingConfirmation({ to, booking, tickets }) {
    if (!to) {
      return { skipped: true, reason: 'No recipient email' };
    }

    const startAt = new Date(booking.schedule.startAt).toLocaleString('vi-VN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const seatLabels = tickets.map(t => `${t.seat.rowLabel}${t.seat.seatNumber}`).join(', ');
    const comboInfo = booking.bookingCombos?.map(bc => `${bc.combo.name} (x${bc.quantity})`).join(', ') || 'Không chọn';
    const totalAmount = booking.totalAmount.toLocaleString('vi-VN') + ' ₫';

    const html = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; background: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.1); border: 1px solid #f1f5f9;">
        <div style="background: linear-gradient(135deg, #e11d48 0%, #fb7185 100%); padding: 40px 20px; text-align: center; color: #fff;">
          <h1 style="margin: 0; font-size: 28px; text-transform: uppercase; letter-spacing: 2px;">Flame Cinema</h1>
          <p style="margin: 10px 0 0; opacity: 0.9; font-style: italic;">Xác nhận đặt vé thành công</p>
        </div>
        
        <div style="padding: 30px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <p style="text-transform: uppercase; font-weight: 900; color: #94a3b8; font-size: 10px; letter-spacing: 0.2em; margin: 0 0 10px;">Mã đặt vé của bạn</p>
            <h2 style="margin: 0; font-size: 42px; color: #e11d48; font-family: monospace;">${booking.code}</h2>
          </div>

          <div style="background: #f8fafc; border-radius: 16px; padding: 25px; border: 1px solid #f1f5f9; margin-bottom: 30px;">
            <h3 style="margin: 0 0 15px; text-transform: uppercase; font-size: 14px; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; display: inline-block;">Thông tin phim</h3>
            <p style="margin: 0; font-size: 20px; font-weight: 800; color: #0f172a;">${booking.schedule.movie.title}</p>
            <p style="margin: 5px 0 0; color: #64748b; font-weight: 600; font-size: 13px;">${booking.schedule.room.cinema.name} • ${booking.schedule.room.name}</p>
            
            <div style="margin-top: 20px; display: flex; flex-wrap: wrap; gap: 15px;">
              <div style="margin-right: 30px;">
                <p style="margin: 0; font-size: 10px; font-weight: 900; color: #94a3b8; text-transform: uppercase;">Ngày & Giờ</p>
                <p style="margin: 2px 0 0; font-weight: 700; font-size: 14px;">${startAt}</p>
              </div>
              <div>
                <p style="margin: 0; font-size: 10px; font-weight: 900; color: #94a3b8; text-transform: uppercase;">Chỗ ngồi</p>
                <p style="margin: 2px 0 0; font-weight: 700; font-size: 14px; color: #e11d48;">${seatLabels}</p>
              </div>
            </div>
          </div>

          <div style="display: grid; gap: 10px; margin-bottom: 30px;">
            <div style="display: flex; justify-content: space-between; font-size: 13px;">
              <span style="color: #64748b; font-weight: 600;">Combo:</span>
              <span style="font-weight: 700;">${comboInfo}</span>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 16px; margin-top: 10px; border-top: 1px dashed #e2e8f0; pt: 10px;">
              <span style="color: #0f172a; font-weight: 800; text-transform: uppercase;">Tổng cộng:</span>
              <span style="color: #e11d48; font-weight: 900;">${totalAmount}</span>
            </div>
          </div>

          <div style="text-align: center; border-top: 1px solid #f1f5f9; padding-top: 30px;">
             <p style="margin: 0 0 15px; font-size: 12px; color: #94a3b8; font-weight: 600; text-transform: uppercase; letter-spacing: 0.1em;">Quét mã tại rạp để nhận vé</p>
             <img src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${booking.code}" style="width: 180px; height: 180px; border: 8px solid #f8fafc; border-radius: 12px;" />
          </div>

        </div>
        
        <div style="background: #f1f5f9; padding: 20px; text-align: center;">
          <p style="margin: 0; font-size: 11px; color: #64748b; line-height: 1.6;">
            <strong>Lưu ý:</strong> Vui lòng có mặt tại rạp ít nhất 15 phút trước giờ chiếu.<br/>
            Cảm ơn bạn đã lựa chọn <strong>Flame Cinema</strong>. Chúc bạn xem phim vui vẻ!
          </p>
        </div>
      </div>
    `;

    let info;
    try {
      console.log(`[EMAIL] Attempting to send ticket to: ${to}`);
      info = await transporter.sendMail({
        from: env.mailFrom,
        to,
        subject: `[Flame Cinema] Xác nhận vé xem phim - ${booking.code}`,
        html,
      });
      console.log(`[EMAIL] Success: ${info.messageId}`);
    } catch (error) {
      console.error('[EMAIL] Failed to send email:', error);
      info = { accepted: [], rejected: [to], messageId: null };
    }

    return {
      accepted: info.accepted || [],
      rejected: info.rejected || [],
      messageId: info.messageId || null,
    };
  },
};
