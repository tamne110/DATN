import { useParams, useNavigate } from 'react-router-dom';
import { useState, useMemo } from 'react';
import { customerApi } from '../api/customerApi.js';
import { MovieCard } from '../components/booking/MovieCard.jsx';
import { LoadingState } from '../components/shared/LoadingState.jsx';
import { EmptyState } from '../components/shared/EmptyState.jsx';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { resolveUrl } from '../utils/format.js';
import { Button } from '../components/shared/Button.jsx';

export function CinemaMoviesPage() {
  const { cinemaId } = useParams();
  const navigate = useNavigate();
  const [filter, setFilter] = useState('NOW_SHOWING');

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 4; // 2 rows of 2 columns

  const cinemaState = useAsyncData(() => customerApi.getCinemaById(cinemaId), [cinemaId]);
  
  // Fetch cinema-specific movies (usually Now Showing)
  const cinemaMoviesState = useAsyncData(() => customerApi.getCinemaMovies(cinemaId), [cinemaId]);
  
  // Fetch global movies for "Upcoming" fallback
  const allMoviesState = useAsyncData(() => customerApi.getMovies(), []);

  const cinema = cinemaState.data;
  
  const filteredMovies = useMemo(() => {
    if (filter === 'NOW_SHOWING') {
      return (cinemaMoviesState.data || []).filter(m => m.status === 'NOW_SHOWING');
    } else {
      return (allMoviesState.data || []).filter(m => m.status === 'UPCOMING');
    }
  }, [filter, cinemaMoviesState.data, allMoviesState.data]);

  // Reset page when filter changes
  useMemo(() => {
    setCurrentPage(1);
  }, [filter]);

  const totalPages = Math.ceil(filteredMovies.length / itemsPerPage);
  const paginatedMovies = filteredMovies.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const isLoading = cinemaState.loading || (filter === 'NOW_SHOWING' ? cinemaMoviesState.loading : allMoviesState.loading);

  if (isLoading) return <div className="p-12"><LoadingState /></div>;
  if (!cinema) return <div className="p-12"><EmptyState title="Không tìm thấy rạp" description="Rạp phim này có thể đã ngừng hoạt động hoặc không tồn tại." /></div>;

  return (
    <div className="min-h-screen bg-[#FDFDFD] -mt-8 -mx-4 md:-mx-8 lg:-mx-12">
      {/* Immersive Cinema Hero */}
      <div className="relative h-[450px] md:h-[550px] overflow-hidden group">
        <div className="absolute inset-0 bg-slate-900 overflow-hidden">
          <img 
            src={resolveUrl(cinema.imageUrl) || `https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=2070&auto=format&fit=crop`} 
            className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105 opacity-60 mix-blend-overlay" 
            alt={cinema.name} 
          />
        </div>
        
        {/* Gradient Overlays */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#FDFDFD] via-transparent to-transparent z-10"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-ink/80 via-ink/40 to-transparent z-10"></div>

        <div className="absolute inset-0 flex items-end z-20">
          <div className="container mx-auto px-6 pb-16 md:pb-24">
            <div className="space-y-6 max-w-4xl animate-in fade-in slide-in-from-left-8 duration-700">
              <div className="flex items-center gap-3">
                <span className="px-4 py-1.5 bg-flame-600 text-white text-[10px] uppercase font-black rounded-full tracking-[0.25em] shadow-xl shadow-flame-500/30">
                  {cinema.city || 'Cinema'}
                </span>
                <div className="h-[1px] w-12 bg-white/20"></div>
                <span className="text-white/60 text-[10px] uppercase font-black tracking-widest">
                  Premium Experience
                </span>
              </div>
              
              <h1 className="text-5xl md:text-8xl font-black text-white tracking-tighter uppercase italic leading-none drop-shadow-2xl">
                {cinema.name}
              </h1>
              
              <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
                <p className="text-white/80 font-medium md:text-lg flex items-center gap-3">
                  <span className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/10">
                    <svg className="w-5 h-5 text-flame-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path></svg>
                  </span>
                  {cinema.addressLine}
                </p>
                
                <div className="flex items-center gap-4">
                   <div className="h-10 w-[1px] bg-white/10 hidden md:block"></div>
                   <div className="flex -space-x-3">
                      {[1,2,3,4].map(i => (
                         <div key={i} className="w-10 h-10 rounded-full border-2 border-slate-900 overflow-hidden bg-slate-800">
                            <img src={`https://i.pravatar.cc/100?img=${i+10}`} alt="avatar" />
                         </div>
                      ))}
                      <div className="w-10 h-10 rounded-full border-2 border-slate-900 bg-flame-600 flex items-center justify-center text-[10px] font-black text-white">
                         1k+
                      </div>
                   </div>
                   <p className="text-white/40 text-[10px] font-black uppercase tracking-widest">Đang xem lịch chiếu</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 -mt-10 relative z-30 pb-24">
        <div className="grid gap-12 lg:grid-cols-[1fr_350px]">
          {/* Main Content: Movies Grid */}
          <div className="space-y-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-slate-100">
              <div className="space-y-1">
                <h2 className="text-3xl font-black text-ink uppercase italic tracking-tighter flex items-center gap-4">
                  {filter === 'NOW_SHOWING' ? 'Phim đang chiếu' : 'Phim sắp ra mắt'}
                  <span className="text-sm font-black text-flame-500 py-1 px-3 bg-flame-50 rounded-lg not-italic tracking-normal">
                    {filteredMovies.length} Phim
                  </span>
                </h2>
                <p className="text-slate-400 font-medium tracking-tight">Khám phá thế giới điện ảnh đỉnh cao tại {cinema.name}</p>
              </div>
              
              <div className="flex items-center gap-2 bg-slate-100/50 p-1 rounded-2xl border border-slate-100">
                <button 
                  onClick={() => setFilter('NOW_SHOWING')}
                  className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${filter === 'NOW_SHOWING' ? 'bg-white shadow-sm text-ink' : 'text-slate-400 hover:text-ink'}`}
                >
                  Phim đang chiếu
                </button>
                <button 
                  onClick={() => setFilter('UPCOMING')}
                  className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${filter === 'UPCOMING' ? 'bg-white shadow-sm text-ink' : 'text-slate-400 hover:text-ink'}`}
                >
                  Sắp ra mắt
                </button>
              </div>
            </div>

            {paginatedMovies.length > 0 ? (
              <div className="space-y-10">
                <div className="grid gap-8 sm:grid-cols-2">
                  {paginatedMovies.map((movie, idx) => (
                    <div 
                      key={movie.id} 
                      className="animate-in fade-in slide-in-from-bottom-8 duration-700" 
                      style={{ animationDelay: `${idx * 100}ms` }}
                      onClick={() => navigate(`/movie/${movie.id}`)}
                    >
                      <MovieCard 
                        movie={movie} 
                        onBook={(id) => navigate(`/movie/${id}?cinemaId=${cinema.id}`)} 
                      />
                    </div>
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-4 pt-6">
                    <button 
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="w-12 h-12 rounded-2xl flex items-center justify-center bg-white border border-slate-100 shadow-sm text-ink disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-50 transition-all active:scale-90"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7"></path></svg>
                    </button>
                    
                    <div className="flex items-center gap-2">
                      {[...Array(totalPages)].map((_, i) => (
                        <button
                          key={i}
                          onClick={() => setCurrentPage(i + 1)}
                          className={`w-12 h-12 rounded-2xl text-xs font-black transition-all ${currentPage === i + 1 ? 'bg-flame-600 text-white shadow-lg shadow-flame-200' : 'bg-white border border-slate-100 text-ink hover:bg-slate-50'}`}
                        >
                          {i + 1}
                        </button>
                      ))}
                    </div>

                    <button 
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="w-12 h-12 rounded-2xl flex items-center justify-center bg-white border border-slate-100 shadow-sm text-ink disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-50 transition-all active:scale-90"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7"></path></svg>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white py-20 rounded-[48px] shadow-sm border border-slate-100 text-center">
                <EmptyState 
                  title="Rạp đang chuẩn bị lịch chiếu" 
                  description="Hiện tại chưa có suất chiếu nào. Vui lòng quay lại sau ít phút hoặc chọn rạp khác nhé!" 
                />
              </div>
            )}
          </div>

          {/* Sidebar Info Section */}
          <aside className="space-y-8 animate-in fade-in slide-in-from-right-8 duration-1000 delay-300">
            <div className="p-10 md:p-12 rounded-[56px] bg-slate-950 text-white shadow-2xl relative overflow-hidden border border-white/5 group">
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-flame-500 rounded-full blur-[100px] opacity-20 group-hover:opacity-30 transition-opacity" />
              
              <h3 className="text-xs font-black uppercase tracking-[0.3em] mb-12 text-white/30">Thông tin rạp</h3>
              
              <div className="space-y-10">
                <div className="space-y-2">
                  <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em]">Địa chỉ</p>
                  <p className="text-sm font-bold text-slate-300 leading-relaxed italic">{cinema.addressLine}</p>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em]">Hotline</p>
                    <p className="text-sm font-black text-flame-500 tracking-widest">1900 1234</p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em]">Giờ mở cửa</p>
                    <p className="text-sm font-black text-slate-300 tracking-tighter uppercase italic">8:00 — 23:30</p>
                  </div>
                </div>

                <div className="space-y-4 pt-6 border-t border-white/5">
                  <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em]">Dịch vụ rạp</p>
                  <div className="flex flex-wrap gap-2">
                    {['Dolby Atmos', '4DX', 'IMAX', 'VIP Lounge', 'Sweetbox'].map(tag => (
                      <span key={tag} className="px-3 py-1.5 bg-white/5 rounded-lg text-[10px] font-black uppercase text-slate-400 border border-white/5 group-hover:border-white/10 transition-colors">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <button className="w-full h-16 mt-12 bg-white text-ink rounded-[28px] font-black uppercase tracking-widest text-xs hover:bg-slate-100 transition-all active:scale-95 shadow-xl shadow-black/20">
                Xem trên bản đồ
              </button>
            </div>

            <div className="p-8 rounded-[48px] bg-white border border-slate-100 shadow-sm space-y-6">
               <h4 className="text-[11px] font-black text-ink uppercase tracking-widest pl-2 border-l-2 border-flame-600">Lưu ý rạp chiếu</h4>
               <ul className="space-y-4">
                  {[
                    'Vui lòng có mặt tại rạp trước 15 phút.',
                    'Áp dụng quy định về độ tuổi của bộ văn hóa.',
                    'Không mang thức ăn ngoài vào rạp chiếu.'
                  ].map((note, i) => (
                    <li key={i} className="flex gap-4 text-xs font-bold text-slate-500 leading-relaxed italic">
                       <span className="w-1.5 h-1.5 rounded-full bg-flame-600 mt-2 flex-shrink-0" />
                       {note}
                    </li>
                  ))}
               </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
