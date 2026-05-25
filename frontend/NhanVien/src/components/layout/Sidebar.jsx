import { NavLink } from 'react-router-dom';

const navigation = [
  { to: '/', label: 'Bán vé tại quầy' },
  { to: '/check-in', label: 'Soát vé QR' },
  { to: '/ticket-change', label: 'Đổi vé / combo' },
  { to: '/profile', label: 'Hồ sơ cá nhân' },
];

export function Sidebar() {
  return (
    <aside className="panel sticky top-6 h-[calc(100vh-3rem)] p-6">
      <div className="mb-8 flex items-center gap-3 border-b border-slate-100 pb-6">
        <img src="/logo.png" className="h-10 w-10 rounded-xl" alt="Logo" />
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-flame-600">Flame Cinema</p>
          <h2 className="text-sm font-bold text-ink">NHÂN VIÊN</h2>
        </div>
      </div>

      <div className="rounded-3xl bg-ink px-5 py-6 text-white">
        <p className="text-xs uppercase tracking-[0.3em] text-white/60">Nhân Viên</p>
        <h1 className="mt-3 text-2xl font-semibold">Quầy bán vé</h1>
        <p className="mt-2 text-sm text-white/70">Xử lý bán vé, soát vé và cập nhật combo ngay tại rạp.</p>
      </div>

      <nav className="mt-8 space-y-2">
        {navigation.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `block rounded-2xl px-4 py-3 text-sm font-medium transition ${
                isActive ? 'bg-staff-600 text-white' : 'text-slate-600 hover:bg-staff-50 hover:text-staff-700'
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
