import { NavLink } from 'react-router-dom';

const navigation = [
  { to: '/', label: 'Tổng quan' },
  { to: '/accounts', label: 'Người dùng' },
  { to: '/cinemas', label: 'Hệ thống rạp' },
  { to: '/rooms', label: 'Phòng chiếu' },
  { to: '/movies', label: 'Kho phim' },
  { to: '/schedules', label: 'Lịch chiếu' },
  { to: '/combos', label: 'Bắp nước & Combo' },
  { to: '/bookings', label: 'Vé & Đặt chỗ' },
  { to: '/reports', label: 'Báo cáo' },
  { to: '/profile', label: 'Hồ sơ cá nhân' },
];

export function Sidebar() {
  return (
    <aside className="panel sticky top-6 h-[calc(100vh-3rem)] w-full max-w-xs flex flex-col overflow-hidden p-6 pb-2">
      <div className="mb-8 flex items-center gap-3 border-b border-slate-100 pb-6">
        <img src="/logo.png" className="h-10 w-10 rounded-xl" alt="Logo" />
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-flame-600">Flame Cinema</p>
          <h2 className="text-sm font-bold text-ink">QUẢN TRỊ</h2>
        </div>
      </div>

      <div className="rounded-[32px] bg-ink px-6 py-8 text-white relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-32 h-32 bg-flame-500/20 blur-3xl rounded-full"></div>
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-flame-400 relative z-10">Hệ Thống</p>
        <h1 className="mt-3 text-2xl font-black tracking-tighter leading-none relative z-10">Quản trị rạp chiếu phim</h1>
        <p className="mt-4 text-[11px] font-medium text-white/50 relative z-10 leading-relaxed">Điều hành tài khoản, suất chiếu và doanh thu trên cùng một bảng điều khiển.</p>
      </div>

      <nav className="mt-8 space-y-2 flex-1 overflow-y-auto pr-2 pb-6 custom-scrollbar">
        {navigation.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `block rounded-2xl px-4 py-3 text-sm font-medium transition ${
                isActive ? 'bg-flame-600 text-white shadow-lg' : 'text-slate-600 hover:bg-flame-50 hover:text-flame-700'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
