import { useMemo } from 'react';
import { adminApi } from '../api/adminApi.js';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { currency } from '../utils/format.js';
import { Link } from 'react-router-dom';

export function DashboardPage() {
  const statsState = useAsyncData(() => adminApi.getDashboardStats(), []);
  
  const stats = statsState.data || {
    cinemaCount: 0,
    movieCount: 0,
    schedules: { SCHEDULED: 0, CANCELLED: 0, COMPLETED: 0, total: 0 },
    totalRevenue: 0,
    revenueTrend: []
  };

  const maxWeeklyRevenue = useMemo(() => {
    if (!stats.revenueTrend.length) return 1;
    const max = Math.max(...stats.revenueTrend.map(d => d.revenue), 1);
    return max;
  }, [stats.revenueTrend]);

  return (
    <div className="space-y-12 animate-in fade-in duration-700 pb-20">
      {/* Dynamic Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div className="space-y-2">
           <div className="flex items-center gap-3">
              <span className="w-8 h-[3px] bg-flame-600 rounded-full"></span>
              <span className="text-[10px] font-black uppercase text-flame-600 tracking-[0.4em]">Control Center</span>
           </div>
           <h1 className="text-5xl font-black text-ink uppercase tracking-tighter italic leading-none">Bảng điều khiển</h1>
           <p className="text-slate-500 font-medium text-lg">Chào mừng quay trở lại. Hệ thống đang hoạt động ổn định.</p>
        </div>
        
        <div className="flex items-center gap-6">
           <div className="text-right hidden sm:block">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Thời gian hệ thống</p>
              <p className="text-sm font-black text-ink">{new Date().toLocaleTimeString('vi-VN')} — {new Date().toLocaleDateString('vi-VN')}</p>
           </div>
           <div className="h-12 w-[1px] bg-slate-200 hidden sm:block"></div>
           <div className="bg-slate-900 text-white px-8 py-4 rounded-[32px] shadow-2xl flex items-center gap-4 group">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_15px_#10b981]" />
              <p className="text-[10px] font-black uppercase tracking-widest group-hover:text-emerald-400 transition-colors">Server Live: Active</p>
           </div>
        </div>
      </div>

      {/* Primary Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Tổng doanh thu', value: currency(stats.totalRevenue), color: 'bg-emerald-500', bg: 'bg-emerald-50', text: 'text-emerald-600', sub: 'Toàn hệ thống' },
          { label: 'Mạng lưới rạp', value: stats.cinemaCount, color: 'bg-indigo-500', bg: 'bg-indigo-50', text: 'text-indigo-600', sub: 'Cụm rạp đang quản lý' },
          { label: 'Phim hệ thống', value: stats.movieCount, color: 'bg-rose-500', bg: 'bg-rose-50', text: 'text-rose-600', sub: 'Tổng phim khả dụng' },
          { label: 'Lịch trình Active', value: stats.schedules.SCHEDULED, color: 'bg-amber-500', bg: 'bg-amber-50', text: 'text-amber-600', sub: 'Sẵn sàng bán vé' },
        ].map((item, i) => (
          <div key={i} className={`p-8 rounded-[48px] ${item.bg} border border-white shadow-sm relative overflow-hidden group hover:shadow-xl transition-all`}>
             <div className="relative z-10">
                <p className={`text-[10px] font-black ${item.text} opacity-60 uppercase tracking-[0.2em] mb-4`}>{item.label}</p>
                <p className="text-3xl font-black text-ink">{item.value}</p>
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-3 italic">{item.sub}</p>
             </div>
             <div className={`absolute -bottom-4 -right-4 w-24 h-24 ${item.color} opacity-5 rounded-full blur-2xl group-hover:opacity-10 transition-opacity`} />
          </div>
        ))}
      </div>

      {/* Integrated Analytics Section */}
      <div className="bg-white rounded-[64px] border border-slate-100 shadow-2xl p-12 overflow-hidden relative">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-slate-50 rounded-full -mr-64 -mt-64 blur-[120px] pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row gap-16 relative z-10">
          {/* Revenue Bars - Main Focus */}
          <div className="flex-1 space-y-12">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h3 className="text-2xl font-black text-ink uppercase tracking-tighter italic">Hiệu suất kinh doanh</h3>
                <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Biểu đồ doanh thu 7 ngày gần nhất</p>
              </div>
              <div className="flex items-center gap-6">
                 <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Doanh thu</span>
                 </div>
              </div>
            </div>

            <div className="h-80 flex items-end gap-3 px-2">
              {stats.revenueTrend.map((d, i) => {
                const height = (d.revenue / maxWeeklyRevenue) * 100;
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-4 group/bar h-full justify-end">
                    <div className="w-full relative h-full flex items-end">
                      {/* Tooltip */}
                      <div className="absolute -top-12 left-1/2 -translate-x-1/2 opacity-0 group-hover/bar:opacity-100 transition-all bg-slate-900 text-white text-[10px] font-black py-2 px-4 rounded-xl shadow-2xl whitespace-nowrap z-20 pointer-events-none translate-y-2 group-hover/bar:translate-y-0">
                        {currency(d.revenue)}
                        <div className="absolute bottom-[-4px] left-1/2 -translate-x-1/2 w-2 h-2 bg-slate-900 rotate-45"></div>
                      </div>
                      
                      {/* Shadow Bar */}
                      <div className="absolute inset-0 bg-slate-50/50 rounded-t-3xl border border-dashed border-slate-200" />
                      
                      {/* Growth Bar */}
                      <div 
                        className="w-full bg-gradient-to-t from-emerald-600 to-emerald-400 rounded-t-2xl shadow-lg relative overflow-hidden transition-all duration-1000 ease-out group-hover/bar:brightness-110" 
                        style={{ height: `${height || 2}%` }}
                      >
                         <div className="absolute inset-0 bg-white/10 animate-pulse" />
                      </div>
                    </div>
                    <span className={`text-[10px] font-black uppercase tracking-tighter transition-colors ${d.revenue > 0 ? 'text-ink' : 'text-slate-300'}`}>
                      {d.label.split(' ')[1]}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Side Summary - Performance Hub */}
          <div className="w-full lg:w-96 space-y-10">
             <div className="p-10 rounded-[48px] bg-slate-950 text-white shadow-3xl relative overflow-hidden group">
                <div className="absolute -top-12 -right-12 w-48 h-48 bg-flame-500 rounded-full blur-[100px] opacity-20" />
                
                <h4 className="text-[10px] font-black uppercase tracking-[0.3em] mb-10 text-white/30">Trạng thái vận hành</h4>
                
                <div className="space-y-10">
                   {/* Donut Summary Item */}
                   <div className="flex items-center gap-8">
                      <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
                         <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                            {/* Background Circle */}
                            <circle cx="50" cy="50" r="40" className="stroke-white/5 fill-none" strokeWidth="12" />
                            {/* Percentage Circle */}
                            <circle 
                              cx="50" cy="50" r="40" 
                              className="stroke-emerald-500 fill-none transition-all duration-1000" 
                              strokeWidth="12"
                              strokeDasharray={`${(stats.schedules.SCHEDULED / (stats.schedules.total || 1)) * 251.2} 251.2`}
                              strokeLinecap="round"
                            />
                         </svg>
                         <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-xl font-black italic">{Math.round((stats.schedules.SCHEDULED / (stats.schedules.total || 1)) * 100)}%</span>
                         </div>
                      </div>
                      <div className="space-y-2">
                         <p className="text-sm font-black italic">Active Rate</p>
                         <p className="text-[10px] font-bold text-white/40 leading-relaxed uppercase tracking-tighter">Phần trăm suất chiếu sẵn sàng phục vụ khách</p>
                      </div>
                   </div>

                   <div className="space-y-4 pt-10 border-t border-white/10">
                      {[
                        { label: 'Đang mở bán', value: stats.schedules.SCHEDULED, color: 'bg-emerald-500' },
                        { label: 'Đã hủy bỏ', value: stats.schedules.CANCELLED, color: 'bg-rose-500' },
                        { label: 'Đã hoàn thành', value: stats.schedules.COMPLETED, color: 'bg-indigo-500' },
                      ].map((item, i) => (
                        <div key={i} className="flex items-center justify-between">
                           <div className="flex items-center gap-3">
                              <span className={`w-2 h-2 rounded-full ${item.color}`} />
                              <span className="text-[10px] font-black text-white/30 uppercase tracking-widest">{item.label}</span>
                           </div>
                           <span className="text-xs font-black">{item.value} ca</span>
                        </div>
                      ))}
                   </div>
                </div>

                <div className="mt-12">
                   <Link to="/reports" className="w-full h-14 bg-white/10 hover:bg-white/20 transition-colors rounded-2xl flex items-center justify-center text-[10px] font-black uppercase tracking-widest border border-white/5">
                      Xem báo cáo chi tiết
                   </Link>
                </div>
             </div>

             <div className="p-8 rounded-[40px] bg-slate-50 border border-slate-100 flex items-center gap-6 group">
                <div className="w-16 h-16 rounded-2xl bg-white shadow-sm border border-slate-100 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
                   🚀
                </div>
                <div>
                   <p className="text-[10px] font-black text-ink uppercase tracking-widest mb-1">Cơ hội tăng trưởng</p>
                   <p className="text-xs font-bold text-slate-500 italic">Hệ thống gợi ý tăng 15% suất chiếu cuối tuần.</p>
                </div>
             </div>
          </div>
        </div>
      </div>

      {/* Quick Navigation Footer */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
         <Link to="/schedules" className="group h-32 rounded-[40px] bg-white border border-slate-100 shadow-sm hover:shadow-xl transition-all flex items-center justify-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-flame-500 text-white flex items-center justify-center group-hover:rotate-12 transition-transform shadow-lg shadow-flame-200">
               <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
            </div>
            <span className="text-xs font-black text-ink uppercase tracking-widest">Suất chiếu</span>
         </Link>
         <Link to="/movies" className="group h-32 rounded-[40px] bg-white border border-slate-100 shadow-sm hover:shadow-xl transition-all flex items-center justify-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500 text-white flex items-center justify-center group-hover:rotate-12 transition-transform shadow-lg shadow-indigo-200">
               <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" /></svg>
            </div>
            <span className="text-xs font-black text-ink uppercase tracking-widest">Kho phim</span>
         </Link>
         <Link to="/rooms" className="group h-32 rounded-[40px] bg-white border border-slate-100 shadow-sm hover:shadow-xl transition-all flex items-center justify-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center group-hover:rotate-12 transition-transform shadow-lg shadow-emerald-200">
               <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
            </div>
            <span className="text-xs font-black text-ink uppercase tracking-widest">Phòng chiếu</span>
         </Link>
         <Link to="/reports" className="group h-32 rounded-[40px] bg-slate-900 border-none shadow-2xl hover:bg-ink transition-all flex items-center justify-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white text-ink flex items-center justify-center group-hover:scale-110 transition-transform">
               <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
            </div>
            <span className="text-xs font-black text-white uppercase tracking-widest">Phân tích</span>
         </Link>
      </div>
    </div>
  );
}
