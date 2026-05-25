import { useEffect, useMemo, useState } from 'react';
import { adminApi } from '../../api/adminApi.js';
import { Button } from '../shared/Button.jsx';
import { resolveUrl } from '../../utils/format.js';

const initialState = {
  cinemaId: '',
  movieId: '',
  roomId: '',
  cleaningBufferMinutes: 20,
  basePrice: 90000,
};

function buildDateRange(releaseDate, endDate) {
  if (!releaseDate || !endDate) return [];
  const start = new Date(releaseDate);
  const end = new Date(endDate);
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const dates = [];
  const cursor = new Date(Math.max(start.getTime(), today.getTime()));
  while (cursor <= end) {
    const y = cursor.getFullYear();
    const m = String(cursor.getMonth() + 1).padStart(2, '0');
    const d = String(cursor.getDate()).padStart(2, '0');
    dates.push(`${y}-${m}-${d}`);
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

function toVNTime(isoStr) {
  return new Date(isoStr).toLocaleTimeString('vi-VN', {
    hour: '2-digit', minute: '2-digit', hour12: false,
    timeZone: 'Asia/Ho_Chi_Minh',
  });
}

function toVNDate(isoStr) {
  return new Date(isoStr).toLocaleDateString('vi-VN', {
    weekday: 'short', day: '2-digit', month: '2-digit',
    timeZone: 'Asia/Ho_Chi_Minh',
  });
}

function toVNIsoDate(isoStr) {
  const d = new Date(isoStr);
  return d.toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }); // YYYY-MM-DD
}

function formatDateLabel(iso) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = new Date(`${iso}T00:00:00+07:00`);
  const isToday = d.toDateString() === today.toDateString();
  const label = d.toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit' });
  return isToday ? `Hôm nay · ${label}` : label;
}

// ─── ExistingScheduleCard ──────────────────────────────────────────────────────
function ExistingScheduleCard({ dateIso, times }) {
  return (
    <div className="p-4 rounded-[20px] bg-white border border-slate-100 shadow-sm">
      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">
        {formatDateLabel(dateIso)}
      </p>
      <div className="flex flex-wrap gap-2">
        {times.map((t, i) => (
          <span key={i} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 text-white text-xs font-black">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
            {t.start} – {t.end}
          </span>
        ))}
      </div>
    </div>
  );
}

