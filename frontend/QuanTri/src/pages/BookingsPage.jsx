import { useState } from 'react';
import { adminApi } from '../api/adminApi.js';
import { LoadingState } from '../components/shared/LoadingState.jsx';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { currency, toVNTime } from '../utils/format.js';
import { DataTable } from '../components/shared/DataTable.jsx';

export function BookingsPage() {
  const [filters, setFilters] = useState({ keyword: '', status: '', date: '' });
  const { data, loading, refresh } = useAsyncData(() => adminApi.getBookings({ ...filters, limit: 100 }), [filters]);
  const bookings = data?.items || [];

  const handleMarkAsUsed = async (id) => {
    if (!window.confirm('Xác nhận vé này đã được sử dụng?')) return;
    try {
      await adminApi.markBookingAsUsed(id);
      await refresh();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn hủy vé này? Tiền sẽ được hoàn trả theo chính sách (nếu có).')) return;
    try {
      await adminApi.cancelBooking(id);
      await refresh();
    } catch (err) {
      alert(err.message);
    }
  };

  const columns = [
    { key: 'code', label: 'Mã đặt vé', render: (row) => (
      <div>
        <p className="font-mono font-black text-flame-600 text-sm">{row.code}</p>
        <p className="text-[10px] text-slate-400 font-bold">{new Date(row.createdAt).toLocaleDateString('vi-VN')} {new Date(row.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</p>
      </div>
    ) },
    { key: 'customer', label: 'Khách hàng', render: (row) => (
      <div>
        <p className="text-sm font-black text-ink uppercase tracking-tight">{row.customer?.name || 'Khách vãng lai'}</p>
        <p className="text-xs text-slate-500 font-medium">{row.customer?.email || 'N/A'}</p>
      </div>
    ) },
    { key: 'movie', label: 'Phim & Suất chiếu', render: (row) => (
      <div className="max-w-[200px]">
        <p className="text-sm font-black text-ink uppercase truncate">{row.schedule?.movie?.title}</p>
        <p className="text-[10px] text-slate-400 font-bold uppercase italic">
          {new Date(row.schedule?.startAt).toLocaleDateString('vi-VN')} • {toVNTime(row.schedule?.startAt)}
        </p>
      </div>
    ) },
    { key: 'details', label: 'Chi tiết', render: (row) => (
      <div>
        <p className="text-xs font-black text-slate-600">Ghế: {row.tickets?.map(t => `${t.seat?.rowLabel}${t.seat?.columnNumber}`).join(', ')}</p>
        {row.bookingCombos?.length > 0 && (
          <p className="text-[10px] text-flame-700 font-bold">Combo: {row.bookingCombos?.length} phần</p>
        )}
      </div>
    ) },
    { key: 'amount', label: 'Thanh toán', render: (row) => (
      <div className="text-right">
        <p className="text-sm font-black text-ink">{currency(row.totalAmount)}</p>
        <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md ${row.paymentStatus === 'PAID' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
          {row.paymentStatus}
        </span>
      </div>
    ) },
    { key: 'status', label: 'Trạng thái', render: (row) => {
      const statusStyles = {
        CONFIRMED: 'bg-emerald-50 text-emerald-600 border-emerald-100',
        PENDING: 'bg-amber-50 text-amber-600 border-amber-100',
        CANCELLED: 'bg-rose-50 text-rose-600 border-rose-100',
        EXPIRED: 'bg-slate-50 text-slate-400 border-slate-100',
        REFUNDED: 'bg-slate-50 text-slate-400 border-slate-100',
      };
      
      const isUsed = row.tickets?.some(t => t.status === 'CHECKED_IN');
      const isExpired = row.status === 'CONFIRMED' && !isUsed && new Date(row.schedule?.startAt) < new Date();

      return (
        <div className="flex flex-col items-start gap-1">
          <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${isUsed ? 'bg-blue-50 text-blue-600 border-blue-100' : statusStyles[row.status]}`}>
            {isUsed ? 'Đã soát vé' : row.status === 'CONFIRMED' ? 'Chưa dùng' : row.status === 'PENDING' ? 'Chờ TT' : row.status === 'CANCELLED' ? 'Đã hủy' : 'Hết hạn'}
          </span>
          {isExpired && <span className="text-[9px] font-black text-rose-500 uppercase italic">⚠️ Đã quá giờ</span>}
        </div>
      );
    } },
    { key: 'action', label: 'Quản trị', render: (row) => {
      const isUsed = row.tickets?.some(t => t.status === 'CHECKED_IN');
      return (
        <div className="flex gap-2">
          {row.status === 'CONFIRMED' && !isUsed && (
            <>
              <button 
                onClick={() => handleMarkAsUsed(row.id)}
                className="px-3 py-1.5 rounded-xl bg-emerald-500 text-white text-[10px] font-black uppercase tracking-widest hover:bg-emerald-600 transition shadow-lg shadow-emerald-100"
              >
                Soát vé
              </button>
              <button 
                onClick={() => handleCancel(row.id)}
                className="p-1.5 rounded-xl bg-slate-50 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                title="Hủy vé"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </>
          )}
        </div>
      );
    } },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-3xl font-black text-ink uppercase tracking-tight">Quản lý Đặt vé & Soát vé</h2>
          <p className="text-sm font-medium text-slate-500 italic">Theo dõi danh sách khách hàng đặt vé, thực hiện soát vé tại quầy và quản lý trạng thái vé.</p>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
         {[
           { label: 'Tổng đơn hàng', value: bookings.length, color: 'text-ink', icon: '🎟️' },
           { label: 'Vé chưa dùng', value: bookings.filter(b => b.status === 'CONFIRMED' && !b.tickets?.some(t => t.status === 'CHECKED_IN')).length, color: 'text-emerald-500', icon: '⏳' },
           { label: 'Vé đã sử dụng', value: bookings.filter(b => b.tickets?.some(t => t.status === 'CHECKED_IN')).length, color: 'text-blue-600', icon: '✅' },
           { label: 'Vé đã hủy', value: bookings.filter(b => b.status === 'CANCELLED').length, color: 'text-rose-500', icon: '❌' },
         ].map((stat, i) => (
           <div key={i} className="panel p-6 bg-white border border-slate-100 flex items-center justify-between shadow-sm rounded-3xl">
              <div>
                 <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest block mb-1">{stat.label}</p>
                 <p className={`text-2xl font-black ${stat.color}`}>{stat.value}</p>
              </div>
              <span className="text-2xl opacity-60">{stat.icon}</span>
           </div>
         ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 p-6 bg-slate-50/50 rounded-[32px] border border-slate-100 backdrop-blur-md">
         <div className="flex-1 min-w-[250px] relative">
            <input 
              type="text" 
              placeholder="Tìm kiếm theo mã vé, tên khách, email..." 
              value={filters.keyword}
              onChange={(e) => setFilters(prev => ({ ...prev, keyword: e.target.value }))}
              className="w-full h-12 bg-white rounded-xl border border-slate-200 px-10 text-sm font-bold focus:ring-2 focus:ring-flame-500 outline-none"
            />
            <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
         </div>
         <input 
            type="date"
            value={filters.date}
            onChange={(e) => setFilters(prev => ({ ...prev, date: e.target.value }))}
            className="h-12 bg-white rounded-xl border border-slate-200 px-4 text-xs font-black uppercase outline-none focus:ring-2 focus:ring-flame-500 cursor-pointer"
         />
         <select 
            value={filters.status} 
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
            className="h-12 bg-white rounded-xl border border-slate-200 px-4 text-xs font-black uppercase outline-none focus:ring-2 focus:ring-flame-500 cursor-pointer"
         >
            <option value="">Tất cả trạng thái</option>
            <option value="CONFIRMED">Chưa sử dụng</option>
            <option value="USED">Đã sử dụng</option>
            <option value="CANCELLED">Đã hủy</option>
         </select>
         <button onClick={() => setFilters({ keyword: '', status: '', date: '' })} className="h-12 px-5 text-slate-400 hover:text-flame-600 text-[10px] font-black uppercase tracking-widest transition-colors">Đặt lại</button>
      </div>

      <div>
        {loading ? (
          <LoadingState />
        ) : (
          <div className="panel p-0 overflow-hidden border-none shadow-2xl bg-white/80 backdrop-blur-md rounded-[40px]">
            <DataTable 
              columns={columns} 
              rows={bookings} 
              emptyTitle="Chưa có dữ liệu đặt vé" 
              emptyDescription="Kết quả tìm kiếm không phù hợp hoặc hệ thống chưa ghi nhận đơn hàng nào." 
            />
          </div>
        )}
      </div>
    </div>
  );
}
