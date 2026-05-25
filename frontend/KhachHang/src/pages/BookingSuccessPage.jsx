import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { customerApi, resolveApiUrl } from '../api/customerApi.js';
import { LoadingState } from '../components/shared/LoadingState.jsx';
import { Button } from '../components/shared/Button.jsx';
import { currency } from '../utils/format.js';

export function BookingSuccessPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const bookingId = searchParams.get('bookingId');
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!bookingId) {
      navigate('/');
      return;
    }
    
    // Fetch booking details from server to ensure fresh data
    customerApi.getMyBookings()
      .then(bookings => {
        const found = bookings.find(b => b.id === bookingId);
        if (found) {
          setBooking(found);
        } else {
          // Fallback if not found in history yet
          customerApi.getBookingDetails?.(bookingId).then(setBooking).catch(() => navigate('/'));
        }
      })
      .catch(() => navigate('/'))
      .finally(() => setLoading(false));
  }, [bookingId]);

  if (loading) return <LoadingState />;
  if (!booking) return null;

  const code = booking.code;
  const movie = booking.schedule?.movie;
  const cinema = booking.schedule?.room?.cinema;
  const startAt = new Date(booking.schedule?.startAt);

  return (
    <div className="max-w-3xl mx-auto py-12 px-4 animate-in fade-in slide-in-from-bottom-8 duration-1000">
      <div className="bg-white rounded-[64px] shadow-2xl overflow-hidden border border-slate-100 border-t-8 border-t-emerald-500">
        
        <div className="p-12 text-center space-y-10">
          <div className="space-y-4">
            <div className="w-24 h-24 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto border-8 border-emerald-100 animate-bounce">
              <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-4xl font-black text-ink uppercase tracking-tighter">Thanh toán thành công!</h2>
            <p className="text-slate-400 font-medium italic">Hệ thống đã xác nhận giao dịch của bạn. Chúc bạn xem phim vui vẻ!</p>
          </div>

          <div className="bg-slate-950 rounded-[48px] p-8 md:p-12 text-white relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-64 h-64 bg-flame-500 rounded-full blur-[100px] opacity-20 -translate-y-1/2 translate-x-1/3" />
            
            <div className="relative z-10 grid md:grid-cols-[1fr_200px] gap-10 items-center">
              <div className="text-left space-y-6">
                <div className="space-y-1">
                   <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.3em]">Phim đã đặt</p>
                   <h3 className="text-3xl font-black uppercase tracking-tighter italic leading-none">{movie?.title}</h3>
                </div>

                <div className="grid grid-cols-2 gap-6 pt-4 border-t border-white/10">
                  <div>
                    <p className="text-[9px] font-black text-white/30 uppercase tracking-widest mb-1">Rạp chiếu</p>
                    <p className="text-sm font-bold">{cinema?.name}</p>
                    <p className="text-[10px] text-white/50">{booking.schedule?.room?.name}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-black text-white/30 uppercase tracking-widest mb-1">Thời gian</p>
                    <p className="text-sm font-bold">{startAt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</p>
                    <p className="text-[10px] text-white/50">{startAt.toLocaleDateString('vi-VN')}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-black text-white/30 uppercase tracking-widest mb-1">Chỗ ngồi</p>
                    <p className="text-sm font-bold text-flame-400">{booking.tickets?.map(t => `${t.seat?.rowLabel}${t.seat?.seatNumber}`).join(', ')}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-black text-white/30 uppercase tracking-widest mb-1">Số tiền</p>
                    <p className="text-sm font-bold">{currency(booking.totalAmount)}</p>
                  </div>
                </div>

                {booking.bookingCombos?.length > 0 && (
                  <div className="pt-4 border-t border-white/10 uppercase italic">
                    <p className="text-[9px] font-black text-white/30 not-italic tracking-widest mb-1">Dịch vụ đi kèm</p>
                    <p className="text-xs font-bold">{booking.bookingCombos.map(bc => `${bc.combo?.name} (x${bc.quantity})`).join(', ')}</p>
                  </div>
                )}
              </div>

              <div className="flex flex-col items-center gap-4 bg-white p-6 rounded-[40px] shadow-2xl">
                 <img src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${code}`} className="w-40 h-40" alt="QR" />
                 <div className="text-center">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Mã lấy vé</p>
                    <p className="text-lg font-black text-ink font-mono tracking-wider">{code}</p>
                 </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 rounded-[32px] p-6 text-left border border-slate-100 flex items-center gap-6">
             <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-2xl shadow-sm border border-slate-100">📧</div>
             <div>
                <p className="text-xs font-black text-ink uppercase">Thông tin vé đã được gửi đến email</p>
                <p className="text-[10px] text-slate-400 font-bold">{booking.customer?.email || 'email của bạn'}</p>
             </div>
             <Button variant="secondary" className="ml-auto rounded-xl px-4 py-2 text-[10px]" onClick={() => window.print()}>In vé</Button>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
            <Button onClick={() => navigate('/account?tab=tickets')} className="h-14 px-10 rounded-2xl shadow-xl shadow-flame-100">Quản lý vé của tôi</Button>
            <Button variant="secondary" onClick={() => navigate('/')} className="h-14 px-10 rounded-2xl border-slate-200">Quay lại trang chủ</Button>
          </div>
        </div>
      </div>

      <div className="mt-12 text-center text-slate-400 font-medium italic text-sm">
        <p>Hẹn gặp lại bạn tại rạp chiếu phim!</p>
        <p className="mt-2 text-[10px] font-black uppercase tracking-widest not-italic">© 2026 FLAME CINEMA - TRẢI NGHIỆM ĐIỆN ẢNH ĐỈNH CAO</p>
      </div>
    </div>
  );
}
