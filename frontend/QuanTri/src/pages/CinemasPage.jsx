import { useState } from 'react';
import { adminApi } from '../api/adminApi.js';
import { CinemaForm } from '../components/forms/CinemaForm.jsx';
import { Button } from '../components/shared/Button.jsx';
import { DataTable } from '../components/shared/DataTable.jsx';
import { LoadingState } from '../components/shared/LoadingState.jsx';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { resolveUrl } from '../utils/format.js';

export function CinemasPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCinema, setSelectedCinema] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  
  const { data, loading, refresh } = useAsyncData(() => adminApi.getCinemas({ limit: 100 }), []);
  const cinemas = data?.items || [];

  const handleAddNew = () => {
    setSelectedCinema(null);
    setIsModalOpen(true);
  };

  const handleEdit = (cinema) => {
    setSelectedCinema(cinema);
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa rạp này? Mọi dữ liệu liên quan đến phòng chiếu sẽ bị ảnh hưởng.')) return;
    try {
      await adminApi.deleteCinema(id);
      await refresh();
    } catch (err) {
      alert('Lỗi: ' + err.message);
    }
  };

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    try {
      if (selectedCinema) {
        await adminApi.updateCinema(selectedCinema.id, payload);
      } else {
        await adminApi.createCinema(payload);
      }
      setIsModalOpen(false);
      await refresh();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    { key: 'name', label: 'Hệ thống rạp', render: (row) => (
      <div className="flex items-center gap-4">
        <div className="w-16 h-12 rounded-xl overflow-hidden bg-slate-100 flex-shrink-0 shadow-sm border border-black/5">
          {row.imageUrl ? (
            <img src={resolveUrl(row.imageUrl)} className="w-full h-full object-cover" alt="" />
          ) : (
            <div className={`w-full h-full flex items-center justify-center font-black text-white ${row.isActive ? 'bg-gradient-to-br from-flame-500 to-flame-700' : 'bg-slate-400'}`}>
              {row.name.charAt(0)}
            </div>
          )}
        </div>
        <div>
          <p className="font-black text-ink uppercase tracking-tight text-sm">{row.name}</p>
          <p className="text-[10px] font-bold text-slate-400 font-mono tracking-tighter">{row.code}</p>
        </div>
      </div>
    ) },
    { key: 'addressLine', label: 'Địa chỉ vận hành', render: (row) => (
      <div className="max-w-[300px]">
        <p className="text-sm font-bold text-slate-700 truncate">{row.addressLine}</p>
        <p className="text-xs text-slate-400 italic">
          {row.ward && `${row.ward}, `}{row.district && `${row.district}, `}{row.city}
        </p>
      </div>
    ) },
    { key: 'stats', label: 'Cơ sở vật chất', render: (row) => (
      <div className="flex gap-4">
        <div className="text-center">
          <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Phòng</p>
          <p className="text-sm font-black text-ink">{row.rooms?.length || 0}</p>
        </div>
        <div className="text-center border-l border-slate-100 pl-4">
          <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Holine</p>
          <p className="text-sm font-bold text-flame-600 font-mono">{row.phoneNumber || 'N/A'}</p>
        </div>
      </div>
    ) },
    { key: 'status', label: 'Trạng thái', render: (row) => (
      <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${row.isActive ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-slate-100 text-slate-500 border border-slate-200'}`}>
        {row.isActive ? 'Hoạt động' : 'Tạm dừng'}
      </span>
    ) },
    { key: 'action', label: 'Quản trị', render: (row) => (
      <div className="flex gap-2">
        <button 
          onClick={() => handleEdit(row)}
          className="p-2 rounded-xl bg-slate-50 text-slate-400 hover:bg-flame-50 hover:text-flame-600 transition shadow-sm"
          title="Chỉnh sửa"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
        </button>
        <button 
          onClick={() => handleDelete(row.id)}
          className="p-2 rounded-xl bg-slate-50 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition shadow-sm"
          title="Xóa"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
        </button>
      </div>
    ) },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-3xl font-black text-ink uppercase tracking-tight">Hệ thống rạp chiếu</h2>
          <p className="text-sm font-medium text-slate-500 italic">Quản lý mạng lưới rạp chiếu, địa chỉ và thông số liên lạc trên toàn quốc.</p>
        </div>
        <Button onClick={handleAddNew} className="!rounded-2xl px-8 font-black uppercase tracking-widest shadow-xl shadow-flame-100 py-4 active:scale-95 transition-transform">
          Thiết lập rạp mới
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        <div className="lg:col-span-3">
          {loading ? (
            <LoadingState />
          ) : (
            <div className="panel p-0 overflow-hidden border-none shadow-2xl bg-white/80 backdrop-blur-md">
              <DataTable 
                columns={columns} 
                rows={cinemas} 
                emptyTitle="Chưa có rạp chiếu" 
                emptyDescription="Hãy bắt đầu xây dựng rạp chiếu phim đầu tiên của bạn." 
              />
            </div>
          )}
        </div>

        <div className="lg:col-span-1 space-y-6">
          <div className="panel p-8 rounded-[40px] border-none shadow-xl bg-ink text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-flame-500/20 blur-3xl rounded-full"></div>
            <h4 className="text-xs font-black uppercase tracking-[0.2em] text-flame-400 mb-6">Thống kê nhanh</h4>
            <div className="space-y-6">
               <div className="flex items-center justify-between">
                  <div>
                    <p className="text-2xl font-black">{cinemas.length}</p>
                    <p className="text-[10px] text-white/50 uppercase font-bold tracking-widest">Tổng cụm rạp</p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-flame-500">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                  </div>
               </div>
               <div className="flex items-center justify-between">
                  <div>
                    <p className="text-2xl font-black text-emerald-400">{cinemas.filter(c => c.isActive).length}</p>
                    <p className="text-[10px] text-white/50 uppercase font-bold tracking-widest">Đang hoạt động</p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-emerald-500">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </div>
               </div>
            </div>
          </div>

          <div className="panel p-8 rounded-[40px] border-none shadow-xl bg-white border border-slate-100 italic">
            <h5 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-4">Lưu ý quản trị</h5>
            <p className="text-xs text-slate-500 leading-relaxed">
              Việc vô hiệu hóa một cụm rạp sẽ làm ẩn cụm rạp đó khỏi danh sách chọn của Khách hàng, nhưng không làm mất lịch chiếu đã tạo.
            </p>
          </div>
        </div>
      </div>

      {/* Modal Form */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
          <div className="panel w-full max-w-2xl max-h-[90vh] overflow-y-auto p-10 rounded-[48px] relative z-10 border-none shadow-[0_40px_100px_rgba(0,0,0,0.3)] animate-in zoom-in-95 duration-300 custom-scrollbar bg-white">
             <div className="flex items-center justify-between mb-8">
                <div>
                   <p className="text-[10px] font-black uppercase tracking-[0.4em] text-flame-600 block mb-1">Cấu hình rạp</p>
                   <h2 className="text-3xl font-black text-ink tracking-tighter uppercase">{selectedCinema ? 'Cập nhật rạp' : 'Thiết lập rạp mới'}</h2>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition flex items-center justify-center">
                   <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
             </div>
             <CinemaForm initialValues={selectedCinema} onSubmit={handleSubmit} submitting={submitting} />
          </div>
        </div>
      )}
    </div>
  );
}
