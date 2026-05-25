import { useMemo } from 'react';
import { adminApi } from '../api/adminApi.js';
import { Card } from '../components/shared/Card.jsx';
import { DataTable } from '../components/shared/DataTable.jsx';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { currency, percent } from '../utils/format.js';

function DonutChart({ data, total }) {
  let accumulatedAngle = 0;
  const colors = ['#FF3D00', '#6366F1', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899'];

  return (
    <div className="relative w-48 h-48 flex items-center justify-center">
      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
        {data.length === 0 ? (
           <circle cx="50" cy="50" r="40" fill="none" stroke="#e2e8f0" strokeWidth="10" />
        ) : data.length === 1 && data[0].totalRevenue > 0 ? (
          <circle cx="50" cy="50" r="40" fill="none" stroke={colors[0]} strokeWidth="10" />
        ) : (
          data.map((item, index) => {
            const sliceAngle = (item.totalRevenue / (total || 1)) * 360;
            if (sliceAngle === 0) return null;
            const largeArcFlag = sliceAngle > 180 ? 1 : 0;
            const x1 = 50 + 40 * Math.cos((Math.PI * accumulatedAngle) / 180);
            const y1 = 50 + 40 * Math.sin((Math.PI * accumulatedAngle) / 180);
            accumulatedAngle += sliceAngle;
            const x2 = 50 + 40 * Math.cos((Math.PI * accumulatedAngle) / 180);
            const y2 = 50 + 40 * Math.sin((Math.PI * accumulatedAngle) / 180);
            
            return (
              <path
                key={index}
                d={`M 50 50 L ${x1} ${y1} A 40 40 0 ${largeArcFlag} 1 ${x2} ${y2} Z`}
                fill={colors[index % colors.length]}
                className="hover:opacity-80 transition-opacity cursor-pointer stroke-[1] stroke-white"
              />
            );
          })
        )}
        <circle cx="50" cy="50" r="30" fill="white" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Doanh thu</p>
        <p className="text-xs font-black text-ink">{currency(total)}</p>
      </div>
    </div>
  );
}

function OccupancyRadar({ item }) {
  const rate = item.occupancyRate;
  return (
    <div className="bg-white p-6 rounded-[40px] border border-slate-100 shadow-sm group">
      <div className="flex justify-between items-start mb-6">
        <div className="flex-1 min-w-0 pr-2">
          <h4 className="text-sm font-black text-ink uppercase tracking-tight truncate">{item.movieTitle}</h4>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1 truncate">
            {new Date(item.startAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} • {item.roomName}
          </p>
        </div>
        <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase shrink-0 ${
          rate > 80 ? 'bg-rose-100 text-rose-600' : rate > 50 ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600'
        }`}>
          {percent(rate)}
        </div>
      </div>
      <div className="h-3 w-full bg-slate-50 rounded-full overflow-hidden p-0.5 border border-slate-100 shadow-inner">
        <div 
          className={`h-full rounded-full transition-all duration-1000 ${
            rate > 80 ? 'bg-rose-500' : rate > 50 ? 'bg-amber-500' : 'bg-emerald-500'
          }`}
          style={{ width: `${rate}%` }}
        />
      </div>
    </div>
  );
}

export function ReportsPage() {
  const revenueState = useAsyncData(() => adminApi.getRevenueByCinema(), []);
  const topMoviesState = useAsyncData(() => adminApi.getTopMovies({ limit: 10 }), []);
  const occupancyState = useAsyncData(() => adminApi.getOccupancy(), []);
  const bookingTrendState = useAsyncData(() => adminApi.getBookingTrend(), []);
  const ticketTypesState = useAsyncData(() => adminApi.getTicketTypes(), []);

  const revenue = revenueState.data || [];
  const topMovies = topMoviesState.data || [];
  const occupancy = occupancyState.data || [];
  const bookingTrend = bookingTrendState.data || [];
  const ticketTypes = ticketTypesState.data || [];

  const totalRevenue = useMemo(() => revenue.reduce((sum, item) => sum + Number(item.totalRevenue || 0), 0), [revenue]);

  const exportCSV = (data, filename) => {
    if (!data || !data.length) return;
    const headers = Object.keys(data[0]);
    const csvRows = [
      headers.join(','),
      ...data.map(row => headers.map(header => `"${row[header] || ''}"`).join(','))
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-12 animate-in fade-in duration-700 pb-20">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-black text-ink uppercase tracking-tight mb-2 italic">Báo cáo Vận hành</h1>
          <p className="text-slate-500 font-medium">Báo cáo hiệu suất thực tế của hệ thống rạp trong ngày.</p>
        </div>
        <button 
          onClick={() => exportCSV(revenue, 'Bao_cao_doanh_thu_tong_hop')}
          className="bg-slate-900 text-white px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-black transition-all shadow-xl"
        >
          Xuất toàn bộ CSV
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card title="Tỷ trọng Doanh thu" subtitle="Phân bổ doanh thu theo từng cụm rạp.">
          <div className="flex flex-col md:flex-row items-center gap-10 py-6">
            <DonutChart data={revenue} total={totalRevenue} />
            <div className="flex-1 space-y-4 w-full">
               {revenue.length > 0 ? revenue.slice(0, 6).map((item, i) => (
                 <div key={i} className="flex items-center justify-between group">
                    <div className="flex items-center gap-3">
                       <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: ['#FF3D00', '#6366F1', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899'][i % 6] }} />
                       <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest group-hover:text-ink transition-colors line-clamp-1">{item.cinemaName}</span>
                    </div>
                    <span className="text-xs font-black text-ink">{percent((item.totalRevenue / (totalRevenue || 1)) * 100)}</span>
                 </div>
               )) : (
                 <div className="text-center py-6 text-[10px] font-black text-slate-300 uppercase italic">Chưa có giao dịch</div>
               )}
            </div>
          </div>
        </Card>

        <Card title="Lưu lượng đặt vé (24h)" subtitle="Phân tích số lượng vé bán ra theo khung giờ.">
           <div className="h-64 flex items-end gap-1.5 pt-10 px-4 group">
              {bookingTrend.length > 0 ? bookingTrend.map((val, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-3 group/bar h-full">
                   <div className="w-full bg-slate-50 border border-slate-100 rounded-t-xl relative overflow-hidden h-full flex flex-col justify-end">
                      <div 
                        className="w-full bg-gradient-to-t from-indigo-600 to-indigo-400 group-hover:from-flame-500 group-hover:to-flame-400 transition-all duration-700 relative" 
                        style={{ height: `${val.percentage}%` }}
                      >
                         <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-full opacity-0 group-hover/bar:opacity-100 transition-opacity bg-ink text-white text-[8px] font-black px-1.5 py-0.5 rounded mb-1 z-10 pointer-events-none">
                            {val.count} vé
                         </div>
                      </div>
                   </div>
                   <span className="text-[9px] font-black text-slate-300 uppercase tracking-tighter shrink-0">{val.hour}</span>
                </div>
              )) : (
                <div className="w-full h-full flex items-center justify-center text-[10px] font-black text-slate-300 uppercase italic">Đang cập nhật...</div>
              )}
           </div>
        </Card>

        <Card title="Cấu trúc Vé" subtitle="Tỷ lệ phân phối theo hạng ghế.">
           <div className="space-y-8 py-4">
              {ticketTypes.map((t, i) => (
                <div key={i} className="space-y-4">
                   <div className="flex justify-between items-end">
                      <div>
                         <h4 className="text-xs font-black text-ink uppercase tracking-tight">{t.type}</h4>
                         <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{t.count} vé đã xuất</p>
                      </div>
                      <span className="text-lg font-black text-ink">{percent(t.percentage)}</span>
                   </div>
                   <div className="h-4 bg-slate-50 border border-slate-100 rounded-full overflow-hidden p-1 shadow-inner">
                      <div 
                        className={`h-full rounded-full transition-all duration-1000 ${
                          t.type === 'VIP' ? 'bg-amber-400' : t.type === 'COUPLE' ? 'bg-rose-400' : 'bg-indigo-400'
                        }`} 
                        style={{ width: `${t.percentage}%` }} 
                      />
                   </div>
                </div>
              ))}
              {!ticketTypes.length && <p className="text-sm font-black text-slate-300 uppercase tracking-widest text-center py-10">Không có dữ liệu vé</p>}
           </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
         <Card title="Xếp hạng Phim Hot" subtitle="Top 5 phim có lượt xem cao nhất.">
            <div className="space-y-8 py-4">
               {topMovies.length > 0 ? topMovies.slice(0, 5).map((movie, i) => (
                 <div key={i} className="group">
                    <div className="flex justify-between items-center mb-2">
                       <span className="text-xs font-black text-ink uppercase tracking-tight">{movie.movieTitle}</span>
                       <span className="text-xs font-black text-slate-400 uppercase tracking-widest">{movie.ticketsSold} vé</span>
                    </div>
                    <div className="h-3 bg-slate-50 border border-slate-100 rounded-full overflow-hidden p-0.5">
                       <div 
                        className="h-full bg-gradient-to-r from-flame-600 to-flame-400 transition-all duration-1000 rounded-full shadow-lg" 
                        style={{ width: `${Math.min(movie.ticketsSold * (100 / (topMovies[0]?.ticketsSold || 1)), 100)}%` }}
                       />
                    </div>
                 </div>
               )) : (
                 <div className="text-center py-10 text-[10px] font-black text-slate-300 uppercase italic">Chưa có xếp hạng phim</div>
               )}
            </div>
         </Card>

         <Card title="Trạng thái Lấp đầy (Hôm nay)" subtitle="Dữ liệu suất chiếu diễn ra trong ngày.">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4">
               {occupancy.length > 0 ? occupancy.slice(0, 4).map((item, i) => (
                 <OccupancyRadar key={i} item={item} />
               )) : (
                 <div className="col-span-full h-full flex flex-col items-center justify-center text-center p-14 bg-slate-50 rounded-[40px] border border-dashed border-slate-200">
                    <p className="text-xs font-black text-slate-300 uppercase tracking-[0.2em] italic">Không có suất chiếu trong ngày hôm nay</p>
                 </div>
               )}
            </div>
         </Card>
      </div>

      <div className="bg-white rounded-[64px] border border-slate-100 p-10 md:p-14 shadow-xl">
         <h2 className="text-2xl font-black text-ink uppercase tracking-tight mb-8">Bảng kê Doanh thu Chi tiết</h2>
         <DataTable 
          rowKey="cinemaId" 
          columns={[
            { 
              key: 'cinemaName', 
              label: 'Cụm rạp hệ thống',
              render: (r) => <span className="font-black text-ink uppercase tracking-tight">{r.cinemaName}</span>
            },
            { 
              key: 'totalRevenue', 
              label: 'Tổng Doanh thu', 
              render: (r) => <span className="text-lg font-black text-emerald-600">{currency(r.totalRevenue)}</span> 
            },
            { 
              key: 'paymentCount', 
              label: 'Tổng hóa đơn', 
              render: (r) => <span className="font-bold text-slate-400 uppercase tracking-widest text-[10px]">{r.paymentCount} bills</span> 
            },
            {
              key: 'action',
              label: 'Vận hành',
              render: (r) => (
                <button 
                  onClick={() => exportCSV([r], `Doanh_thu_${r.cinemaName.replace(/\s+/g, '_')}`)}
                  className="text-[9px] font-black uppercase text-flame-500 tracking-widest hover:underline"
                >
                  Xuất file CSV
                </button>
              )
            }
          ]} 
          rows={revenue} 
         />
      </div>
    </div>
  );
}
