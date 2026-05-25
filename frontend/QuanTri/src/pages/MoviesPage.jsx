import { useState } from 'react';
import { adminApi } from '../api/adminApi.js';
import { MovieForm } from '../components/forms/MovieForm.jsx';
import { DataTable } from '../components/shared/DataTable.jsx';
import { LoadingState } from '../components/shared/LoadingState.jsx';
import { Button } from '../components/shared/Button.jsx';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { shortDate, resolveUrl } from '../utils/format.js';

export function MoviesPage() {
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { data, loading, error, refresh } = useAsyncData(() => adminApi.getMovies({ limit: 100 }), []);

  const movies = data?.items || [];

  const handleEdit = (movie) => {
    setSelectedMovie(movie);
    setIsFormOpen(true);
  };

  const handleAddNew = () => {
    setSelectedMovie(null);
    setIsFormOpen(true);
  };

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    try {
      if (selectedMovie?.id) {
        await adminApi.updateMovie(selectedMovie.id, payload);
      } else {
        await adminApi.createMovie(payload);
      }
      setIsFormOpen(false);
      setSelectedMovie(null);
      await refresh();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (movieId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa phim này?')) return;
    try {
      await adminApi.deleteMovie(movieId);
      await refresh();
    } catch (err) {
      alert(err.message);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'NOW_SHOWING': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'UPCOMING': return 'bg-flame-50 text-flame-700 border-flame-100';
      case 'ENDED': return 'bg-slate-100 text-slate-600 border-slate-200';
      default: return 'bg-slate-50 text-slate-500 border-slate-100';
    }
  };

  const columns = [
    { key: 'poster', label: 'Poster', render: (row) => (
      <div className="w-12 h-16 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shadow-sm">
        {row.posterUrl ? (
          <img src={resolveUrl(row.posterUrl)} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-400">N/A</div>
        )}
      </div>
    )},
    { key: 'title', label: 'Thông tin phim', render: (row) => (
      <div className="max-w-md">
        <p className="font-black text-ink uppercase tracking-tight text-base leading-tight">{row.title}</p>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">{row.code || 'NO-CODE'}</span>
          <span className="w-1 h-1 rounded-full bg-slate-200"></span>
          <span className="text-[11px] font-bold text-flame-600 uppercase">{row.ageRating || 'P'}</span>
          {row.director && (
            <>
              <span className="w-1 h-1 rounded-full bg-slate-200"></span>
              <span className="text-[11px] font-bold text-slate-500 italic decoration-slate-300 underline underline-offset-2">ĐD: {row.director}</span>
            </>
          )}
        </div>
      </div>
    ) },
    { key: 'status', label: 'Trạng thái', render: (row) => (
      <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${getStatusColor(row.status)}`}>
        {row.status === 'NOW_SHOWING' ? 'Đang chiếu' : row.status === 'UPCOMING' ? 'Sắp chiếu' : row.status === 'ENDED' ? 'Kết thúc' : row.status}
      </span>
    ) },
    { key: 'details', label: 'Chi tiết', render: (row) => (
      <div className="text-[12px] space-y-0.5">
        <p className="text-slate-600 font-medium">Thời lượng: <span className="font-bold text-ink">{row.durationMinutes} phút</span></p>
        <p className="text-slate-500 italic">Khởi chiếu: {shortDate(row.releaseDate)}</p>
      </div>
    ) },
    { key: 'action', label: 'Thao tác', render: (row) => (
      <div className="flex gap-2">
        <button 
          onClick={() => handleEdit(row)}
          className="p-2 rounded-xl bg-slate-50 text-slate-600 hover:bg-flame-50 hover:text-flame-600 transition shadow-sm"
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
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-3xl font-black text-ink uppercase tracking-tight">Quản lý kho phim</h2>
          <p className="text-sm font-medium text-slate-500 italic">Thêm, chỉnh sửa và điều phối trạng thái hiển thị phim trên toàn hệ thống.</p>
        </div>
        <Button onClick={handleAddNew} className="!rounded-2xl px-8 font-black uppercase tracking-widest shadow-xl shadow-flame-100 py-4 active:scale-95 transition-transform">
          Thêm phim mới
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {loading ? (
            <LoadingState />
          ) : (
            <div className="panel p-0 overflow-hidden border-none shadow-2xl">
              <DataTable 
                columns={columns} 
                rows={movies} 
                emptyTitle="Kho phim đang trống" 
                emptyDescription="Bắt đầu thêm những bộ phim bom tấn đầu tiên của bạn ngay hôm nay." 
              />
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="panel p-8 rounded-[40px] bg-ink text-white relative overflow-hidden shadow-2xl border-none">
            <div className="absolute top-0 right-0 w-32 h-32 bg-flame-500/20 blur-3xl rounded-full"></div>
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-flame-400 relative z-10 block mb-4">Hướng dẫn vận hành</p>
            <div className="space-y-4 relative z-10">
              <div className="flex gap-3">
                <div className="w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0 text-xs font-black">1</div>
                <p className="text-xs text-white/70 leading-relaxed">Phim có trạng thái <span className="text-emerald-400 font-bold">NOW_SHOWING</span> sẽ xuất hiện ngay lập tức trên App Khách hàng.</p>
              </div>
              <div className="flex gap-3">
                <div className="w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0 text-xs font-black">2</div>
                <p className="text-xs text-white/70 leading-relaxed">Trường <span className="text-flame-400 font-bold italic">Thời lượng</span> cực kỳ quan trọng để hệ thống tự động tính toán lịch chiếu chồng chéo.</p>
              </div>
              <div className="flex gap-3">
                <div className="w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0 text-xs font-black">3</div>
                <p className="text-xs text-white/70 leading-relaxed">Nên để Poster ở tỷ lệ <span className="font-bold">2:3</span> (VD: 600x900px) để hiển thị đẹp nhất trên di động.</p>
              </div>
            </div>
          </div>

          <div className="panel p-8 rounded-[40px] border-none shadow-xl bg-gradient-to-br from-white to-slate-50">
             <div className="flex items-center justify-between mb-6">
                <h3 className="font-black text-ink uppercase tracking-tight">Thống kê kho</h3>
                <span className="w-10 h-10 rounded-2xl bg-flame-100 text-flame-600 flex items-center justify-center">
                   <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                </span>
             </div>
             <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-3xl bg-white border border-slate-100 shadow-sm">
                   <p className="text-[10px] uppercase font-black text-slate-400 tracking-widest">Tổng phim</p>
                   <p className="text-2xl font-black text-ink mt-1">{movies.length}</p>
                </div>
                <div className="p-4 rounded-3xl bg-white border border-slate-100 shadow-sm">
                   <p className="text-[10px] uppercase font-black text-emerald-500 tracking-widest">Đang chiếu</p>
                   <p className="text-2xl font-black text-ink mt-1">{movies.filter(m => m.status === 'NOW_SHOWING').length}</p>
                </div>
             </div>
          </div>
        </div>
      </div>

      {/* Modal Form - Nổi bật và tập trung */}
      {isFormOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink/60 backdrop-blur-sm" onClick={() => setIsFormOpen(false)}></div>
          <div className="panel w-full max-w-4xl max-h-[90vh] overflow-y-auto p-10 rounded-[48px] relative z-10 border-none shadow-[0_40px_100px_rgba(0,0,0,0.3)] animate-in zoom-in-95 duration-300">
            <div className="flex items-center justify-between mb-8">
               <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.4em] text-flame-600 block mb-1">Cấu hình dữ liệu</p>
                  <h2 className="text-3xl font-black text-ink tracking-tighter uppercase">{selectedMovie ? 'Cập nhật phim' : 'Thêm phim mới'}</h2>
               </div>
               <button onClick={() => setIsFormOpen(false)} className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition flex items-center justify-center">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
               </button>
            </div>
            <MovieForm initialValues={selectedMovie} onSubmit={handleSubmit} submitting={submitting} />
          </div>
        </div>
      )}
    </div>
  );
}
