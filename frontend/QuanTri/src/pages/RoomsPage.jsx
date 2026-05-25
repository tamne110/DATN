import { useEffect, useState } from 'react';
import { adminApi } from '../api/adminApi.js';
import { RoomForm } from '../components/forms/RoomForm.jsx';
import { Button } from '../components/shared/Button.jsx';
import { DataTable } from '../components/shared/DataTable.jsx';
import { LoadingState } from '../components/shared/LoadingState.jsx';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { resolveUrl } from '../utils/format.js';

export function RoomsPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [filterCinemaId, setFilterCinemaId] = useState('');

  // Gọi API lấy danh sách cụm rạp để hiển thị trong filter và form
  const { data: cinemasData } = useAsyncData(() => adminApi.getCinemas({ limit: 100 }), []);
  const { data: roomsData, loading, refresh } = useAsyncData(
    () => adminApi.getRooms({ cinemaId: filterCinemaId }),
    [filterCinemaId]
  );

  const cinemas = cinemasData?.items || [];
  const rooms = roomsData || [];

  const handleAddNew = () => {
    setSelectedRoom(null);
    setIsModalOpen(true);
  };

  const handleEdit = (room) => {
    setSelectedRoom(room);
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Xác nhận xóa phòng chiếu? Thao tác này sẽ xóa toàn bộ sơ đồ ghế liên quan.')) return;
    try {
      await adminApi.deleteRoom(id);
      await refresh();
    } catch (err) {
      alert('Lỗi: ' + err.message);
    }
  };

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    try {
      if (selectedRoom) {
        await adminApi.updateRoom(selectedRoom.id, payload);
      } else {
        await adminApi.createRoom(payload);
      }
      setIsModalOpen(false);
      await refresh();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    { key: 'name', label: 'Cơ sở hạ tầng', render: (row) => (
      <div className="flex items-center gap-4">
        <div className={`w-14 h-14 rounded-2xl overflow-hidden flex items-center justify-center font-black text-white shadow-lg ${
          row.roomType === 'IMAX' ? 'bg-gradient-to-br from-indigo-500 to-blue-700' :
          row.roomType === 'FOUR_DX' ? 'bg-gradient-to-br from-purple-500 to-indigo-700' :
          row.roomType === 'VIP' ? 'bg-gradient-to-br from-amber-400 to-amber-600' :
          'bg-gradient-to-br from-slate-500 to-slate-700'
        }`}>
          {row.imageUrl ? (
            <img src={resolveUrl(row.imageUrl)} className="w-full h-full object-cover" alt={row.name} />
          ) : (
            row.name.charAt(0)
          )}
        </div>
        <div>
          <p className="font-black text-ink uppercase tracking-tight text-sm">{row.name}</p>
          <p className="text-[10px] font-bold text-slate-400 font-mono italic tracking-tighter">Code: {row.code}</p>
        </div>
      </div>
    ) },
    { key: 'cinema', label: 'Cụm rạp', render: (row) => (
      <p className="text-xs font-bold text-slate-500 uppercase tracking-tight">{row.cinema?.name}</p>
    ) },
    { key: 'type', label: 'Thông số kỹ thuật', render: (row) => (
      <div className="flex gap-4">
        <div className="text-center">
          <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Loại</p>
          <p className={`text-[10px] font-black uppercase tracking-tighter ${
            row.roomType === 'IMAX' ? 'text-blue-500' :
            row.roomType === 'FOUR_DX' ? 'text-indigo-500' :
            row.roomType === 'VIP' ? 'text-amber-500' :
            'text-slate-500'
          }`}>{row.roomType}</p>
        </div>
        <div className="text-center border-l border-slate-100 pl-4">
          <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Quy mô</p>
          <p className="text-xs font-black text-ink">{row.totalRows}x{row.totalColumns} ({row.totalRows * row.totalColumns})</p>
        </div>
      </div>
    ) },
    { key: 'status', label: 'Vận hành', render: (row) => (
      <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${row.isActive ? 'bg-emerald-50 text-emerald-600 border border-emerald-100 shadow-sm' : 'bg-slate-100 text-slate-500 border border-slate-200'}`}>
        {row.isActive ? 'Sẵn sàng' : 'Bảo trì'}
      </span>
    ) },
    { key: 'action', label: 'Quản trị', render: (row) => (
      <div className="flex gap-2">
        <button 
          onClick={() => handleEdit(row)}
          className="p-2 rounded-xl bg-slate-50 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 transition shadow-sm"
          title="Chỉnh sửa cấu hình"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
        </button>
        <button 
          onClick={() => handleDelete(row.id)}
          className="p-2 rounded-xl bg-slate-50 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition shadow-sm"
          title="Xóa phòng"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
        </button>
      </div>
    ) },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-3xl font-black text-ink uppercase tracking-tight">Quản lý phòng chiếu</h2>
          <p className="text-sm font-medium text-slate-500 italic">Thiết lập cấu hình phòng, số lượng hàng ghế và sơ đồ Sweetbox.</p>
        </div>
        <div className="flex flex-wrap gap-4">
           <div className="relative group min-w-[200px]">
              <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
              </div>
              <select 
                className="field !px-10 !text-xs font-black uppercase tracking-widest !bg-white border-2 border-slate-100 hover:border-flame-200 transition-colors cursor-pointer"
                value={filterCinemaId}
                onChange={(e) => setFilterCinemaId(e.target.value)}
              >
                <option value="">🎯 Tất cả hệ thống</option>
                {cinemas.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
           </div>
           <Button onClick={handleAddNew} className="!rounded-2xl px-8 font-black uppercase tracking-widest shadow-xl shadow-flame-100 py-3.5">
             Tạo phòng mới
           </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        <div className="lg:col-span-3">
          {loading ? (
            <LoadingState />
          ) : (
            <div className="panel p-0 overflow-hidden border-none shadow-2xl bg-white/80 backdrop-blur-md">
              <DataTable 
                columns={columns} 
                rows={rooms} 
                emptyTitle="Chưa có phòng chiếu" 
                emptyDescription={filterCinemaId ? "Cụm rạp này hiện chưa có phòng chiếu nào." : "Bắt đầu bằng cách tạo một phòng chiếu mới cho cụm rạp của bạn."} 
              />
            </div>
          )}
        </div>

        <div className="lg:col-span-1 space-y-6">
           <div className="panel p-8 rounded-[40px] border-none shadow-xl bg-ink text-white relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 blur-3xl rounded-full"></div>
              <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-400 mb-6">Thống kê hạ tầng</h4>
              <div className="space-y-6">
                 <div className="flex items-center justify-between">
                    <div>
                      <p className="text-3xl font-black">{rooms.length}</p>
                      <p className="text-[10px] text-white/50 uppercase font-bold tracking-widest">Tổng số phòng</p>
                    </div>
                    <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-indigo-400">
                       <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                    </div>
                 </div>
                 <div className="flex items-center justify-between">
                    <div>
                      <p className="text-3xl font-black text-indigo-400">{rooms.reduce((acc, r) => acc + (r.totalRows * r.totalColumns), 0)}</p>
                      <p className="text-[10px] text-white/50 uppercase font-bold tracking-widest">Năng lực phục vụ (Ghế)</p>
                    </div>
                    <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-indigo-500">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                    </div>
                 </div>
              </div>
           </div>

           <div className="panel p-8 rounded-[40px] border-none shadow-xl bg-white border border-slate-100">
              <h5 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-4">Các loại phòng hỗ trợ</h5>
              <div className="space-y-4">
                 <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600 font-black text-[10px]">IMAX</div>
                    <div>
                       <p className="text-[10px] font-black text-ink uppercase">IMAX Experience</p>
                       <p className="text-[9px] text-slate-400 uppercase font-bold">Âm thanh & màn chiếu lớn</p>
                    </div>
                 </div>
                 <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600 font-black text-[10px]">GOLD</div>
                    <div>
                       <p className="text-[10px] font-black text-ink uppercase">Gold Class (VIP)</p>
                       <p className="text-[9px] text-slate-400 uppercase font-bold">Ghế da & phục vụ tại chỗ</p>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
          <div className="panel w-full max-w-6xl max-h-[90vh] overflow-y-auto p-10 rounded-[48px] relative z-10 border-none shadow-[0_40px_100px_rgba(0,0,0,0.4)] animate-in zoom-in-95 duration-300 custom-scrollbar bg-white">
             <div className="flex items-center justify-between mb-8">
                <div>
                   <p className="text-[10px] font-black uppercase tracking-[0.4em] text-indigo-600 block mb-1">Cấu hình kỹ thuật</p>
                   <h2 className="text-3xl font-black text-ink tracking-tighter uppercase">{selectedRoom ? 'Cập nhật phòng' : 'Thiết lập phòng mới'}</h2>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition flex items-center justify-center">
                   <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
             </div>
             <RoomForm cinemas={cinemas} initialValues={selectedRoom} onSubmit={handleSubmit} submitting={submitting} />
          </div>
        </div>
      )}
    </div>
  );
}
