import { useState } from 'react';
import { adminApi } from '../api/adminApi.js';
import { DataTable } from '../components/shared/DataTable.jsx';
import { LoadingState } from '../components/shared/LoadingState.jsx';
import { Button } from '../components/shared/Button.jsx';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { shortDate, resolveUrl } from '../utils/format.js';

export function AccountsPage() {
  const [busyId, setBusyId] = useState('');
  const { data, loading, error, refresh } = useAsyncData(() => adminApi.getUsers({ limit: 100 }), []);

  const users = data?.items || [];

  const handleRoleChange = async (userId, role) => {
    setBusyId(userId);
    try {
      await adminApi.updateUserRole(userId, role);
      await refresh();
    } catch (err) {
      alert(err.message);
    } finally {
      setBusyId('');
    }
  };

  const handleStatusToggle = async (user) => {
    setBusyId(user.id);
    try {
      if (user.status === 'BLOCKED') {
        await adminApi.unbanUser(user.id);
      } else {
        if (!window.confirm(`Bạn có chắc chắn muốn khóa tài khoản của ${user.fullName}?`)) return;
        await adminApi.banUser(user.id);
      }
      await refresh();
    } catch (err) {
      alert(err.message);
    } finally {
      setBusyId('');
    }
  };

  const columns = [
    { key: 'user', label: 'Người dùng', render: (row) => (
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 rounded-2xl overflow-hidden bg-slate-100 border border-white shadow-sm flex-shrink-0">
          {row.avatarUrl ? (
            <img src={resolveUrl(row.avatarUrl)} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-tr from-slate-200 to-slate-100 text-slate-500 font-bold text-sm uppercase">
              {row.fullName.charAt(0)}
            </div>
          )}
        </div>
        <div>
          <p className="font-bold text-ink leading-tight">{row.fullName}</p>
          <p className="text-[11px] text-slate-500 font-medium mt-0.5 lowercase">{row.email || row.phoneNumber || 'N/A'}</p>
        </div>
      </div>
    )},
    { key: 'role', label: 'Vai trò / Quyền hạn', render: (row) => (
      <div className="relative group">
        <select 
          className="field !py-2 !px-3 !text-xs font-bold uppercase tracking-wider bg-slate-50 border-slate-100 min-w-[140px] appearance-none cursor-pointer hover:border-flame-400 transition-colors"
          value={row.role} 
          onChange={(e) => handleRoleChange(row.id, e.target.value)} 
          disabled={busyId === row.id}
        >
          <option value="ADMIN">Quản trị viên</option>
          <option value="STAFF">Nhân viên rạp</option>
          <option value="CUSTOMER">Khách hàng</option>
        </select>
        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
           <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" /></svg>
        </div>
      </div>
    ) },
    { key: 'status', label: 'Trạng thái', render: (row) => (
      <div className="flex items-center gap-2">
        <span className={`w-2 h-2 rounded-full ${row.status === 'BLOCKED' ? 'bg-rose-500 animate-pulse' : 'bg-emerald-500'}`}></span>
        <span className={`text-[10px] font-black uppercase tracking-widest ${row.status === 'BLOCKED' ? 'text-rose-600' : 'text-emerald-600'}`}>
          {row.status === 'BLOCKED' ? 'Đã khóa' : 'Hoạt động'}
        </span>
      </div>
    ) },
    { key: 'createdAt', label: 'Ngày tham gia', render: (row) => (
      <span className="text-[12px] font-medium text-slate-500">{shortDate(row.createdAt)}</span>
    ) },
    { key: 'action', label: 'Thao tác', render: (row) => (
      <button 
        onClick={() => handleStatusToggle(row)}
        disabled={busyId === row.id}
        className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-tighter transition shadow-sm ${
          row.status === 'BLOCKED' 
            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white' 
            : 'bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white'
        } disabled:opacity-50`}
      >
        {busyId === row.id ? '...' : (row.status === 'BLOCKED' ? 'Mở khóa' : 'Khóa tài khoản')}
      </button>
    ) },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-3xl font-black text-ink uppercase tracking-tight">Quản lý định danh</h2>
          <p className="text-sm font-medium text-slate-500 italic">Kiểm soát phân quyền role (Admin/Staff/Customer) và tình trạng bảo mật của toàn bộ người dùng.</p>
        </div>
        <div className="flex gap-4">
           <div className="panel !py-3 !px-6 flex items-center gap-3">
              <span className="text-[10px] font-black text-slate-400 uppercase">Tổng tài khoản</span>
              <span className="text-xl font-black text-flame-600">{users.length}</span>
           </div>
        </div>
      </div>

      <div className="grid gap-6">
        {loading ? (
          <LoadingState />
        ) : (
          <div className="panel p-0 overflow-hidden border-none shadow-2xl bg-white/80 backdrop-blur-sm">
            <DataTable 
              columns={columns} 
              rows={users} 
              emptyTitle="Chưa có dữ liệu tài khoản" 
              emptyDescription="Dường như chưa có người dùng nào đăng ký hoặc được khởi tạo." 
            />
          </div>
        )}

        <div className="panel p-8 rounded-[40px] bg-gradient-to-br from-slate-900 to-ink text-white shadow-2xl border-none relative overflow-hidden">
           <div className="absolute top-0 right-0 w-64 h-64 bg-flame-500/10 blur-[100px] rounded-full"></div>
           <div className="grid md:grid-cols-3 gap-8 relative z-10">
              <div className="space-y-3">
                 <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center text-flame-400">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                 </div>
                 <h4 className="font-black uppercase tracking-tight">Quyền Admin</h4>
                 <p className="text-xs text-white/50 leading-relaxed italic">Cho phép quyền truy cập toàn bộ chức năng, bao gồm cả quản lý tài khoản và báo cáo doanh thu tối mật.</p>
              </div>
              <div className="space-y-3">
                 <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center text-emerald-400">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                 </div>
                 <h4 className="font-black uppercase tracking-tight">Quyền Staff</h4>
                 <p className="text-xs text-white/50 leading-relaxed italic">Cho phép nhân viên bán vé tại quầy, kiểm tra suất chiếu và thanh toán dịch vụ nhưng hạn chế xem báo cáo tổng.</p>
              </div>
              <div className="space-y-3">
                 <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center text-sky-400">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                 </div>
                 <h4 className="font-black uppercase tracking-tight">Quyền Customer</h4>
                 <p className="text-xs text-white/50 leading-relaxed italic">Khách hàng thông thường, chỉ có thể sử dụng App đặt vé và quản lý lịch sử giao dịch cá nhân.</p>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
