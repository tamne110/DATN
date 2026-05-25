import { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { customerApi } from '../api/customerApi.js';
import { MovieCard } from '../components/booking/MovieCard.jsx';
import { LoadingState } from '../components/shared/LoadingState.jsx';
import { EmptyState } from '../components/shared/EmptyState.jsx';
import { useAsyncData } from '../hooks/useAsyncData.js';

export function MoviesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const statusFilter = searchParams.get('status') || 'NOW_SHOWING';
  const [keyword, setKeyword] = useState('');
  
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8; // 2 rows of 4 columns on desktop

  const movieState = useAsyncData(() => customerApi.getMovies(), []);

  const filteredMovies = useMemo(() => {
    return (movieState.data || []).filter((movie) => {
      const matchesStatus = movie.status === statusFilter;
      const matchesKeyword = movie.title.toLowerCase().includes(keyword.toLowerCase());
      return matchesStatus && matchesKeyword;
    });
  }, [movieState.data, statusFilter, keyword]);

  // Reset page when filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, keyword]);

  const totalPages = Math.ceil(filteredMovies.length / itemsPerPage);
  const paginatedMovies = filteredMovies.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const getTitle = () => {
    return statusFilter === 'NOW_SHOWING' ? 'Phim đang chiếu' : 'Phim sắp chiếu';
  };

  const getSubtitle = () => {
    return statusFilter === 'NOW_SHOWING' 
      ? 'Danh sách những bộ phim bom tấn đang làm mưa làm gió tại rạp.' 
      : 'Đừng bỏ lỡ những siêu phẩm sắp ra mắt trong thời gian tới.';
  };

  return (
    <div className="space-y-12 pb-24 animate-in fade-in duration-700">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 border-b border-slate-100 pb-12">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
             <span className="w-10 h-[2px] bg-flame-600 rounded-full"></span>
             <span className="text-[10px] font-black uppercase text-flame-600 tracking-[0.3em]">Hệ thống Flame Cinema</span>
          </div>
          <h1 className="text-5xl font-black text-ink uppercase italic tracking-tighter leading-none">{getTitle()}</h1>
          <p className="text-slate-500 font-medium text-lg max-w-xl">{getSubtitle()}</p>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex bg-slate-100 p-1 rounded-[24px] shadow-inner border border-slate-200/50">
            <button 
              onClick={() => setSearchParams({ status: 'NOW_SHOWING' })}
              className={`px-8 py-3 rounded-[20px] text-xs font-black uppercase tracking-widest transition-all ${statusFilter === 'NOW_SHOWING' ? 'bg-white text-ink shadow-lg shadow-slate-200' : 'text-slate-400 hover:text-ink'}`}
            >
              Đang chiếu
            </button>
            <button 
              onClick={() => setSearchParams({ status: 'UPCOMING' })}
              className={`px-8 py-3 rounded-[20px] text-xs font-black uppercase tracking-widest transition-all ${statusFilter === 'UPCOMING' ? 'bg-white text-ink shadow-lg shadow-slate-200' : 'text-slate-400 hover:text-ink'}`}
            >
              Sắp chiếu
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="space-y-10">
        <div className="flex items-center justify-between">
           <h2 className="text-xs font-black text-slate-400 uppercase tracking-[0.4em]">Toàn bộ danh sách ({filteredMovies.length})</h2>
           
           <div className="relative group">
              <input 
                className="w-72 h-12 pl-12 pr-6 bg-slate-50 border-none rounded-2xl text-xs font-black placeholder:text-slate-400 focus:ring-4 focus:ring-flame-500/5 transition-all outline-none" 
                placeholder="TÌM KIẾM PHIM..." 
                value={keyword} 
                onChange={(e) => setKeyword(e.target.value)} 
              />
              <svg className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-flame-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
           </div>
        </div>

        {movieState.loading ? (
          <div className="py-20"><LoadingState /></div>
        ) : paginatedMovies.length ? (
          <div className="space-y-12">
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {paginatedMovies.map((movie, idx) => (
                <div 
                  key={movie.id} 
                  className="cursor-pointer group animate-in fade-in slide-in-from-bottom-8 duration-700" 
                  style={{ animationDelay: `${idx * 100}ms` }}
                  onClick={() => navigate(`/movie/${movie.id}`)}
                >
                  <MovieCard 
                    movie={movie} 
                    onBook={(id) => navigate(`/booking?movieId=${id}`)} 
                  />
                </div>
              ))}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-4 pt-12 border-t border-slate-100">
                <button 
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="w-14 h-14 rounded-[24px] flex items-center justify-center bg-white border border-slate-100 shadow-sm text-ink disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-50 transition-all active:scale-95"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7"></path></svg>
                </button>
                
                <div className="flex items-center gap-2">
                  {[...Array(totalPages)].map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setCurrentPage(i + 1)}
                      className={`w-14 h-14 rounded-[24px] text-xs font-black transition-all ${currentPage === i + 1 ? 'bg-flame-600 text-white shadow-xl shadow-flame-200' : 'bg-white border border-slate-100 text-ink hover:bg-slate-50'}`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>

                <button 
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="w-14 h-14 rounded-[24px] flex items-center justify-center bg-white border border-slate-100 shadow-sm text-ink disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-50 transition-all active:scale-95"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7"></path></svg>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white py-32 rounded-[56px] border border-slate-100 shadow-sm">
            <EmptyState 
              title="Không tìm thấy phim phù hợp" 
              description="Hãy thử thay đổi trạng thái hoặc từ khóa tìm kiếm nhé." 
            />
          </div>
        )}
      </div>
    </div>
  );
}
