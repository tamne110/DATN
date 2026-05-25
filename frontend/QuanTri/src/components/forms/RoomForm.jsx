import { useEffect, useMemo, useState } from 'react';
import { adminApi } from '../../api/adminApi.js';
import { Button } from '../shared/Button.jsx';
import { resolveUrl } from '../../utils/format.js';

const initialState = {
  cinemaId: '',
  code: '',
  name: '',
  roomType: 'STANDARD',
  imageUrl: '',
  totalRows: 8,
  totalColumns: 12,
  regenerateSeatMap: true,
  isActive: true,
};

// Utility to convert flat seat overwrites to backend rules
const calculateLayoutRules = (overwrites, totalRows, totalColumns) => {
  const vipRowsArr = [];
  const vipRanges = [];
  const coupleRanges = [];

  for (let r = 0; r < totalRows; r++) {
    const rowLabel = String.fromCharCode(65 + r);
    const rowSeats = [];
    for (let c = 1; c <= totalColumns; c++) {
      rowSeats.push({ col: c, type: overwrites[`${rowLabel}${c}`] || 'STANDARD' });
    }

    const isFullVip = rowSeats.every(s => s.type === 'VIP');
    if (isFullVip) {
      vipRowsArr.push(rowLabel);
    } else {
      let currentRange = null;
      rowSeats.forEach((s, idx) => {
        if (s.type === 'VIP') {
          if (!currentRange) currentRange = { rowLabel, fromColumn: s.col, toColumn: s.col };
          else currentRange.toColumn = s.col;
        } else {
          if (currentRange) {
            vipRanges.push(currentRange);
            currentRange = null;
          }
        }
        if (idx === rowSeats.length - 1 && currentRange) vipRanges.push(currentRange);
      });
    }

    let currentCoupleRange = null;
    rowSeats.forEach((s, idx) => {
      if (s.type === 'COUPLE') {
        if (!currentCoupleRange) currentCoupleRange = { rowLabel, fromColumn: s.col, toColumn: s.col };
        else currentCoupleRange.toColumn = s.col;
      } else {
        if (currentCoupleRange) {
          coupleRanges.push(currentCoupleRange);
          currentCoupleRange = null;
        }
      }
      if (idx === rowSeats.length - 1 && currentCoupleRange) coupleRanges.push(currentCoupleRange);
    });
  }

  return { vipRows: vipRowsArr, vipRanges, coupleRanges };
};

// Reconstruct visual layout from existing seats
const parseLayoutFromSeats = (seats) => {
  const overwrites = {};
  if (!seats || !Array.isArray(seats)) return overwrites;
  seats.forEach(seat => {
    overwrites[`${seat.rowLabel}${seat.columnNumber}`] = seat.seatType;
  });
  return overwrites;
};

