import { useEffect, useMemo, useState } from 'react';
import { adminApi } from '../api/adminApi.js';
import { ScheduleForm } from '../components/forms/ScheduleForm.jsx';
import { Button } from '../components/shared/Button.jsx';
import { DataTable } from '../components/shared/DataTable.jsx';
import { LoadingState } from '../components/shared/LoadingState.jsx';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { currency, dateTime, resolveUrl } from '../utils/format.js';

export function SchedulesPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  const [filterCinemaId, setFilterCinemaId] = useState('');
  const [filterMovieId, setFilterMovieId] = useState('');
  const [filterDate, setFilterDate] = useState(new Date().toISOString().split('T')[0]);

  const cinemasState = useAsyncData(() => adminApi.getCinemas({ limit: 100 }), []);
  const moviesState = useAsyncData(() => adminApi.getMovies({ limit: 100 }), []);
  
  const cinemas = Array.isArray(cinemasState.data) ? cinemasState.data : (cinemasState.data?.items || []);
  const movies = Array.isArray(moviesState.data) ? moviesState.data : (moviesState.data?.items || []);

  const { 
    data: schedules = [], 
    loading, 
    refresh 
  } = useAsyncData(
    () => adminApi.getSchedules({ 
      cinemaId: filterCinemaId, 
      movieId: filterMovieId, 
      date: filterDate 
    }), 
    [filterCinemaId, filterMovieId, filterDate]
  );

  const handleCreate = () => {
    setSelectedSchedule(null);
    setIsModalOpen(true);
  };

  const handleCancel = async (id) => {
    if (confirm('Bạn có chắc chắn muốn hủy lịch chiếu này? Khách hàng sẽ không thể đặt vé nữa.')) {
      try {
        await adminApi.cancelSchedule(id);
        refresh();
      } catch (err) {
        alert(err.message);
      }
    }
  };

  const stats = useMemo(() => {
    const list = schedules || [];
    const active = list.filter(s => s.status === 'SCHEDULED');
    return {
      total: list.length,
      active: active.length,
      cancelled: list.filter(s => s.status === 'CANCELLED').length,
    };
  }, [schedules]);

  const columns = [
    { 
      key: 'movie', 
      label: 'Phim & Công nghệ', 
      render: (row) => (
        <div className="flex items-center gap-4">
          <div className="w-12 h-16 rounded-xl overflow-hidden bg-slate-100 flex-shrink-0 border border-slate-200">
            {row.movie?.posterUrl ? (
              <img src={resolveUrl(row.movie.posterUrl)} className="w-full h-full object-cover" alt={row.movie.title} />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[10px] font-black text-slate-400 uppercase">No Poster</div>
            )}
          </div>
          <div>
            <p className="font-black text-ink uppercase tracking-tight text-sm leading-tight mb-1">{row.movie?.title || '-'}</p>
            <div className="flex gap-2">
               <span className={`text-[9px] font-black px-2 py-0.5 rounded-md border ${
                 row.room?.roomType === 'IMAX' ? 'bg-indigo-50 text-indigo-600 border-indigo-200' :
                 row.room?.roomType === 'FOUR_DX' ? 'bg-purple-50 text-purple-600 border-purple-200' :
                 'bg-slate-50 text-slate-500 border-slate-200'
               }`}>
                 {row.room?.roomType}
               </span>
               <span className="text-[9px] font-bold text-slate-400 italic">{row.movie?.durationMinutes} phút</span>
            </div>
          </div>
        </div>
      ) 
    },
    { 
      key: 'room', 
      label: 'Rạp & Phòng chiếu', 
      render: (row) => (
        <div className="space-y-1">
          <p className="font-bold text-ink text-sm">{row.room?.cinema?.name}</p>
          <div className="flex items-center gap-2">
             <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
             <p className="text-xs font-black text-slate-500 uppercase tracking-widest">{row.room?.name}</p>
          </div>
        </div>
      )
    },
    { 
      key: 'timing', 
      label: 'Khung giờ chiếu', 
      render: (row) => (
        <div className="flex items-center gap-4">
           <div className="text-center group">
              <p className="text-[10px] font-black text-slate-400 uppercase mb-1 group-hover:text-flame-500 transition-colors">Bắt đầu</p>
              <p className="text-sm font-black text-ink font-mono">{new Date(row.startAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</p>
           </div>
           <div className="w-8 h-px bg-slate-200" />
           <div className="text-center">
              <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Kết thúc</p>
              <p className="text-sm font-black text-slate-500 font-mono">{new Date(row.endAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</p>
           </div>
           <div className="pl-4 border-l border-slate-100 italic">
              <p className="text-[9px] font-bold text-slate-400 uppercase leading-none mb-1">Dọn dẹp xong</p>
              <p className="text-[11px] font-bold text-emerald-600">{new Date(row.cleanupEndsAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</p>
           </div>
        </div>
      )
    },
    { 
      key: 'basePrice', 
      label: 'Giá vé gốc', 
      render: (row) => (
        <div className="space-y-0.5">
           <p className="font-black text-ink">{currency(row.basePrice)}</p>
           <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">VND / GHẾ THƯỜNG</p>
        </div>
      )
    },
    { 
      key: 'status', 
      label: 'Trạng thái', 
      render: (row) => (
        <span className={`status-badge ${
          row.status === 'SCHEDULED' ? 'bg-emerald-100 text-emerald-700' :
          row.status === 'CANCELLED' ? 'bg-rose-100 text-rose-700' :
          row.status === 'COMPLETED' ? 'bg-slate-100 text-slate-600' :
          'bg-slate-100 text-slate-600'
        }`}>
          {row.status === 'SCHEDULED' ? 'Đang mở' :
           row.status === 'CANCELLED' ? 'Đã hủy' :
           row.status === 'COMPLETED' ? 'Đã chiếu' : row.status}
        </span>
      ) 
    },
    { 
      key: 'action', 
      label: '', 
      render: (row) => (
        <div className="flex justify-end gap-2">
          {row.status === 'SCHEDULED' && (
            <Button variant="ghost" onClick={() => handleCancel(row.id)} className="!text-rose-500 hover:!bg-rose-50 !px-3 font-black text-[10px] uppercase">
              Hủy lịch
            </Button>
          )}
        </div>
      ) 
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-ink uppercase tracking-tight mb-2">Quản lý Lịch chiếu</h1>
          <p className="text-slate-500 font-medium">Theo dõi và điều phối suất chiếu trên toàn hệ thống rạp.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={handleCreate} className="px-8 !rounded-2xl font-black uppercase tracking-widest shadow-[0_15px_30px_rgba(255,61,0,0.2)]">
            Tạo suất chiếu mới
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-8 rounded-[40px] bg-white border border-slate-100 shadow-sm space-y-2">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Tổng suất chiếu ({filterDate})</p>
          <div className="flex items-end gap-3">
            <span className="text-4xl font-black text-ink">{stats.total}</span>
            <span className="text-xs font-bold text-slate-400 pb-1 mb-1 border-b border-slate-100">CA CHIẾU</span>
          </div>
        </div>
        <div className="p-8 rounded-[40px] bg-emerald-50 border border-emerald-100 space-y-2">
          <p className="text-[10px] font-black text-emerald-600/60 uppercase tracking-[0.2em]">Đang mở bán</p>
          <div className="flex items-end gap-3">
            <span className="text-4xl font-black text-emerald-600">{stats.active}</span>
            <span className="text-xs font-bold text-emerald-600/40 pb-1 mb-1 border-b border-emerald-100 uppercase">Active</span>
          </div>
        </div>
        <div className="p-8 rounded-[40px] bg-rose-50 border border-rose-100 space-y-2">
          <p className="text-[10px] font-black text-rose-600/60 uppercase tracking-[0.2em]">Đã hủy bỏ</p>
          <div className="flex items-end gap-3">
            <span className="text-4xl font-black text-rose-600">{stats.cancelled}</span>
            <span className="text-xs font-bold text-rose-600/40 pb-1 mb-1 border-b border-rose-100 uppercase">Cancelled</span>
          </div>
        </div>
      </div>

      <div className="p-6 rounded-[48px] bg-slate-50 border border-slate-100 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-3 bg-white px-5 py-2.5 rounded-3xl border border-slate-200">
          <span className="text-[10px] font-black text-slate-400 uppercase">Rạp</span>
          <select 
            className="text-xs font-black text-ink focus:outline-none bg-transparent min-w-[150px]"
            value={filterCinemaId}
            onChange={(e) => setFilterCinemaId(e.target.value)}
          >
            <option value="">Tất cả rạp</option>
            {cinemas.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        <div className="flex items-center gap-3 bg-white px-5 py-2.5 rounded-3xl border border-slate-200">
          <span className="text-[10px] font-black text-slate-400 uppercase">Phim</span>
          <select 
            className="text-xs font-black text-ink focus:outline-none bg-transparent min-w-[150px]"
            value={filterMovieId}
            onChange={(e) => setFilterMovieId(e.target.value)}
          >
            <option value="">Tất cả phim</option>
            {movies.map(m => <option key={m.id} value={m.id}>{m.title}</option>)}
          </select>
        </div>

        <div className="flex items-center gap-3 bg-white px-5 py-2.5 rounded-3xl border border-slate-200">
          <span className="text-[10px] font-black text-slate-400 uppercase">Ngày</span>
          <input 
            type="date" 
            className="text-xs font-black text-ink focus:outline-none bg-transparent"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-[56px] border border-slate-100 shadow-xl overflow-hidden p-6 md:p-10">
        {loading ? <LoadingState /> : (
          <DataTable 
            columns={columns} 
            rows={schedules} 
            emptyTitle="Không có lịch chiếu"
            emptyDescription="Hãy thử điều chỉnh bộ lọc hoặc tạo suất chiếu mới cho ngày này."
          />
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-ink/40 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-5xl max-h-[90vh] overflow-y-auto rounded-[64px] shadow-2xl p-10 relative custom-scrollbar animate-in zoom-in-95 duration-500">
            <button 
              onClick={() => setIsModalOpen(false)}
              className="absolute top-8 right-8 w-12 h-12 flex items-center justify-center rounded-full bg-slate-50 text-slate-400 hover:text-ink hover:bg-slate-100 transition-all"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
            
            <div className="mb-10">
              <h2 className="text-3xl font-black text-ink uppercase tracking-tight mb-2">
                Thiết lập suất chiếu
              </h2>
              <p className="text-slate-500 font-medium italic">Hệ thống sẽ tự động tính toán thời lượng và kiểm tra xung đột phòng.</p>
            </div>

            <ScheduleForm 
              movies={movies}
              cinemas={cinemas}
              onSubmit={async (payload) => {
                setIsSubmitting(true);
                try {
                  const result = await adminApi.createBatchSchedules(payload);
                  // Chỉ đóng modal nếu tạo được ít nhất 1 suất
                  if (result?.created > 0) {
                    alert(`✅ Đã tạo thành công ${result.created} suất chiếu!${result.skipped > 0 ? `\n⚠️ ${result.skipped} suất bị bỏ qua do xung đột.` : ''}`);
                    setIsModalOpen(false);
                    refresh();
                  }
                  return result;
                } catch (err) {
                  throw err;
                } finally {
                  setIsSubmitting(false);
                }
              }}
              submitting={isSubmitting}
            />
          </div>
        </div>
      )}
    </div>
  );
}
