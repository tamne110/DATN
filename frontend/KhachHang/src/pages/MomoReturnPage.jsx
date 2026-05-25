import { useEffect, useState, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { customerApi } from '../api/customerApi.js';
import { LoadingState } from '../components/shared/LoadingState.jsx';

export function MomoReturnPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  const processed = useRef(false);

  useEffect(() => {
    // MoMo sometimes sends duplicate redirects or React StrictMode might mount twice
    if (processed.current) return;
    processed.current = true;

    const query = Object.fromEntries(searchParams.entries());
    const resultCode = parseInt(query.resultCode || '-1');

    if (resultCode !== 0) {
      setError(`Thanh toán thất bại: ${query.message || 'Momo error'}`);
      setTimeout(() => navigate('/booking'), 3000);
      return;
    }

    // Call backend to verify and update booking
    customerApi.handleMomoReturn(query)
      .then(res => {
        if (res.orderId) {
          // Find booking by code to get the ID for our success page
          customerApi.getMyBookings()
            .then(bookings => {
              const b = bookings.find(item => item.code === res.orderId);
              if (b) {
                navigate(`/booking/success?bookingId=${b.id}`);
              } else {
                setError('Không tìm thấy thông tin đơn hàng vừa chọn.');
              }
            });
        } else {
          setError('Có lỗi xảy ra khi xác thực giao dịch.');
        }
      })
      .catch(err => {
        setError(err.message || 'Lỗi hệ thống khi xử lý thanh toán.');
      });
  }, [searchParams]);

  if (error) {
    return (
      <div className="h-screen flex flex-col items-center justify-center p-10 text-center space-y-6">
         <div className="w-20 h-20 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center text-4xl shadow-inner border border-rose-100">✕</div>
         <div className="space-y-2">
            <h2 className="text-2xl font-black text-ink uppercase">Thanh toán không thành công</h2>
            <p className="text-slate-400 font-medium italic">{error}</p>
         </div>
         <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest animate-pulse">Đang quay trở lại trang đặt vé...</p>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col items-center justify-center p-10 text-center space-y-10">
       <div className="relative">
          <div className="w-24 h-24 border-[6px] border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <div className="absolute inset-0 flex items-center justify-center text-3xl font-black text-[#A50064] italic">M</div>
       </div>
       <div className="space-y-3">
          <h2 className="text-3xl font-black text-ink uppercase tracking-tighter italic">Đang xác thực giao dịch MoMo</h2>
          <p className="text-emerald-600 font-black uppercase text-[10px] tracking-[0.3em] animate-pulse">Vui lòng không đóng trình duyệt</p>
       </div>
       <div className="max-w-xs mx-auto p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center gap-4 text-left">
          <div className="w-1.5 h-full bg-emerald-500 rounded-full py-6"></div>
          <p className="text-[10px] text-slate-400 font-bold leading-relaxed italics">Hệ thống đang kiểm tra kết quả thanh toán từ cổng MoMo và cập nhật vé của bạn.</p>
       </div>
    </div>
  );
}
