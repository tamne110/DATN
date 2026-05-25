import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { customerApi } from '../api/customerApi.js';
import { Button } from '../components/shared/Button.jsx';
import { currency } from '../utils/format.js';

export function PaymentGatewayPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  
  const scheduleId = searchParams.get('scheduleId');
  const seatIds = searchParams.get('seatIds')?.split(',') || [];
  const combos = JSON.parse(decodeURIComponent(searchParams.get('combos') || '[]'));
  const totalAmount = parseInt(searchParams.get('totalAmount') || '0');
  const paymentMethod = searchParams.get('paymentMethod') || 'MOMO';

  const handlePay = async () => {
    setLoading(true);
    try {
      // Small simulated delay for realistic feel
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const result = await customerApi.mockPayment({
        scheduleId,
        seatIds,
        paymentMethod,
        combos,
        totalAmount,
      });

      if (result.bookingId) {
        navigate(`/booking/success?bookingId=${result.bookingId}`);
      } else {
        alert('Thanh toán thất bại. Vui lòng thử lại.');
      }
    } catch (err) {
      alert(err.message || 'Lỗi thanh toán.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 mt-[-80px]">
      <div className="max-w-md w-full bg-white rounded-[40px] shadow-2xl overflow-hidden border border-slate-100 flex flex-col">
        {/* Header */}
        <div className={`p-8 text-center ${paymentMethod === 'MOMO' ? 'bg-[#A50064] text-white' : 'bg-blue-600 text-white'}`}>
           <h1 className="text-2xl font-black uppercase tracking-widest">{paymentMethod}</h1>
           <p className="text-xs font-bold opacity-80 mt-1">CỔNG THANH TOÁN AN TOÀN</p>
        </div>

        <div className="p-10 space-y-8 flex-1">
           <div className="text-center space-y-2">
              <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Số tiền cần thanh toán</p>
              <p className="text-5xl font-black text-ink tracking-tighter">{currency(totalAmount)}</p>
           </div>

           <div className="bg-slate-50 rounded-3xl p-6 space-y-4 border border-slate-100">
              <div className="flex justify-between text-xs font-bold">
                 <span className="text-slate-400 uppercase">Dịch vụ</span>
                 <span className="text-ink">FLAME CINEMA TICKET</span>
              </div>
              <div className="flex justify-between text-xs font-bold">
                 <span className="text-slate-400 uppercase">Mã đơn hàng</span>
                 <span className="text-ink">#{Date.now().toString().slice(-8)}</span>
              </div>
              <div className="flex justify-between text-xs font-bold">
                 <span className="text-slate-400 uppercase">Nội dung</span>
                 <span className="text-ink">Dat ve xem phim Flame Cinema</span>
              </div>
           </div>

           {loading ? (
             <div className="py-8 space-y-4 flex flex-col items-center">
                <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-xs font-black text-emerald-600 uppercase tracking-widest animate-pulse">Đang xác thực giao dịch...</p>
             </div>
           ) : (
             <div className="space-y-4">
                <div className="flex items-center gap-4 p-4 rounded-2xl bg-emerald-50 border border-emerald-100">
                   <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center text-sm">✓</div>
                   <p className="text-xs font-bold text-emerald-700 italic">Đã kết nối an toàn với ứng dụng {paymentMethod}.</p>
                </div>
                <Button 
                  onClick={handlePay} 
                  className={`w-full h-16 rounded-[28px] text-lg font-black uppercase tracking-widest shadow-xl transition-all ${
                    paymentMethod === 'MOMO' ? 'bg-[#A50064] hover:bg-[#850054]' : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  Xác nhận thanh toán
                </Button>
                <button onClick={() => navigate(-1)} className="w-full text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-ink">Hủy giao dịch</button>
             </div>
           )}
        </div>

        <div className="p-6 bg-slate-50 border-t border-slate-100 text-center">
           <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.2em]">Được bảo mật bởi hệ thống Flame Cinema & {paymentMethod}</p>
        </div>
      </div>
    </div>
  );
}
