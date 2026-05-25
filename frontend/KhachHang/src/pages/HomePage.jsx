import { useState, useMemo, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { customerApi } from "../api/customerApi.js";
import { MovieCard } from "../components/booking/MovieCard.jsx";
import { resolveUrl } from "../utils/format.js";
import { Card } from "../components/shared/Card.jsx";
import { LoadingState } from "../components/shared/LoadingState.jsx";
import { EmptyState } from "../components/shared/EmptyState.jsx";
import { Button } from "../components/shared/Button.jsx";
import { useAsyncData } from "../hooks/useAsyncData.js";
import { useAuth } from "../context/AuthContext.jsx";

const BANNER_MOVIES = [
  {
    id: "b1",
    title: "Avatar: Dòng Chảy Của Nước",
    tagline: "Trải nghiệm điện ảnh đỉnh cao tại Flame IMAX",
    image:
      "https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=1400&auto=format&fit=crop",
    color: "from-blue-600",
  },
  {
    id: "b2",
    title: "Người Nhện: Du Hành Vũ Trụ",
    tagline: "Hành trình vượt qua mọi giới hạn không gian",
    image:
      "https://images.unsplash.com/photo-1626814026160-2237a95fc5a0?q=80&w=1400&auto=format&fit=crop",
    color: "from-rose-600",
  },
  {
    id: "b3",
    title: "Top Gun: Maverick",
    tagline: "Cảm nhận tốc độ và sự hưng phấn tột cùng",
    image:
      "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?q=80&w=1400&auto=format&fit=crop",
    color: "from-amber-600",
  },
];

export function HomePage() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [keyword, setKeyword] = useState("");
  const [currentBanner, setCurrentBanner] = useState(0);

  const movieState = useAsyncData(() => customerApi.getMovies(), []);
  const cinemaState = useAsyncData(() => customerApi.getCinemas(), []);

  const movies = (movieState.data || []).filter((movie) =>
    movie.title.toLowerCase().includes(keyword.toLowerCase()),
  );
  const allCinemas = cinemaState.data || [];

  // Auto-slide banner
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentBanner((prev) => (prev + 1) % BANNER_MOVIES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="space-y-16 pb-20 animate-in fade-in duration-1000">
      {/* Hero Carousel Section */}
      <section className="relative h-[560px] md:h-[640px] -mx-4 lg:-mx-8 overflow-hidden group">
        {BANNER_MOVIES.map((banner, index) => (
          <div
            key={banner.id}
            className={`absolute inset-0 transition-all duration-1000 ease-in-out transform ${
              index === currentBanner
                ? "opacity-100 scale-100"
                : "opacity-0 scale-105 pointer-events-none"
            }`}
          >
            <img
              src={banner.image}
              className="w-full h-full object-cover"
              alt={banner.title}
            />
            <div
              className={`absolute inset-0 bg-gradient-to-r ${banner.color} via-slate-950/40 to-transparent opacity-80`}
            ></div>
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent"></div>

            <div className="absolute inset-0 flex items-center px-8 md:px-24">
              <div className="max-w-3xl space-y-6">
                <span className="inline-block px-4 py-1.5 rounded-xl bg-white/10 backdrop-blur-md text-white text-[10px] font-black uppercase tracking-[0.3em] border border-white/20 animate-in slide-in-from-left-8 duration-700">
                  Đang chiếu tại Rạp
                </span>
                <h2 className="text-5xl md:text-7xl font-black text-white uppercase tracking-tighter leading-none animate-in slide-in-from-left-12 duration-700 delay-100">
                  {banner.title}
                </h2>
                <p className="text-xl md:text-2xl text-slate-200 font-medium italic opacity-90 animate-in slide-in-from-left-16 duration-700 delay-200 tracking-tight">
                  {banner.tagline}
                </p>
                <div className="flex gap-4 pt-4 animate-in slide-in-from-left-20 duration-700 delay-300">
                  <Button
                    onClick={() => navigate("/booking")}
                    className="h-14 px-10 rounded-2xl shadow-2xl shadow-flame-900/50 text-base italic font-black"
                  >
                    MUA VÉ NGAY
                  </Button>
                  <Button
                    variant="secondary"
                    className="h-14 px-10 rounded-2xl bg-white/5 border-white/20 text-white hover:bg-white/10 text-base font-black"
                  >
                    XEM TRAILER
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ))}

        {/* Carousel Indicators */}
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex gap-3 z-10">
          {BANNER_MOVIES.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentBanner(i)}
              className={`h-1.5 transition-all duration-500 rounded-full ${i === currentBanner ? "w-10 bg-flame-500 shadow-lg shadow-flame-500/50" : "w-4 bg-white/30 hover:bg-white/50"}`}
            />
          ))}
        </div>
      </section>

      {/* Quick Access Bar */}
      <div className="relative -mt-24 z-20 max-w-5xl mx-auto px-4">
        <div className="bg-white/80 backdrop-blur-2xl rounded-[40px] p-4 border border-white/60 shadow-2xl shadow-slate-900/10 grid md:grid-cols-4 gap-4 items-center">
          <div className="px-6 py-2 border-r border-slate-100 hidden md:block">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
              Bạn muốn xem gì?
            </p>
            <p className="font-bold text-ink truncate">Titanic 3D Re-release</p>
          </div>
          <div className="px-6 py-2 border-r border-slate-100 hidden md:block text-left">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
              Rạp chiếu
            </p>
            <p className="font-bold text-ink truncate">
              {currentUser?.hometown
                ? `Flame ${currentUser.hometown}`
                : "Tất cả cụm rạp"}
            </p>
          </div>
          <div className="px-6 py-2 border-r border-slate-100 hidden md:block text-left">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
              Thời gian
            </p>
            <p className="font-bold text-ink truncate">Hôm nay, 03/04</p>
          </div>
          <Button
            onClick={() => navigate("/booking")}
            className="h-14 rounded-3xl text-sm font-black uppercase tracking-widest"
          >
            Tìm suất chiếu
          </Button>
        </div>
      </div>

      {/* Featured Sections */}
      <div className="max-w-7xl mx-auto space-y-24">
        {/* Phim Dang Chieu section */}
        <section className="space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 px-4">
            <div className="space-y-1">
              <span className="text-flame-600 font-black uppercase tracking-[0.4em] text-[10px]">
                Đừng bỏ lỡ
              </span>
              <h2 className="text-4xl font-black text-ink uppercase tracking-tighter">
                Phim đang trình chiếu
              </h2>
            </div>
            <div className="flex gap-4 items-center">
              <input
                className="field h-12 bg-slate-50 border-none shadow-inner max-w-[240px] text-sm"
                placeholder="Tìm kiếm phim..."
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
              <Link
                to="/movies"
                className="text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-flame-600 transition-colors whitespace-nowrap shrink-0"
              >
                Tất cả phim &rarr;
              </Link>
            </div>
          </div>

          {movieState.loading ? (
            <LoadingState />
          ) : movies.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 px-4">
              {movies.slice(0, 6).map((movie) => (
                <div
                  key={movie.id}
                  className="cursor-pointer"
                  onClick={() => navigate(`/movie/${movie.id}`)}
                >
                   <MovieCard
                    movie={movie}
                    onBook={(id) => navigate(`/booking?movieId=${id}`)}
                  />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="Không tìm thấy phim"
              description="Hãy thử tìm kiếm với từ khóa khác nhé."
            />
          )}
        </section>

        {/* Home Promotions banner */}
        <section className="px-4">
          <div className="bg-ink rounded-[56px] p-8 md:p-16 relative overflow-hidden flex flex-col md:flex-row items-center gap-12 group">
            <div className="absolute top-0 right-0 w-96 h-96 bg-flame-600/10 rounded-full blur-[120px] -translate-y-1/2 translate-x-1/2"></div>
            <div className="absolute bottom-0 left-0 w-96 h-96 bg-ocean/10 rounded-full blur-[120px] translate-y-1/2 -translate-x-1/2"></div>

            <div className="relative z-10 flex-1 space-y-6 text-center md:text-left">
              <span className="px-4 py-1.5 rounded-full bg-flame-600 text-white text-[10px] font-black uppercase tracking-widest">
                Ưu đãi độc quyền
              </span>
              <h3 className="text-4xl md:text-6xl font-black text-white uppercase tracking-tighter leading-tight">
                Ghé rạp săn quà <br /> Thả ga xem phim
              </h3>
              <p className="text-slate-400 text-lg font-medium max-w-lg leading-relaxed">
                Đăng ký thành viên ngay hôm nay để nhận voucher giảm 50% bắp
                nước và tích lũy Flame Point cho mỗi vé đặt thành công.
              </p>
              <Button
                onClick={() => navigate("/offers")}
                className="h-14 px-10 rounded-2xl bg-white !text-black hover:bg-flame-50 shadow-xl shadow-flame-500/10 font-black uppercase italic"
              >
                Xem tất cả ưu đãi
              </Button>
            </div>

            <div className="relative z-10 w-full md:w-[400px] aspect-[4/3] rounded-[40px] overflow-hidden shadow-2xl rotate-3 group-hover:rotate-0 transition-transform duration-700">
              <img
                src="https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?q=80&w=800&auto=format&fit=crop"
                className="w-full h-full object-cover"
                alt="Cinema"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-flame-600/40 to-transparent"></div>
            </div>
          </div>
        </section>

        {/* Cinemas Quick Peek */}
        <section className="space-y-10 px-4">
          <div className="text-center space-y-4">
            <h2 className="text-4xl font-black text-ink uppercase tracking-tighter">
              Hệ thống Rạp FLAME
            </h2>
            <p className="text-slate-500 max-w-2xl mx-auto font-medium">
              Khám phá không gian điện ảnh đẳng cấp với màn hình IMAX cực đại và
              hệ thống âm thanh Dolby Atmos sống động.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {allCinemas.slice(0, 3).map((cinema) => (
              <div
                key={cinema.id}
                onClick={() => navigate(`/cinemas/${cinema.id}`)}
                className="group relative h-80 rounded-[40px] overflow-hidden cursor-pointer shadow-xl shadow-slate-200/50"
              >
                <img
                  src={
                    resolveUrl(cinema.imageUrl) ||
                    "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=600&auto=format&fit=crop"
                  }
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                  alt={cinema.name}
                  onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=600'; }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink via-slate-950/20 to-transparent opacity-80 group-hover:via-flame-900/40 transition-colors duration-500"></div>
                <div className="absolute bottom-8 left-8 right-8 space-y-2">
                  <p className="text-flame-400 text-[10px] font-black uppercase tracking-[0.2em]">
                    {cinema.city}
                  </p>
                  <h4 className="text-2xl font-black text-white uppercase tracking-tight">
                    {cinema.name}
                  </h4>
                  <p className="text-slate-300 text-xs font-medium line-clamp-1 opacity-0 group-hover:opacity-100 translate-y-4 group-hover:translate-y-0 transition-all duration-500">
                    {cinema.addressLine}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center">
            <Link
              to="/cinemas"
              className="inline-block px-10 py-4 rounded-2xl border-2 border-slate-100 font-black text-slate-500 uppercase tracking-widest text-xs hover:border-flame-200 hover:text-flame-700 transition-all"
            >
              Tìm rạp gần bạn nhất
            </Link>
          </div>
        </section>

        {/* Movie News section */}
        <section className="bg-slate-50 rounded-[56px] p-10 md:p-16 space-y-12 mx-4">
          <div className="flex items-end justify-between gap-6 text-left">
            <div className="space-y-1">
              <span className="text-ocean font-black uppercase tracking-[0.4em] text-[10px]">
                Tin điện ảnh
              </span>
              <h2 className="text-4xl font-black text-ink uppercase tracking-tighter">
                Flame Reviews & News
              </h2>
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((id) => (
              <div key={id} className="group cursor-pointer space-y-4">
                <div className="relative aspect-video rounded-3xl overflow-hidden shadow-lg">
                  <img
                    src={`https://images.unsplash.com/photo-1594909122845-11baa439b7bf?q=80&w=400&auto=format&fit=crop&id=${id}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    alt="News"
                  />
                </div>
                <div className="space-y-2 px-2">
                  <p className="text-[10px] font-black text-ocean uppercase tracking-widest">
                    Hậu trường • 12 Phút trước
                  </p>
                  <h4 className="text-sm font-black text-ink uppercase line-clamp-2 leading-snug group-hover:text-flame-700 transition-colors">
                    Giải mã những biểu tượng trong siêu phẩm "Vầng trăng tàn"
                    vừa ra mắt.
                  </h4>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Footer-like Mobile App Promo */}
      <section className="bg-slate-950 -mb-20 py-24 px-8 text-center relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
        <div className="max-w-4xl mx-auto space-y-10 relative z-10">
          <h2 className="text-5xl md:text-7xl font-black text-white uppercase tracking-tighter mb-8 leading-none">
            Phòng vé FLAME nằm <br /> gọn trong túi bạn
          </h2>
          <p className="text-slate-400 text-lg font-medium max-w-xl mx-auto leading-relaxed">
            Tải ứng dụng ngay để nhận thông báo về suất chiếu đặc biệt, ưu đãi
            sinh nhật và trải nghiệm đặt vé chỉ với hai cú chạm.
          </p>
          <div className="flex flex-col sm:flex-row gap-6 justify-center pt-6">
            <div className="bg-white/10 backdrop-blur-xl border border-white/10 p-5 rounded-3xl flex items-center gap-4 hover:bg-white/15 transition-all cursor-pointer group">
              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-3xl">
                🍏
              </div>
              <div className="text-left">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  Download on the
                </p>
                <p className="text-xl font-black text-white group-hover:text-flame-400 transition-colors">
                  App Store
                </p>
              </div>
            </div>
            <div className="bg-white/10 backdrop-blur-xl border border-white/10 p-5 rounded-3xl flex items-center gap-4 hover:bg-white/15 transition-all cursor-pointer group">
              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-3xl">
                🤖
              </div>
              <div className="text-left">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  Get it on
                </p>
                <p className="text-xl font-black text-white group-hover:text-ocean transition-colors">
                  Google Play
                </p>
              </div>
            </div>
          </div>
        </div>
        {/* Decoration background text */}
        <div className="absolute -bottom-20 left-0 right-0 text-[20vw] font-black text-white/[0.03] uppercase tracking-tighter pointer-events-none select-none">
          FLAME CINEMA
        </div>
      </section>
    </div>
  );
}


