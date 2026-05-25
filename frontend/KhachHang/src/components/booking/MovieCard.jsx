import { currency, shortDate, resolveUrl } from '../../utils/format.js';
import { Button } from '../shared/Button.jsx';

export function MovieCard({ movie, onBook }) {
  return (
    <div className="overflow-hidden rounded-[32px] border border-slate-100 bg-white shadow-ticket transition-all duration-500 hover:shadow-2xl hover:scale-[1.02] group">
      <div className="relative aspect-[2/3] bg-gradient-to-br from-slate-100 to-slate-200 overflow-hidden">
        <img 
          src={resolveUrl(movie.posterUrl)} 
          alt={movie.title} 
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" 
          onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1542204113-68f44d1ed36d?q=80&w=600'; }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex flex-col justify-end p-6">
           <p className="text-white text-xs font-medium italic line-clamp-3 leading-relaxed mb-4 transform translate-y-4 group-hover:translate-y-0 transition-transform duration-500 delay-100">
             {movie.synopsis || 'Nội dung phim đang được cập nhật.'}
           </p>
        </div>
        {movie.ageRating && (
          <div className="absolute top-4 left-4 px-3 py-1 rounded-lg bg-black/40 backdrop-blur-md border border-white/20 text-[10px] font-black text-white uppercase tracking-widest z-10">
            {movie.ageRating}
          </div>
        )}
      </div>
      <div className="p-6 space-y-4">
        <div>
          <h3 className="text-lg font-black text-ink uppercase tracking-tight line-clamp-1 group-hover:text-flame-600 transition-colors">{movie.title}</h3>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{movie.durationMinutes || 120} PHÚT</span>
            <div className="w-1 h-1 rounded-full bg-slate-300"></div>
            <span className="text-[10px] font-black text-flame-500 uppercase tracking-widest">
              {movie.status === 'NOW_SHOWING' ? 'Đang chiếu' : movie.status === 'UPCOMING' ? 'Sắp chiếu' : 'Ngừng chiếu'}
            </span>
          </div>
        </div>
        
        <div className="flex items-center justify-between pt-2 border-t border-slate-50">
          <div className="space-y-0.5">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Khởi chiếu</p>
            <p className="text-xs font-bold text-slate-600">{shortDate(movie.releaseDate)}</p>
          </div>
          {movie.status === 'NOW_SHOWING' ? (
            <Button 
              onClick={(e) => { e.stopPropagation(); onBook(movie.id); }}
              className="h-10 px-6 rounded-xl bg-flame-600 text-white text-[10px] font-black uppercase tracking-widest shadow-lg shadow-flame-100 transition-all hover:scale-105 active:scale-95"
            >
              Đặt vé
            </Button>
          ) : (
            <Button 
              disabled 
              variant="secondary"
              className="h-10 px-6 rounded-xl text-[10px] font-black uppercase tracking-widest opacity-50 cursor-not-allowed bg-slate-100 text-slate-400 border-none"
            >
              {movie.status === 'UPCOMING' ? 'Sắp ra mắt' : 'Hết suất'}
            </Button>
          )}
        </div>
      </div>
    </div>

  );
}