// ─── Main Form ─────────────────────────────────────────────────────────────────
export function ScheduleForm({ movies, cinemas, initialValues, onSubmit, submitting }) {
  const [form, setForm] = useState(initialState);
  const [rooms, setRooms] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(false);

  // Existing schedules for movie+room combo
  const [existingSchedules, setExistingSchedules] = useState([]);
  const [loadingExisting, setLoadingExisting] = useState(false);

  // New schedule selections
  const [selectedDates, setSelectedDates] = useState([]);
  const [showtimes, setShowtimes] = useState([]);
  const [newTime, setNewTime] = useState('');
  const [timeConflicts, setTimeConflicts] = useState({}); // { 'HH:MM': ['date1', ...] }

  // Submission feedback
  const [error, setError] = useState(null);
  const [skippedDetails, setSkippedDetails] = useState([]);
  const [step, setStep] = useState(1); // 1=setup, 2=dates+times

  // Fetch rooms when cinema changes
  useEffect(() => {
    if (!form.cinemaId) { setRooms([]); return; }
    setLoadingRooms(true);
    adminApi.getRooms({ cinemaId: form.cinemaId })
      .then(data => setRooms(Array.isArray(data) ? data : []))
      .catch(console.error)
      .finally(() => setLoadingRooms(false));
  }, [form.cinemaId]);

  useEffect(() => {
    if (initialValues) setForm({ ...initialState, ...initialValues });
    else setForm(prev => ({
      ...prev,
      movieId: movies?.[0]?.id || '',
      cinemaId: cinemas?.[0]?.id || '',
    }));
  }, [initialValues, movies, cinemas]);

  // Fetch existing schedules when BOTH movie AND room are selected
  useEffect(() => {
    if (!form.movieId || !form.roomId) {
      setExistingSchedules([]);
      setSelectedDates([]);
      setShowtimes([]);
      setTimeConflicts({});
      setStep(1);
      return;
    }

    setLoadingExisting(true);
    setStep(1);
    adminApi.getSchedules({ movieId: form.movieId, roomId: form.roomId, limit: 200 })
      .then(data => {
        const list = Array.isArray(data) ? data : (data?.items || []);
        // Chỉ lấy suất SCHEDULED
        const active = list.filter(s => s.status === 'SCHEDULED');
        setExistingSchedules(active);

        // Pre-populate giờ chiếu từ các suất đang có
        const times = [...new Set(active.map(s => toVNTime(s.startAt)))].sort();
        setShowtimes(times.length > 0 ? times : []);
        setSelectedDates([]);
        setTimeConflicts({});
        setStep(2);
      })
      .catch(() => { setExistingSchedules([]); setStep(2); })
      .finally(() => setLoadingExisting(false));
  }, [form.movieId, form.roomId]);

  const selectedMovie = useMemo(() =>
    (movies || []).find(m => m.id === form.movieId), [movies, form.movieId]);

  const selectedRoom = useMemo(() =>
    (rooms || []).find(r => r.id === form.roomId), [rooms, form.roomId]);

  // Group existing schedules by date
  const existingByDate = useMemo(() => {
    const map = {};
    existingSchedules.forEach(s => {
      const dateKey = toVNIsoDate(s.startAt);
      if (!map[dateKey]) map[dateKey] = [];
      map[dateKey].push({ start: toVNTime(s.startAt), end: toVNTime(s.endAt), id: s.id });
    });
    return map; // { 'YYYY-MM-DD': [{ start, end, id }] }
  }, [existingSchedules]);

  // Dates available from movie date range
  const availableDates = useMemo(() => {
    if (!selectedMovie) return [];
    return buildDateRange(selectedMovie.releaseDate, selectedMovie.endDate);
  }, [selectedMovie]);

  // Validate: check if a new time conflicts with existing on a specific date+room
  // (client-side pre-check based on existing schedules)
  const getConflictsForTime = (timeStr) => {
    if (!selectedMovie) return [];
    const conflictDates = [];
    const [h, m] = timeStr.split(':').map(Number);
    const durationMins = Number(selectedMovie.durationMinutes || 0);
    const bufferMins = Number(form.cleaningBufferMinutes || 0);

    selectedDates.forEach(dateIso => {
      const newStart = h * 60 + m;
      const newEnd = newStart + durationMins + bufferMins;

      const existing = existingByDate[dateIso] || [];
      const hasConflict = existing.some(ex => {
        const [eh, em] = ex.start.split(':').map(Number);
        const [fh, fm] = ex.end.split(':').map(Number);
        const exStart = eh * 60 + em;
        const exEnd = fh * 60 + fm + bufferMins;
        return newStart < exEnd && newEnd > exStart;
      });

      if (hasConflict) conflictDates.push(dateIso);
    });
    return conflictDates;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => {
      const next = { ...prev, [name]: value };
      if (name === 'cinemaId') { next.roomId = ''; }
      return next;
    });
    setError(null);
    setSkippedDetails([]);
  };

  const toggleDate = (iso) => {
    setSelectedDates(prev =>
      prev.includes(iso) ? prev.filter(d => d !== iso) : [...prev, iso]
    );
    setTimeConflicts({});
  };

  const selectAllDates = () => {
    setSelectedDates([...availableDates]);
    setTimeConflicts({});
  };

  const clearAllDates = () => {
    setSelectedDates([]);
    setTimeConflicts({});
  };

  const addShowtime = () => {
    const t = newTime.trim();
    if (!t) return;
    if (showtimes.includes(t)) {
      setError(`Giờ ${t} đã có trong danh sách rồi.`);
      return;
    }
    // Pre-check conflicts
    const conflicts = getConflictsForTime(t);
    if (conflicts.length > 0) {
      setTimeConflicts(prev => ({ ...prev, [t]: conflicts }));
      setError(`⚠️ Giờ ${t} bị xung đột với suất đang chiếu trong các ngày: ${conflicts.map(formatDateLabel).join(', ')}. Vui lòng chọn giờ khác hoặc bỏ các ngày đó.`);
      return;
    }
    setShowtimes(prev => [...prev, t].sort());
    setNewTime('');
    setError(null);
  };

  const removeShowtime = (t) => {
    setShowtimes(prev => prev.filter(x => x !== t));
    setTimeConflicts(prev => {
      const next = { ...prev };
      delete next[t];
      return next;
    });
    if (error?.includes(t)) setError(null);
  };

  const getEndTime = (timeStr) => {
    if (!selectedMovie || !timeStr) return '--:--';
    const [h, m] = timeStr.split(':').map(Number);
    const total = h * 60 + m + Number(selectedMovie.durationMinutes || 0);
    return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSkippedDetails([]);

    if (!form.movieId || !form.roomId) {
      setError('Vui lòng chọn phim và phòng chiếu.');
      return;
    }
    if (selectedDates.length === 0) {
      setError('Vui lòng chọn ít nhất một ngày chiếu.');
      return;
    }
    if (showtimes.length === 0) {
      setError('Vui lòng thêm ít nhất một giờ chiếu.');
      return;
    }

    try {
      const result = await onSubmit({
        movieId: form.movieId,
        roomId: form.roomId,
        basePrice: Number(form.basePrice),
        cleaningBufferMinutes: Number(form.cleaningBufferMinutes),
        dates: selectedDates,
        times: showtimes,
      });
      if (result?.skippedDetails?.length > 0) {
        setSkippedDetails(result.skippedDetails);
      }
    } catch (err) {
      setError(err.message || 'Đã xảy ra lỗi khi tạo suất chiếu.');
    }
  };

  const isReadyToSchedule = form.movieId && form.roomId && !loadingExisting;
  const totalNew = selectedDates.length * showtimes.length;

  return (
    <form className="space-y-10" onSubmit={handleFormSubmit}>
      <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
        {/* ── LEFT ── */}
        <div className="space-y-8">

          {/* Step 1: Chọn phim & rạp & phòng */}
          <div className="p-8 rounded-[40px] bg-slate-50 border border-slate-100 space-y-6">
            <div className="flex items-center gap-3 mb-2">
              <span className="w-7 h-7 rounded-full bg-ink text-white text-[10px] font-black flex items-center justify-center">1</span>
              <h4 className="text-xs font-black uppercase tracking-widest text-slate-500">Chọn phim &amp; phòng chiếu</h4>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <label className="label text-[10px] uppercase tracking-widest font-black text-slate-400">Phim trình chiếu</label>
                <select className="field font-black uppercase text-xs" name="movieId" value={form.movieId} onChange={handleChange} required>
                  <option value="">-- Chọn phim --</option>
                  {(movies || []).map(m => (
                    <option key={m.id} value={m.id}>[{m.ageRating || 'N/A'}] {m.title}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="label text-[10px] uppercase tracking-widest font-black text-slate-400">Hệ thống rạp</label>
                <select className="field font-black uppercase text-xs" name="cinemaId" value={form.cinemaId} onChange={handleChange} required>
                  <option value="">-- Chọn rạp --</option>
                  {(cinemas || []).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="label text-[10px] uppercase tracking-widest font-black text-slate-400">Phòng chiếu</label>
                <select className="field font-black uppercase text-xs" name="roomId" value={form.roomId} onChange={handleChange} required disabled={!form.cinemaId || loadingRooms}>
                  <option value="">{loadingRooms ? 'Đang tải...' : '-- Chọn phòng --'}</option>
                  {(rooms || []).map(r => (
                    <option key={r.id} value={r.id}>{r.name} ({r.roomType}) - {r.totalRows * r.totalColumns} ghế</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="label text-[10px] uppercase tracking-widest font-black text-slate-400">Giá vé gốc</label>
                <div className="relative">
                  <input className="field font-black text-sm pr-12" type="number" name="basePrice" value={form.basePrice} onChange={handleChange} required />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-400">VND</span>
                </div>
              </div>
              <div className="space-y-2">
                <label className="label text-[10px] uppercase tracking-widest font-black text-slate-400">Buffer dọn dẹp (phút)</label>
                <input className="field font-black text-sm" type="number" name="cleaningBufferMinutes" value={form.cleaningBufferMinutes} onChange={handleChange} min="0" />
              </div>
            </div>
          </div>

          {/* Loading state */}
          {loadingExisting && (
            <div className="flex items-center gap-3 px-6 py-4 rounded-[24px] bg-slate-50 border border-slate-100">
              <svg className="animate-spin w-4 h-4 text-flame-500" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Đang tải lịch chiếu hiện có...</p>
            </div>
          )}

          {/* Chưa chọn đủ */}
          {!form.movieId || !form.roomId ? (
            <div className="p-8 rounded-[40px] bg-slate-50 border border-dashed border-slate-200 text-center">
              <p className="text-2xl mb-2">🎬</p>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-300">Chọn phim và phòng chiếu để xem lịch &amp; tạo suất mới</p>
            </div>
          ) : step === 2 && (
            <>
              {/* Step 2: Lịch chiếu hiện có */}
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center">2</span>
                  <h4 className="text-xs font-black uppercase tracking-widest text-slate-500">
                    Lịch chiếu hiện có trong phòng này
                  </h4>
                  <span className="ml-auto px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black uppercase tracking-widest border border-emerald-100">
                    {existingSchedules.length} suất
                  </span>
                </div>

                {existingSchedules.length === 0 ? (
                  <div className="px-6 py-4 rounded-[24px] bg-slate-50 border border-slate-100">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-300 text-center">Chưa có suất chiếu nào cho phim này trong phòng đã chọn</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-52 overflow-y-auto pr-1">
                    {Object.entries(existingByDate)
                      .sort(([a], [b]) => a.localeCompare(b))
                      .map(([dateIso, times]) => (
                        <ExistingScheduleCard key={dateIso} dateIso={dateIso} times={times} />
                      ))}
                  </div>
                )}
              </div>

              {/* Step 3: Chọn ngày mới */}
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-full bg-ink text-white text-[10px] font-black flex items-center justify-center">3</span>
                  <h4 className="text-xs font-black uppercase tracking-widest text-slate-500">
                    Chọn ngày muốn tạo suất mới
                  </h4>
                  {availableDates.length > 0 && (
                    <div className="ml-auto flex gap-3">
                      <button type="button" onClick={selectAllDates} className="text-[10px] font-black uppercase tracking-widest text-flame-600 hover:text-flame-500 transition-colors">Chọn tất cả</button>
                      <span className="text-slate-200">|</span>
                      <button type="button" onClick={clearAllDates} className="text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-slate-600 transition-colors">Bỏ chọn</button>
                    </div>
                  )}
                </div>

                {availableDates.length === 0 ? (
                  <div className="p-6 rounded-[24px] bg-amber-50 border border-amber-100">
                    <p className="text-[10px] font-black uppercase tracking-widest text-amber-500 text-center">
                      Phim chưa có ngày chiếu hợp lệ — kiểm tra ngày bắt đầu/kết thúc ở kho phim
                    </p>
                  </div>
                ) : (
                  <div className="max-h-52 overflow-y-auto pr-1">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {availableDates.map((iso) => {
                        const isSelected = selectedDates.includes(iso);
                        const hasExisting = !!existingByDate[iso];
                        const existingCount = existingByDate[iso]?.length || 0;
                        return (
                          <button
                            key={iso}
                            type="button"
                            onClick={() => toggleDate(iso)}
                            className={`px-4 py-3 rounded-[20px] border text-left transition-all duration-300 relative ${
                              isSelected
                                ? 'bg-ink border-ink text-white shadow-lg scale-[1.02]'
                                : 'bg-white border-slate-100 text-slate-500 hover:border-flame-200 hover:bg-flame-50/20'
                            }`}
                          >
                            {hasExisting && (
                              <div className={`absolute top-2 right-2 text-[8px] font-black px-1.5 py-0.5 rounded-full ${
                                isSelected ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-700'
                              }`}>
                                {existingCount} suất
                              </div>
                            )}
                            <div className={`text-[9px] font-black uppercase tracking-widest mb-0.5 ${isSelected ? 'text-flame-400' : 'text-slate-300'}`}>
                              {isSelected ? '✓ Đã chọn' : 'Chưa chọn'}
                            </div>
                            <div className="text-xs font-black leading-snug">{formatDateLabel(iso)}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                {selectedDates.length > 0 && (
                  <p className="text-[10px] font-black text-flame-600 uppercase tracking-widest">✓ Đã chọn {selectedDates.length} ngày</p>
                )}
              </div>

              {/* Step 4: Giờ chiếu */}
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-full bg-ink text-white text-[10px] font-black flex items-center justify-center">4</span>
                  <h4 className="text-xs font-black uppercase tracking-widest text-slate-500">
                    Giờ chiếu trong ngày
                    <span className="ml-2 font-medium text-slate-400 normal-case tracking-normal">
                      — mỗi ngày sẽ tạo {showtimes.length} suất
                    </span>
                  </h4>
                </div>

                {showtimes.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {showtimes.map(t => {
                      const hasConflict = timeConflicts[t]?.length > 0;
                      return (
                        <div key={t} className={`flex items-center gap-2 px-4 py-2 rounded-[20px] text-xs font-black group transition-all ${
                          hasConflict ? 'bg-rose-50 border border-rose-200 text-rose-600' : 'bg-ink text-white'
                        }`}>
                          <span>{hasConflict ? '⛔' : '🕐'} {t}</span>
                          {selectedMovie && (
                            <span className={`text-[9px] ${hasConflict ? 'text-rose-400' : 'text-white/40'}`}>→ {getEndTime(t)}</span>
                          )}
                          {hasConflict && (
                            <span className="text-[8px] text-rose-500 font-black">XUNG ĐỘT</span>
                          )}
                          <button
                            type="button"
                            onClick={() => removeShowtime(t)}
                            className="ml-1 text-sm leading-none font-black opacity-50 hover:opacity-100 transition-opacity"
                            title="Xóa giờ này"
                          >×</button>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="flex gap-3 items-center">
                  <input
                    type="time"
                    value={newTime}
                    onChange={e => setNewTime(e.target.value)}
                    className="field font-black text-sm w-40"
                  />
                  <button
                    type="button"
                    onClick={addShowtime}
                    disabled={!newTime}
                    className="px-5 py-3 rounded-[20px] bg-flame-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-flame-500 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    + Thêm giờ
                  </button>
                </div>

                {/* Conflict hints */}
                {Object.entries(timeConflicts).map(([time, dates]) => dates.length > 0 && (
                  <div key={time} className="px-5 py-3 rounded-[20px] bg-rose-50 border border-rose-100 text-xs">
                    <p className="font-black text-rose-600 mb-1">⛔ Giờ {time} bị xung đột tại:</p>
                    <p className="text-rose-500">{dates.map(formatDateLabel).join(' · ')}</p>
                    <p className="text-rose-400 mt-1 text-[10px]">→ Hãy xóa giờ này hoặc bỏ chọn các ngày bị xung đột trước khi lưu.</p>
                  </div>
                ))}
              </div>

              {/* Error box */}
              {error && (
                <div className="p-5 rounded-[28px] bg-rose-50 border border-rose-100 animate-in slide-in-from-top-2 duration-300 flex items-start gap-3 text-rose-600">
                  <svg className="w-4 h-4 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M12 3a9 9 0 100 18A9 9 0 0012 3z" /></svg>
                  <p className="font-black text-sm">{error}</p>
                </div>
              )}

              {/* Skipped warning */}
              {skippedDetails.length > 0 && (
                <div className="p-5 rounded-[28px] bg-amber-50 border border-amber-100 animate-in slide-in-from-top-2 duration-300 space-y-2">
                  <p className="text-[10px] font-black uppercase tracking-widest text-amber-700">⚠️ {skippedDetails.length} suất bị bỏ qua do xung đột phòng:</p>
                  {skippedDetails.map((s, i) => (
                    <div key={i} className="text-xs font-bold text-amber-700 bg-amber-100/60 px-3 py-2 rounded-xl">
                      📅 {formatDateLabel(s.date)} lúc {s.time} — {s.reason}
                    </div>
                  ))}
                  <p className="text-[10px] text-amber-500 font-black">→ Điều chỉnh lại giờ chiếu hoặc chọn ngày khác và thử lại.</p>
                </div>
              )}
            </>
          )}
        </div>

        {/* ── RIGHT: Preview Sidebar ── */}
        <div className="space-y-5">
          <div className="p-7 rounded-[40px] bg-slate-50 border border-slate-100 space-y-5 sticky top-4">
            <h5 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 pb-2 border-b border-slate-200 text-center">Tổng quan</h5>

            <div className="flex flex-col items-center">
              <div className="w-24 h-36 rounded-2xl overflow-hidden bg-white shadow-xl border-4 border-white mb-3">
                {selectedMovie?.posterUrl ? (
                  <img src={resolveUrl(selectedMovie.posterUrl)} className="w-full h-full object-cover" alt="Poster" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[10px] font-black text-slate-300">POSTER</div>
                )}
              </div>
              <h4 className="text-xs font-black text-ink text-center leading-tight uppercase mb-1 line-clamp-2">
                {selectedMovie?.title || 'Chưa chọn phim'}
              </h4>
              {selectedMovie && <p className="text-[10px] font-black text-slate-400 uppercase">{selectedMovie.durationMinutes} phút</p>}
            </div>

            <div className="space-y-2.5 text-[10px] uppercase tracking-widest font-black">
              {[
                ['Phòng chiếu', selectedRoom?.name || '—'],
                ['Suất hiện có', `${existingSchedules.length} suất`],
                ['Ngày chọn thêm', `${selectedDates.length} ngày`],
                ['Giờ / ngày', `${showtimes.length} giờ`],
              ].map(([label, val]) => (
                <div key={label} className="flex justify-between items-center text-slate-400">
                  <span>{label}</span>
                  <span className="text-ink">{val}</span>
                </div>
              ))}
              <div className="h-px bg-slate-200 my-1" />
              <div className="flex justify-between items-center">
                <span className="text-flame-500">Suất sẽ tạo mới</span>
                <span className="text-2xl font-black text-ink">{totalNew}</span>
              </div>
            </div>

            {/* Showtime mini-list */}
            {showtimes.length > 0 && selectedMovie && (
              <div className="pt-3 border-t border-slate-200 space-y-1.5">
                <p className="text-[9px] font-black uppercase tracking-widest text-slate-300 text-center mb-2">Giờ chiếu sẽ tạo</p>
                {showtimes.map(t => {
                  const hasConflict = timeConflicts[t]?.length > 0;
                  return (
                    <div key={t} className={`flex justify-between items-center text-xs font-black px-3 py-1.5 rounded-xl ${
                      hasConflict ? 'bg-rose-50 text-rose-600' : 'bg-white text-ink'
                    }`}>
                      <span>{t}</span>
                      <span className="text-[10px] text-slate-400">→ {getEndTime(t)}</span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-2">
              <Button
                type="submit"
                disabled={submitting || !isReadyToSchedule || totalNew === 0 || Object.values(timeConflicts).some(c => c.length > 0)}
                className="w-full !rounded-3xl py-5 font-black uppercase tracking-[0.15em] shadow-[0_20px_40px_rgba(255,61,0,0.3)] active:scale-95 transition-all text-sm"
              >
                {submitting ? 'Đang tạo...' : totalNew === 0 ? 'Chọn ngày & giờ' : `Tạo ${totalNew} suất chiếu`}
              </Button>
              <p className="text-[9px] font-black uppercase tracking-widest text-center mt-3 text-slate-300 italic">
                Hệ thống kiểm tra xung đột từng suất trước khi lưu.
              </p>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
