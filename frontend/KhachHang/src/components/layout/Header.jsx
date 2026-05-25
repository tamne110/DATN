import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Button } from '../shared/Button.jsx';
import { resolveApiUrl } from '../../api/customerApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
export function Header({ onOpenAuth }) {
  const navigate = useNavigate();
  const { currentUser, logout, myBookings } = useAuth();

  const getAvatarUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('http')) return url;
    if (url.startsWith('/') ) return resolveApiUrl(url);
    return resolveApiUrl(`/api/public/storage/${encodeURIComponent(url)}`);
  };

  const navLinkClass = ({ isActive }) => 
    `text-sm font-medium transition-colors ${isActive ? 'text-flame-700' : 'text-slate-600 hover:text-flame-700'}`;

  return (
    <header className="sticky top-0 z-40 border-b border-white/60 bg-white/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 lg:px-6">
        <Link to="/" className="flex items-center gap-3">
          <img src="/logo.png" className="h-12 w-12 rounded-xl object-contain drop-shadow-md" alt="Flame Cinema" />
          <div className="hidden sm:block">
            <p className="text-xs uppercase tracking-[0.25em] text-flame-700 font-bold">Cinema</p>
            <h1 className="text-lg font-bold text-ink">FLAME CINEMA</h1>
          </div>
        </Link>
        <nav className="hidden items-center gap-6 lg:flex">
          <NavLink to="/" className={navLinkClass}>Trang chủ</NavLink>
          
          <div className="group relative flex items-center cursor-pointer h-full">
            <NavLink to="/movies" className={({ isActive }) => `text-sm font-medium flex items-center gap-1 transition-colors ${isActive ? 'text-flame-700' : 'text-slate-600 group-hover:text-flame-700'}`}>
              Phim
              <svg className="w-3.5 h-3.5 transition-transform group-hover:rotate-180 duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7"></path>
              </svg>
            </NavLink>

            <div className="absolute top-[calc(100%-4px)] left-1/2 -translate-x-1/2 min-w-[280px] bg-white/95 backdrop-blur-2xl rounded-2xl shadow-2xl p-2 border border-white/60 opacity-0 invisible translate-y-4 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0 transition-all duration-300 z-50">
              <Link to="/movies?status=NOW_SHOWING" className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-flame-50 text-slate-600 hover:text-flame-700 transition-all group/item whitespace-nowrap">
                <div className="w-10 h-10 rounded-lg bg-flame-100 flex items-center justify-center group-hover/item:scale-110 transition-transform flex-shrink-0">
                  <svg className="w-5 h-5 text-flame-600" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5.14v14l11-7-11-7z"></path></svg>
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-bold">Phim đang chiếu</span>
                  <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Book vé ngay</span>
                </div>
              </Link>

              <Link to="/movies?status=UPCOMING" className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-ocean/10 text-slate-600 hover:text-ocean transition-all group/item whitespace-nowrap">
                <div className="w-10 h-10 rounded-lg bg-ocean/10 flex items-center justify-center group-hover/item:scale-110 transition-transform flex-shrink-0">
                  <svg className="w-5 h-5 text-ocean" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5"><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5"></path></svg>
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-bold">Phim sắp chiếu</span>
                  <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Sắp ra mắt</span>
                </div>
              </Link>
            </div>
          </div>

          <NavLink to="/cinemas" className={navLinkClass}>Rạp</NavLink>
          <NavLink to="/offers" className={navLinkClass}>Khuyến mãi</NavLink>
          <NavLink to="/booking" className={navLinkClass}>Đặt vé</NavLink>
          <NavLink to="/account" className={navLinkClass}>Tài khoản</NavLink>
        </nav>
        <div className="flex items-center gap-3">
          <div className="hidden rounded-2xl bg-ocean-50/50 px-4 py-2 text-sm text-ocean-700 lg:block font-bold border-2 border-flame-500 shadow-sm">
            Vé của tôi: <span className="text-flame-600 ml-1">{myBookings.length}</span>
          </div>
          {currentUser ? (
            <div className="flex items-center gap-3">
              {/* Avatar Only - Click to Account */}
              <div 
                onClick={() => navigate('/account')}
                className="relative group/avatar cursor-pointer h-10 w-10 active:scale-95 transition-transform"
                title="Tài khoản của tôi"
              >
                {currentUser.avatarUrl ? (
                  <img 
                    src={getAvatarUrl(currentUser.avatarUrl)} 
                    className="h-10 w-10 rounded-full object-cover ring-2 ring-white shadow-md group-hover/avatar:ring-flame-300 transition-all" 
                    alt={currentUser.fullName} 
                  />
                ) : (
                  <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 ring-2 ring-white shadow-sm group-hover/avatar:bg-flame-50 group-hover/avatar:text-flame-600 transition-all">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>
                  </div>
                )}
                <div className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-green-500 border-2 border-white shadow-sm"></div>
              </div>
            </div>
          ) : (
            <Button onClick={onOpenAuth} className="px-6 py-2.5 rounded-2xl shadow-lg shadow-flame-100 italic font-bold">ĐĂNG NHẬP</Button>
          )}
        </div>
      </div>
    </header>
  );
}


