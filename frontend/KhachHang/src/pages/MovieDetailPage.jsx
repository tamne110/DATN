import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { customerApi } from '../api/customerApi.js';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { LoadingState } from '../components/shared/LoadingState.jsx';
import { Button } from '../components/shared/Button.jsx';
import { resolveUrl } from '../utils/format.js';
import { ShowtimeSelector } from '../components/booking/ShowtimeSelector.jsx';

export function MovieDetailPage() {
  const { movieId } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('showtimes');
  const [selectedScheduleId, setSelectedScheduleId] = useState(null);

  const movieState = useAsyncData(() => customerApi.getMovieById(movieId), [movieId]);
  const movie = movieState.data;

  // Cuộn lên đầu trang khi vào
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [movieId]);

  useEffect(() => {
    if (movie) {
      console.log('[DEBUG-FRONTEND] Movie data received:', movie);
    }
  }, [movie]);

  if (movieState.loading) return <LoadingState />;
  if (!movie) return (
    <div className="h-screen flex items-center justify-center text-slate-500 font-black uppercase tracking-widest italic">
      Không tìm thấy tài liệu phim này.
    </div>
  );

  const trailerUrl = movie.trailerUrl?.includes('youtube.com/watch?v=') 
    ? movie.trailerUrl.replace('watch?v=', 'embed/') 
    : movie.trailerUrl;

  return (
    <div className="animate-in fade-in duration-1000 pb-24">
      {/* Hero Banner Section */}
      <section className="relative h-[480px] md:h-[580px] mt-6 mx-4 lg:mx-8 overflow-hidden rounded-[48px] shadow-2xl transition-all duration-700">
        <div className="absolute inset-0">
          <img 
            src={resolveUrl(movie.posterUrl)} 
            className="w-full h-full object-cover blur-2xl scale-110 opacity-30" 
            alt="Backdrop" 
            onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1542204113-68f44d1ed36d?q=80&w=1400'; }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent"></div>
        </div>

        <div className="absolute inset-0 flex items-center px-8 md:px-20">
          <div className="max-w-7xl mx-auto w-full grid grid-cols-1 md:grid-cols-[240px_1fr] gap-12 items-center">
            <div className="hidden md:block aspect-[2/3] rounded-[32px] overflow-hidden shadow-2xl border border-white/10 group relative bg-slate-900">
               <img 
                src={resolveUrl(movie.posterUrl)} 
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
                alt={movie.title} 
                onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1542204113-68f44d1ed36d?q=80&w=600'; }}
               />
               <div className="absolute inset-0 bg-gradient-to-t from-ink/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
            </div>

            <div className="space-y-6">
               <div className="flex flex-wrap gap-3">
                  <span className={`px-4 py-1 rounded-full text-white text-[10px] font-black uppercase tracking-widest shadow-lg ${
                    movie.status === 'NOW_SHOWING' ? 'bg-flame-600 shadow-flame-900/40' : 'bg-slate-600 shadow-slate-900/40'
                  }`}>
                    {movie.status === 'NOW_SHOWING' ? 'Đang chiếu' : movie.status === 'UPCOMING' ? 'Sắp ra mắt' : 'Ngừng chiếu'}
                  </span>
                  <span className="px-4 py-1 rounded-full bg-white/10 backdrop-blur-md text-white text-[10px] font-black uppercase tracking-widest border border-white/20">
                    {movie.ageRating || 'P'} • {movie.durationMinutes || 120} PHÚT
                  </span>
               </div>
               
               <div className="max-w-2xl animate-in slide-in-from-left duration-700 delay-200">
                  <div className="p-6 md:p-8 rounded-[32px] bg-white/5 backdrop-blur-md border border-white/10 shadow-2xl relative overflow-hidden group hover:bg-white/10 transition-all duration-500">
                    <div className="absolute top-0 left-0 w-1 h-full bg-flame-500 opacity-50" />
                    <p className="text-base md:text-lg text-slate-200 font-medium leading-loose italic line-clamp-4 cursor-default">
                      "{movie.synopsis || 'Một siêu phẩm điện ảnh hứa hẹn sẽ mang đến những cung bậc cảm xúc khó quên cùng những trải nghiệm hình ảnh đỉnh cao tại rạp.'}"
                    </p>
                  </div>
               </div>

               <h1 className="text-4xl md:text-6xl font-black text-white uppercase tracking-tighter leading-none italic underline decoration-flame-500 decoration-8 underline-offset-8">
                  {movie.title}
               </h1>
               <div className="flex flex-wrap items-center gap-x-8 gap-y-4 text-slate-400 font-medium italic">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="text-white/40 text-[10px] font-black uppercase tracking-widest not-italic">Thể loại:</span>
                    {(Array.isArray(movie.genres) && movie.genres.length > 0 ? movie.genres : ['Đang cập nhật']).map((g, i) => (
                      <span key={i} className="px-3 py-1 rounded-lg bg-white/10 backdrop-blur-sm text-white text-[11px] font-black uppercase tracking-tighter border border-white/5 whitespace-nowrap">
                        {g}
                      </span>
                    ))}
                  </div>
                  <div className="w-1 h-1 rounded-full bg-slate-700 hidden md:block"></div>
                  <div className="flex items-center gap-3">
                    <span className="text-white/40 text-[10px] font-black uppercase tracking-widest not-italic">Đạo diễn:</span>
                    <span className="text-flame-400 font-black uppercase italic tracking-tighter underline decoration-2 decoration-flame-600/30 underline-offset-4">{movie.director || 'Chưa cập nhật'}</span>
                  </div>
               </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Section */}
      <div className="max-w-7xl mx-auto px-4 mt-12 grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-12">
        <div className="space-y-12">
          {/* Tabs Navigation */}
          <div className="flex gap-10 border-b border-slate-100 pb-1">
             {['showtimes', 'info', 'trailer'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`pb-4 text-xs font-black uppercase tracking-[0.2em] transition-all relative ${
                    activeTab === tab ? 'text-flame-600' : 'text-slate-400 hover:text-ink'
                  }`}
                >
                  {tab === 'showtimes' ? 'Lịch chiếu' : tab === 'info' ? 'Nội dung phim' : 'Trailer'}
                  {activeTab === tab && <div className="absolute bottom-0 left-0 right-0 h-1 bg-flame-600 rounded-full animate-in zoom-in" />}
                </button>
             ))}
          </div>

          {/* Dynamic Sections Based on Active Tab */}
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
             {activeTab === 'showtimes' && (
                <div className="space-y-8">
                   <div className="p-8 rounded-[40px] bg-slate-50 border border-slate-100 shadow-inner">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6 italic">Hãy chọn rạp và ngày xem phù hợp</p>
                      <ShowtimeSelector 
                        movieId={movieId} 
                        status={movie.status} 
                        releaseDate={movie.releaseDate}
                        endDate={movie.endDate}
                        selectedId={selectedScheduleId}
                        onSelect={setSelectedScheduleId}
                      />
                   </div>
                </div>
             )}

             {activeTab === 'info' && (
                <div className="space-y-10">
                   <div className="bg-white p-8 md:p-12 rounded-[56px] border border-slate-50 shadow-sm leading-relaxed">
                      <h3 className="text-xl font-black text-ink uppercase tracking-tight mb-6">Tóm tắt nội dung</h3>
                      <p className="text-slate-600 font-medium text-lg leading-loose italic">
                        {movie.synopsis || 'Nội dung phim hiện đang được cập nhật.'}
                      </p>
                   </div>
                   
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="p-8 rounded-[48px] bg-slate-900 shadow-2xl relative overflow-hidden group">
                         <div className="absolute top-0 right-0 w-32 h-32 bg-flame-500 rounded-full blur-[80px] opacity-10" />
                         <h4 className="text-white text-[10px] font-black uppercase tracking-widest mb-4 opacity-40">Đạo diễn & Diễn viên</h4>
                         <p className="text-white text-lg font-black uppercase italic tracking-tighter leading-snug">
                            {movie.director && <span className="block mb-2 text-flame-400">ĐD: {movie.director}</span>}
                            {movie.actors || 'Thông tin diễn viên đang được cập nhật.'}
                         </p>
                      </div>
                      <div className="p-8 rounded-[48px] bg-slate-50 border border-slate-100">
                         <h4 className="text-ink text-[10px] font-black uppercase tracking-widest mb-4 opacity-40">Ngôn ngữ & Định dạng</h4>
                         <p className="text-ink text-lg font-black uppercase italic tracking-tighter">
                            {movie.language || 'Tiếng Việt'} {movie.subtitleLanguage ? `/ Phụ đề ${movie.subtitleLanguage}` : '/ Bản gốc'}
                         </p>
                      </div>
                   </div>
                </div>
             )}

             {activeTab === 'trailer' && (
                <div className="aspect-video w-full rounded-[48px] overflow-hidden bg-black shadow-2xl shadow-indigo-900/20">
                   {trailerUrl ? (
                     <iframe 
                      src={trailerUrl} 
                      className="w-full h-full" 
                      title="Movie Trailer" 
                      frameBorder="0" 
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                      allowFullScreen 
                     />
                   ) : (
                     <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 space-y-4">
                        <span className="text-4xl">🎬</span>
                        <p className="text-[10px] font-black uppercase tracking-widest">Trailer hiện chưa khả dụng</p>
                     </div>
                   )}
                </div>
             )}
          </div>
        </div>

        {/* Sidebar Info Section */}
        <aside className="space-y-8">
           <div className="p-10 md:p-14 rounded-[56px] bg-slate-950 text-white shadow-2xl relative overflow-hidden border border-white/5">
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-flame-500 rounded-full blur-[100px] opacity-10" />
              <h3 className="text-xs font-black uppercase tracking-[0.4em] mb-14 text-white/30">Mua vé nhanh</h3>
              <div className="space-y-12">
                 <div className="flex items-center gap-6 group">
                    <div className="w-16 h-16 rounded-[28px] bg-white/5 flex items-center justify-center text-2xl shadow-inner border border-white/10 group-hover:scale-110 transition-transform duration-500">💰</div>
                    <div className="space-y-1">
                       <p className="text-[11px] font-black text-white/20 uppercase tracking-[0.3em]">Giá vé từ</p>
                       <p className="text-3xl font-black italic text-white tracking-widest">45.000 ₫</p>
                    </div>
                 </div>
                 <div className="flex items-center gap-6 group">
                    <div className="w-16 h-16 rounded-[28px] bg-white/5 flex items-center justify-center text-2xl shadow-inner border border-white/10 group-hover:scale-110 transition-transform duration-500">🎟️</div>
                    <div className="space-y-1">
                       <p className="text-[11px] font-black text-white/20 uppercase tracking-[0.3em]">Phân loại</p>
                       <p className="text-sm font-bold uppercase italic tracking-tighter text-flame-400">{movie.ageRating || 'P'} - PHIM CHO MỌI ĐỘ TUỔI</p>
                    </div>
                 </div>
              </div>
               {movie.status === 'NOW_SHOWING' ? (
                 <Button 
                   onClick={() => {
                     if (!selectedScheduleId) {
                      const el = document.getElementById('showtimes-section');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                      setActiveTab('showtimes');
                      return;
                     }
                     navigate(`/booking?movieId=${movieId}&scheduleId=${selectedScheduleId}`);
                   }}
                   className={`w-full h-18 mt-24 rounded-[36px] bg-flame-600 !text-white hover:bg-flame-500 shadow-2xl shadow-flame-900/40 font-black uppercase italic tracking-[0.2em] border-none scale-100 hover:scale-[1.03] active:scale-95 transition-all text-base ${!selectedScheduleId ? 'opacity-90' : ''}`}
                 >
                   {selectedScheduleId ? 'Tiếp tục đặt vé' : 'Chọn suất chiếu ngay'}
                 </Button>
               ) : (
                 <Button 
                   disabled
                   variant="secondary"
                   className="w-full h-18 mt-24 rounded-[36px] opacity-50 cursor-not-allowed font-black uppercase italic tracking-[0.2em] text-base"
                 >
                   {movie.status === 'UPCOMING' ? 'Sắp ra mắt' : 'Ngừng chiếu'}
                 </Button>
               )}
           </div>

           <div className="bg-white p-8 rounded-[48px] border border-slate-100 shadow-sm">
              <h4 className="text-[10px] font-black text-ink uppercase tracking-widest mb-6">Lưu ý rạp chiếu</h4>
              <ul className="space-y-4">
                 {[
                   'Vui lòng có mặt tại rạp trước 15 phút.',
                   'Áp dụng quy định về độ tuổi của bộ văn hóa.',
                   'Không mang thức ăn ngoài vào rạp.'
                 ].map((note, i) => (
                   <li key={i} className="flex gap-3 text-xs font-medium text-slate-500 leading-relaxed italic">
                      <div className="w-1.5 h-1.5 rounded-full bg-flame-500 mt-1.5 shrink-0" />
                      {note}
                   </li>
                 ))}
              </ul>
           </div>
        </aside>
      </div>
    </div>
  );
}
