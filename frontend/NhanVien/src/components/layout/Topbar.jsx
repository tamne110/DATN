import { useAuth } from '../../context/AuthContext.jsx';
import { Button } from '../shared/Button.jsx';
import { resolveUrl } from '../../utils/format.js';

export function Topbar() {
  const { currentUser, logout } = useAuth();

  return (
    <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <p className="text-sm uppercase tracking-[0.2em] text-staff-700">Cinema Operations</p>
        <h2 className="mt-2 text-3xl font-semibold text-ink">Nhân viên bán vé & soát vé</h2>
      </div>
      <div className="panel flex items-center gap-4 px-6 py-3.5 hover:shadow-2xl hover:border-staff-200 transition-all duration-300 group cursor-default">
        <div className="h-12 w-12 rounded-[20px] bg-staff-100 overflow-hidden ring-4 ring-white shadow-sm group-hover:rotate-3 transition-transform">
          {currentUser?.avatarUrl ? (
            <img src={resolveUrl(currentUser.avatarUrl)} alt="Avatar" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-staff-600 font-black text-xl">
              {currentUser?.fullName?.charAt(0) || 'S'}
            </div>
          )}
        </div>
        <div className="flex-1">
          <p className="text-sm font-black text-slate-900 group-hover:text-staff-600 transition-colors">{currentUser?.fullName || 'Counter Booth'}</p>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{currentUser?.role || 'Vận hành Rạp'}</p>
        </div>
        <div className="h-8 w-[1px] bg-slate-100 mx-2"></div>
        <Button 
          variant="secondary" 
          onClick={logout}
          className="!rounded-2xl !py-2.5 border-slate-200 hover:bg-staff-50 hover:text-staff-600 hover:border-staff-100 active:scale-95 transition-all font-bold text-xs"
        >
          Đăng xuất
        </Button>
      </div>
    </div>
  );
}
