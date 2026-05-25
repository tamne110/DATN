import { useAuth } from '../../context/AuthContext.jsx';
import { Button } from '../shared/Button.jsx';

export function Topbar() {
  const { currentUser, logout } = useAuth();
  const today = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'full' }).format(new Date());

  const getAvatarUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('http')) return url;
    if (url.startsWith('/')) return `http://localhost:3000${url}`;
    return `http://localhost:3000/api/public/storage/${encodeURIComponent(url)}`;
  };

  return (
    <div className="sticky top-4 z-40 mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between panel px-8 py-4 !rounded-[40px] bg-white/80 backdrop-blur-2xl shadow-xl border-white/60">
      <div>
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-flame-600">Điều phối hệ thống</p>
        <h2 className="mt-0.5 text-2xl font-black text-ink tracking-tight">Bảng điều khiển</h2>
      </div>
      
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-4 pr-6 border-r border-slate-100">
          {currentUser?.avatarUrl ? (
            <img src={getAvatarUrl(currentUser.avatarUrl)} alt="Avatar" className="h-11 w-11 rounded-2xl object-cover shadow-sm bg-flame-100 ring-2 ring-white" />
          ) : (
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-tr from-flame-200 to-flame-100 flex items-center justify-center text-flame-700 font-bold shadow-sm">
              {currentUser?.fullName?.charAt(0) || 'A'}
            </div>
          )}
          <div>
            <p className="text-sm font-bold text-ink leading-tight">{currentUser?.fullName || 'Admin Console'}</p>
            <p className="text-[11px] font-medium text-slate-500 mt-0.5">{today}</p>
          </div>
        </div>
        
        <Button variant="secondary" onClick={logout} className="!rounded-2xl font-bold italic text-xs hover:text-flame-600 hover:border-flame-600 transition-colors">Đăng xuất</Button>
      </div>
    </div>
  );
}