export function RoomForm({ cinemas, initialValues, onSubmit, submitting }) {
  const [form, setForm] = useState(initialState);
  const [seatOverwrites, setSeatOverwrites] = useState({});
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (initialValues) {
      // Pick only the fields needed for the form to avoid sending objects/arrays to simple fields
      setForm({
        cinemaId: initialValues.cinemaId || '',
        code: initialValues.code || '',
        name: initialValues.name || '',
        roomType: initialValues.roomType || 'STANDARD',
        imageUrl: initialValues.imageUrl || '',
        totalRows: initialValues.totalRows || 8,
        totalColumns: initialValues.totalColumns || 12,
        isActive: initialValues.isActive ?? true,
        regenerateSeatMap: false 
      });
      // Use the actual 'seats' array to ensure the visual state matches exactly what's in the DB
      if (initialValues.seats && initialValues.seats.length > 0) {
        setSeatOverwrites(parseLayoutFromSeats(initialValues.seats));
      } else {
        setSeatOverwrites({});
      }
    } else {
      setForm({ ...initialState, cinemaId: cinemas?.[0]?.id || '' });
      setSeatOverwrites({});
    }
  }, [initialValues, cinemas]);

  const previewMatrix = useMemo(() => {
    return Array.from({ length: Number(form.totalRows) || 0 }, (_, rowIndex) => {
      const rowLabel = String.fromCharCode(65 + rowIndex);
      return Array.from({ length: Number(form.totalColumns) || 0 }, (_, columnIndex) => {
        const columnNumber = columnIndex + 1;
        const id = `${rowLabel}${columnNumber}`;
        return { id, label: id, type: seatOverwrites[id] || 'STANDARD' };
      });
    });
  }, [form.totalRows, form.totalColumns, seatOverwrites]);

  const toggleSeatType = (seatId) => {
    setSeatOverwrites(prev => {
      const next = { ...prev };
      const current = next[seatId] || 'STANDARD';
      if (current === 'STANDARD') next[seatId] = 'VIP';
      else if (current === 'VIP') next[seatId] = 'COUPLE';
      else delete next[seatId];
      return next;
    });
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const data = await adminApi.uploadMovieFile(file);
      setForm(prev => ({ ...prev, imageUrl: data.url }));
    } catch (err) {
      alert('Tải ảnh thất bại: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const finalValue = type === 'checkbox' ? checked : value;

    setForm((prev) => {
      const next = { ...prev, [name]: finalValue };
      // Auto-generate code based on name initials ONLY for new rooms
      if (name === 'name' && !initialValues) {
        const initials = value.split(' ').filter(w => w).map(w => w[0]).join('').toUpperCase();
        next.code = (initials || 'R') + '-' + (Math.floor(Math.random() * 90) + 10);
      }
      return next;
    });
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    const seatLayoutRules = calculateLayoutRules(seatOverwrites, form.totalRows, form.totalColumns);
    onSubmit({
      ...form,
      totalRows: Number(form.totalRows),
      totalColumns: Number(form.totalColumns),
      seatLayoutRules,
    });
  };

  const seatStyles = {
    STANDARD: 'bg-slate-50 text-slate-400 border-slate-200 hover:border-slate-400',
    VIP: 'bg-amber-50 text-amber-600 border-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.2)] hover:bg-amber-100',
    COUPLE: 'bg-rose-50 text-rose-600 border-rose-300 shadow-[0_0_15px_rgba(225,29,72,0.2)] hover:bg-rose-100',
  };

  return (
    <form className="space-y-8 animate-in fade-in duration-500" onSubmit={handleFormSubmit}>
      <div className="grid gap-8 lg:grid-cols-[400px_1fr]">
        <div className="space-y-6">
           <div className="space-y-2">
              <label className="label text-[10px] uppercase tracking-widest font-black text-slate-400">Hình ảnh phòng chiếu</label>
              <div className="relative group aspect-[16/9] rounded-[32px] overflow-hidden bg-slate-100 border-2 border-dashed border-slate-200 hover:border-indigo-400 transition-colors">
                {form.imageUrl ? (
                  <>
                    <img src={resolveUrl(form.imageUrl)} className="w-full h-full object-cover" alt="Room" />
                    <div className="absolute inset-0 bg-indigo-900/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                       <p className="text-white text-xs font-black uppercase tracking-[0.2em]">Thay đổi ảnh</p>
                    </div>
                  </>
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400">
                     <svg className="w-8 h-8 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                     <p className="text-[10px] font-black uppercase tracking-widest text-center px-4">Click hoặc kéo thả ảnh phòng vào đây</p>
                  </div>
                )}
                <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handleImageUpload} disabled={uploading || submitting} accept="image/*" />
                {uploading && (
                  <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center">
                     <svg className="w-6 h-6 animate-spin text-indigo-600" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                  </div>
                )}
              </div>
           </div>

           <div className="p-8 rounded-[40px] bg-slate-50 border border-slate-100 space-y-6">
              <h5 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 pb-2 border-b border-slate-200">Thông tin cơ bản</h5>
              <div className="space-y-4">
                 <div className="space-y-2">
                    <label className="label text-[10px] uppercase font-black text-slate-400">Hệ thống rạp</label>
                    <select className="field font-bold" name="cinemaId" value={form.cinemaId} onChange={handleChange} required>
                       <option value="">-- Chọn rạp --</option>
                       {cinemas.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                 </div>
                 <div className="space-y-2">
                    <label className="label text-[10px] uppercase font-black text-slate-400">Loại công nghệ</label>
                    <select className="field font-bold" name="roomType" value={form.roomType} onChange={handleChange}>
                       <option value="STANDARD">⭐ Standard 2D</option>
                       <option value="VIP">💎 Gold Class VIP</option>
                       <option value="IMAX">🎬 IMAX Experience</option>
                       <option value="FOUR_DX">🎢 4DX Motion</option>
                    </select>
                 </div>
                 <div className="space-y-2">
                    <label className="label text-[10px] uppercase font-black text-slate-400">Tên & Mã định danh</label>
                    <div className="grid grid-cols-2 gap-2">
                       <input className="field font-black" name="name" value={form.name} onChange={handleChange} placeholder="Phòng 01" required />
                       <input className="field font-mono text-[10px] bg-slate-100" name="code" value={form.code} onChange={handleChange} placeholder="CODE" readOnly={!!initialValues} />
                    </div>
                 </div>
              </div>

              <h5 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 pt-4 pb-2 border-b border-slate-200">Quy mô phòng</h5>
              <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-2">
                    <label className="label text-[10px] uppercase font-black text-slate-400">Số hàng (A-Z)</label>
                    <input className="field text-center font-black" type="number" name="totalRows" value={form.totalRows} onChange={handleChange} min="1" max="26" />
                 </div>
                 <div className="space-y-2">
                    <label className="label text-[10px] uppercase font-black text-slate-400">Ghế/Hàng</label>
                    <input className="field text-center font-black" type="number" name="totalColumns" value={form.totalColumns} onChange={handleChange} min="1" max="30" />
                 </div>
              </div>

              <div className="space-y-4 pt-4">
                 <label className="flex items-center gap-3 cursor-pointer group">
                    <input type="checkbox" name="isActive" checked={form.isActive} onChange={handleChange} className="sr-only peer" />
                    <div className="w-10 h-5 bg-slate-200 rounded-full peer peer-checked:bg-emerald-500 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-5 relative" />
                    <span className="text-[10px] font-black uppercase text-slate-500">Đang hoạt động</span>
                 </label>
                 <label className="flex items-center gap-3 cursor-pointer group">
                    <input type="checkbox" name="regenerateSeatMap" checked={form.regenerateSeatMap} onChange={handleChange} className="sr-only peer" />
                    <div className="w-10 h-5 bg-slate-200 rounded-full peer peer-checked:bg-indigo-500 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-5 relative" />
                    <span className="text-[10px] font-black uppercase text-slate-500">Làm mới sơ đồ ghế</span>
                 </label>
              </div>
           </div>

           <div className="p-8 rounded-[40px] bg-ink text-white space-y-4 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-flame-500/20 blur-3xl rounded-full" />
              <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-flame-400">Hướng dẫn nhanh</h5>
              <ul className="text-[10px] space-y-2 text-white/60 font-medium list-disc pl-4 leading-relaxed">
                 <li>Click vào ghế để đổi: <span className="text-white">Thường ➔ VIP ➔ Đôi</span></li>
                 <li><span className="text-amber-400 font-bold">Màu Vàng</span>: Ghế hạng thương gia (VIP)</li>
                 <li><span className="text-rose-400 font-bold">Màu Hồng</span>: Ghế đôi (Sweetbox/Couple)</li>
              </ul>
           </div>
        </div>

        <div className="flex flex-col">
           <div className="flex-1 rounded-[48px] bg-slate-100/50 border-2 border-dashed border-slate-200 p-10 flex flex-col min-h-[600px]">
              <div className="mb-12">
                 <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-4">
                       <div className="w-1 h-8 bg-flame-500 rounded-full" />
                       <h3 className="text-2xl font-black text-ink uppercase tracking-tighter">Sơ đồ thiết kế</h3>
                    </div>
                    <div className="flex gap-4">
                       <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-slate-200">
                          <div className="w-2 h-2 rounded-full bg-slate-300" />
                          <span className="text-[9px] font-black text-slate-500">NORMAL</span>
                       </div>
                       <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-100 border border-amber-200">
                          <div className="w-2 h-2 rounded-full bg-amber-500" />
                          <span className="text-[9px] font-black text-amber-600">VIP</span>
                       </div>
                       <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-rose-100 border border-rose-200">
                          <div className="w-2 h-2 rounded-full bg-rose-500" />
                          <span className="text-[9px] font-black text-rose-600">COUPLE</span>
                       </div>
                    </div>
                 </div>

                 <div className="relative mb-16">
                    <div className="w-full h-2 rounded-full bg-white shadow-sm overflow-hidden flex">
                       <div className="flex-1 bg-gradient-to-r from-slate-200 via-flame-400 to-slate-200" />
                    </div>
                    <div className="absolute -top-1 left-1/2 -translate-x-1/2 px-6 py-1 bg-white rounded-full text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] shadow-sm">
                       SCREEN
                    </div>
                 </div>
              </div>

              <div className="flex-1 overflow-auto custom-scrollbar pr-4">
                 <div className="space-y-4 min-w-max pb-8 text-center">
                    {previewMatrix.map((row, rowIndex) => (
                      <div key={rowIndex} className="flex items-center justify-center gap-4">
                        <div className="w-8 text-[11px] font-black text-slate-400 text-right">{String.fromCharCode(65 + rowIndex)}</div>
                        <div className="flex gap-2.5">
                          {row.map((seat) => (
                            <button 
                              type="button"
                              key={seat.id} 
                              onClick={() => toggleSeatType(seat.id)}
                              className={`w-10 h-10 rounded-xl flex items-center justify-center text-[10px] font-black border-2 transition-all hover:scale-110 active:scale-95 ${seatStyles[seat.type]}`}
                            >
                              {seat.label}
                            </button>
                          ))}
                        </div>
                        <div className="w-8 text-[11px] font-black text-slate-400 text-left">{String.fromCharCode(65 + rowIndex)}</div>
                      </div>
                    ))}
                 </div>
              </div>
           </div>

           <div className="mt-8 flex justify-end gap-4">
              <Button 
                type="submit" 
                disabled={submitting} 
                className="px-16 !rounded-3xl font-black uppercase tracking-widest shadow-[0_20px_40px_rgba(255,61,0,0.2)] py-5 active:scale-95 transition-transform"
              >
                {submitting ? 'Vui lòng đợi...' : initialValues ? 'Cập nhật sơ đồ kỹ thuật' : 'Khởi tạo phòng máy'}
              </Button>
           </div>
        </div>
      </div>
    </form>
  );
}
