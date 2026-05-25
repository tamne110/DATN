import { useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { customerApi } from '../api/customerApi.js';

export function ZaloReturnPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const processed = useRef(false);

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;

    // ZaloPay return often is just a redirect to show user success.
    // We confirm by checking the latest booking status.
    const status = parseInt(searchParams.get('status') || '0');

    if (status !== 1) {
        // Not success or cancelled
    }

    // Give it a small delay for IPN to process
    setTimeout(() => {
        customerApi.getMyBookings()
            .then(bookings => {
                // Find the latest confirmed booking
                const latest = bookings.filter(b => b.status === 'CONFIRMED')
                                     .sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
                if (latest) {
                    navigate(`/booking/success?bookingId=${latest.id}`);
                } else {
                    navigate('/account');
                }
            })
            .catch(() => navigate('/account'));
    }, 2000);
  }, []);

  return (
    <div className="h-screen flex flex-col items-center justify-center p-10 text-center space-y-10">
       <div className="relative">
          <div className="w-24 h-24 border-[6px] border-[#0068FF] border-t-transparent rounded-full animate-spin"></div>
          <div className="absolute inset-0 flex items-center justify-center text-3xl font-black text-[#0068FF] italic">Z</div>
       </div>
       <div className="space-y-3">
          <h2 className="text-3xl font-black text-ink uppercase tracking-tighter italic">Đang đồng bộ giao dịch ZaloPay</h2>
          <p className="text-[#0068FF] font-black uppercase text-[10px] tracking-[0.3em] animate-pulse">Vui lòng không đóng trình duyệt</p>
       </div>
    </div>
  );
}
