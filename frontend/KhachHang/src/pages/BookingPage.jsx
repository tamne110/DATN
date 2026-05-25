import { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { customerApi } from '../api/customerApi.js';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { Button } from '../components/shared/Button.jsx';
import { LoadingState } from '../components/shared/LoadingState.jsx';
import { BookingSeatMap } from '../components/booking/BookingSeatMap.jsx';
import { ComboPicker } from '../components/booking/ComboPicker.jsx';
import { currency, resolveUrl } from '../utils/format.js';
import { useAuth } from '../context/AuthContext.jsx';

// ─── Timezone helpers ─────────────────────────────────────────────────────────
const VN_TZ = 'Asia/Ho_Chi_Minh';
const toVNDateKey = (iso) => new Date(iso).toLocaleDateString('sv-SE', { timeZone: VN_TZ });
const toVNTime = (iso) => new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: VN_TZ });
const toVNDateLabel = (dateKey) => {
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: VN_TZ });
  const d = new Date(`${dateKey}T00:00:00+07:00`);
  const dow = d.toLocaleDateString('vi-VN', { weekday: 'short' });
  const dmy = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
  return dateKey === today ? { top: 'HÔM NAY', main: dmy } : { top: dow.toUpperCase(), main: dmy };
};

const STEPS = [
  { id: 'movie-cinema', label: 'Phim & Rạp', icon: '🎬' },
  { id: 'schedule',     label: 'Xuất chiếu',  icon: '🕒' },
  { id: 'seats-combo',  label: 'Ghế & Combo', icon: '💺' },
  { id: 'payment',      label: 'Thanh toán',  icon: '💳' },
];

export function BookingPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const dateScrollRef = useRef(null);

  // ── State ──────────────────────────────────────────────────────────────────
  const [currentStep, setCurrentStep] = useState(searchParams.get('scheduleId') ? 2 : (searchParams.get('movieId') ? 1 : 0));
  const [selectedMovieId, setSelectedMovieId] = useState(searchParams.get('movieId') || '');
  const [selectedCinemaId, setSelectedCinemaId] = useState(searchParams.get('cinemaId') || '');
  const [selectedScheduleId, setSelectedScheduleId] = useState(searchParams.get('scheduleId') || '');
  const [selectedDateKey, setSelectedDateKey] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [selectedCombos, setSelectedCombos] = useState([]);
  const [isBooking, setIsBooking] = useState(false);
  const [bookingResult, setBookingResult] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('MOMO');

  // ── Master data ────────────────────────────────────────────────────────────
  const movieState  = useAsyncData(() => customerApi.getMovies(), []);
  const cinemaState = useAsyncData(() => customerApi.getCinemas(), []);
  // Chỉ hiện phim đang chiếu (NOW_SHOWING) để đặt vé
  const allMovies = useMemo(() => Array.isArray(movieState.data) ? movieState.data : (movieState.data?.items || []), [movieState.data]);
  const movies    = useMemo(() => allMovies.filter(m => m.status === 'NOW_SHOWING'), [allMovies]);
  const cinemas   = useMemo(() => Array.isArray(cinemaState.data) ? cinemaState.data : (cinemaState.data?.items || []), [cinemaState.data]);

  // ── All schedules for selected movie (step 1) ──────────────────────────────
  const [allSchedules, setAllSchedules] = useState([]);
  const [loadingSchedules, setLoadingSchedules] = useState(false);

  useEffect(() => {
    if (!selectedMovieId) { setAllSchedules([]); setSelectedDateKey(null); return; }
    setLoadingSchedules(true);
    customerApi.getSchedules({ movieId: selectedMovieId, cinemaId: selectedCinemaId || undefined })
      .then(data => {
        const list = Array.isArray(data) ? data : [];
        setAllSchedules(list);
      })
      .catch(() => setAllSchedules([]))
      .finally(() => setLoadingSchedules(false));
  }, [selectedMovieId, selectedCinemaId]);

  // Group schedules by VN date
  const schedulesByDate = useMemo(() => {
    const map = {};
    allSchedules.forEach(s => {
      const dk = toVNDateKey(s.startAt);
      if (!map[dk]) map[dk] = [];
      map[dk].push(s);
    });
    return Object.fromEntries(Object.entries(map).sort(([a],[b]) => a.localeCompare(b)));
  }, [allSchedules]);

  const dateKeys = useMemo(() => Object.keys(schedulesByDate), [schedulesByDate]);

  // Auto-select nearest future date
  useEffect(() => {
    if (dateKeys.length === 0) { setSelectedDateKey(null); return; }
    const today = new Date().toLocaleDateString('sv-SE', { timeZone: VN_TZ });
    const first = dateKeys.find(d => d >= today) || dateKeys[0];
    setSelectedDateKey(first);
    setTimeout(() => {
      const idx = dateKeys.indexOf(first);
      if (dateScrollRef.current && idx > 0) {
        dateScrollRef.current.scrollTo({ left: idx * (96 + 12), behavior: 'smooth' });
      }
    }, 300);
  }, [dateKeys]);

  // Schedules for selected date
  const schedulesForDate = useMemo(() =>
    (selectedDateKey ? schedulesByDate[selectedDateKey] || [] : [])
      .sort((a, b) => a.startAt.localeCompare(b.startAt)),
  [selectedDateKey, schedulesByDate]);

  // Seat map
  const seatMapState = useAsyncData(
    () => selectedScheduleId ? customerApi.getSeatMap(selectedScheduleId) : Promise.resolve(null),
    [selectedScheduleId]
  );

  // Selected objects
  const selectedMovie    = useMemo(() => movies.find(m => m.id === selectedMovieId), [movies, selectedMovieId]);
  const selectedCinema   = useMemo(() => cinemas.find(c => c.id === selectedCinemaId), [cinemas, selectedCinemaId]);
  const selectedSchedule = useMemo(() => allSchedules.find(s => s.id === selectedScheduleId), [allSchedules, selectedScheduleId]);

  // When entering via ?scheduleId or ?movieId → sync state
  useEffect(() => {
    const sid = searchParams.get('scheduleId');
    if (sid && allSchedules.length > 0) {
      const s = allSchedules.find(x => x.id === sid);
      if (s) {
        if (!selectedScheduleId) setSelectedScheduleId(sid);
        if (!selectedMovieId) setSelectedMovieId(s.movie?.id || s.movieId || '');
        if (!selectedCinemaId) setSelectedCinemaId(s.room?.cinema?.id || '');
        setSelectedDateKey(toVNDateKey(s.startAt));
        if (currentStep < 2) setCurrentStep(2);
      }
    }
  }, [allSchedules, searchParams]);

  // ── Pricing ────────────────────────────────────────────────────────────────
  const totalSeatPrice  = useMemo(() => selectedSeats.reduce((acc, s) => acc + (s.price || selectedSchedule?.basePrice || 0), 0), [selectedSeats, selectedSchedule]);
  const totalComboPrice = useMemo(() => selectedCombos.reduce((acc, c) => acc + (c.price * c.quantity), 0), [selectedCombos]);
  const totalPrice      = totalSeatPrice + totalComboPrice;

  // ── Navigation ─────────────────────────────────────────────────────────────
  const canGoNext = useMemo(() => {
    if (currentStep === 0) return !!selectedMovieId;
    if (currentStep === 1) return !!selectedScheduleId;
    if (currentStep === 2) return selectedSeats.length > 0;
    return true;
  }, [currentStep, selectedMovieId, selectedScheduleId, selectedSeats]);

  const handleNext = () => { if (canGoNext && currentStep < STEPS.length - 1) setCurrentStep(s => s + 1); };
  const handleBack = () => { if (currentStep > 0) setCurrentStep(s => s - 1); };

  // ── Seat toggle ────────────────────────────────────────────────────────────
  const handleToggleSeat = (seat) => {
    const isSelected = selectedSeats.some(s => s.id === seat.id);
    if (isSelected) {
      setSelectedSeats(prev => prev.filter(s => s.id !== seat.id));
    } else {
      if (selectedSeats.length >= 8) { alert('Bạn chỉ được chọn tối đa 8 ghế.'); return; }
      setSelectedSeats(prev => [...prev, seat]);
    }
  };

  // ── Booking ────────────────────────────────────────────────────────────────
  const handleConfirmBooking = async () => {
    if (!currentUser) { alert('Vui lòng đăng nhập để tiếp tục.'); return; }
    setIsBooking(true);
    try {
      await customerApi.holdSeats(selectedScheduleId, { seatIds: selectedSeats.map(s => s.id) });
      
      const combos = selectedCombos.map(c => ({ comboId: c.id, quantity: c.quantity }));
      const seatIds = selectedSeats.map(s => s.id);
      
      if (paymentMethod === 'MOMO') {
        const result = await customerApi.createMomoPayment({
          scheduleId: selectedScheduleId,
          seatIds,
          combos,
          totalAmount: totalPrice,
        });

        if (result.payUrl) {
           window.location.href = result.payUrl;
           return;
        } else {
           throw new Error('Không lấy được link thanh toán MoMo.');
        }
      }

      if (paymentMethod === 'ZALOPAY') {
        const result = await customerApi.createZaloPayment({
          scheduleId: selectedScheduleId,
          seatIds,
          combos,
          totalAmount: totalPrice,
        });

        if (result.orderUrl) {
           window.location.href = result.orderUrl;
           return;
        } else {
           throw new Error('Không lấy được link thanh toán ZaloPay.');
        }
      }

      // Fallback for other methods (Mock simulation)
      const combosParam = encodeURIComponent(JSON.stringify(combos));
      const seatIdsParam = seatIds.join(',');
      navigate(`/payment-gateway?scheduleId=${selectedScheduleId}&seatIds=${seatIdsParam}&combos=${combosParam}&totalAmount=${totalPrice}&paymentMethod=${paymentMethod}`);
      
    } catch (err) {
      alert(err.message || 'Xác nhận đơn hàng thất bại. Vui lòng thử lại.');
    } finally {
      setIsBooking(false);
    }
  };

  // ── Main Layout ────────────────────────────────────────────────────────────
  return (
    <div className="grid lg:grid-cols-[1fr_370px] gap-8 items-start animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="space-y-6">

        {/* Stepper */}
        <div className="flex justify-between items-center bg-white p-5 rounded-[32px] border border-slate-100 shadow-sm overflow-x-auto no-scrollbar gap-6">
          {STEPS.map((step, index) => (
            <div key={step.id} className="flex items-center gap-3 shrink-0">
              <div className={`w-9 h-9 rounded-[14px] flex items-center justify-center font-black text-sm transition-all ${
                index === currentStep ? 'bg-flame-600 text-white shadow-lg shadow-flame-200' :
                index < currentStep  ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'
              }`}>
                {index < currentStep ? '✓' : step.icon}
              </div>
              <span className={`text-[11px] font-black uppercase tracking-widest ${
                index === currentStep ? 'text-ink' : 'text-slate-400'
              }`}>{step.label}</span>
              {index < STEPS.length - 1 && <div className="hidden md:block w-6 h-px bg-slate-200 ml-2" />}
            </div>
          ))}
        </div>

        {/* Step Content */}
        <div className="space-y-8">

          {/* ── Step 0: Chọn phim ── */}
          {currentStep === 0 && (
            <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="space-y-4">
                <h2 className="text-xl font-black text-ink uppercase tracking-tight">Chọn bộ phim</h2>
                {movieState.loading ? <LoadingState /> : movies.length === 0 ? (
                  <div className="py-10 text-center">
                    <p className="text-4xl mb-3">🎬</p>
                    <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Hiện chưa có phim nào đang chiếu để đặt vé.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {movies.map(movie => (
                      <div
                        key={movie.id}
                        onClick={() => { setSelectedMovieId(movie.id); setSelectedScheduleId(''); setSelectedSeats([]); }}
                        className={`group relative rounded-3xl overflow-hidden cursor-pointer border-4 transition-all duration-300 ${
                          selectedMovieId === movie.id ? 'border-flame-500 scale-95 shadow-2xl shadow-flame-200/50' : 'border-transparent hover:scale-105 hover:shadow-xl'
                        }`}
                      >
                        {/* Poster */}
                        <div className="w-full aspect-[2/3] bg-gradient-to-br from-slate-100 to-slate-200 relative">
                          <img
                            src={resolveUrl(movie.posterUrl)}
                            className="w-full h-full object-cover absolute inset-0"
                            alt={movie.title}
                            onError={e => { e.target.style.display = 'none'; }}
                          />
                        </div>
                        <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/90 to-transparent">
                          {selectedMovieId === movie.id && (
                            <div className="absolute top-2 right-2 bg-flame-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-black">✓</div>
                          )}
                          <p className="text-[10px] font-black text-white uppercase tracking-wider line-clamp-2 leading-tight">{movie.title}</p>
                          {movie.ageRating && <span className="text-[9px] font-black text-flame-400">{movie.ageRating}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Optional: Lọc theo rạp */}
              {selectedMovieId && (
                <div className="space-y-4 animate-in fade-in duration-400">
                  <h2 className="text-xl font-black text-ink uppercase tracking-tight">Lọc theo rạp <span className="text-slate-400 font-medium normal-case tracking-normal text-sm">(tuỳ chọn)</span></h2>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div
                      onClick={() => setSelectedCinemaId('')}
                      className={`p-4 rounded-[24px] border-2 cursor-pointer transition-all flex items-center gap-3 ${
                        !selectedCinemaId ? 'border-flame-500 bg-flame-50 shadow-md' : 'border-slate-100 bg-white hover:border-slate-200'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-flame-100 text-flame-600 flex items-center justify-center text-lg">🌐</div>
                      <div>
                        <p className="font-black text-ink text-sm uppercase tracking-tight">Tất cả rạp</p>
                        <p className="text-[10px] text-slate-400 font-bold">Hiện suất từ mọi rạp</p>
                      </div>
                    </div>
                    {cinemas.map(cinema => (
                      <div
                        key={cinema.id}
                        onClick={() => setSelectedCinemaId(cinema.id)}
                        className={`p-4 rounded-[24px] border-2 cursor-pointer transition-all flex items-center gap-3 ${
                          selectedCinemaId === cinema.id ? 'border-flame-500 bg-flame-50 shadow-md' : 'border-slate-100 bg-white hover:border-slate-200'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center text-lg">🏢</div>
                        <div className="flex-1 min-w-0">
                          <p className="font-black text-ink uppercase text-sm tracking-tight truncate">{cinema.name}</p>
                          <p className="text-[10px] text-slate-400 font-bold truncate">{cinema.addressLine}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── Step 1: Chọn suất chiếu & Rạp ── */}
          {currentStep === 1 && (
            <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
              {/* Movie Info Header */}
              {selectedMovie && (
                <div className="bg-ink rounded-[40px] p-6 text-white relative overflow-hidden flex flex-col md:flex-row gap-6 md:items-center shadow-2xl border border-white/5">
                  <div className="absolute top-0 right-0 w-80 h-80 bg-flame-500/10 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/4" />
                  
                  <div className="relative z-10 flex gap-6 items-center flex-1">
                    <img 
                      src={resolveUrl(selectedMovie.posterUrl)} 
                      className="w-20 md:w-24 h-28 md:h-32 rounded-2xl object-cover shadow-2xl border-2 border-white/10 flex-none" 
                      alt="Poster" 
                      onError={e => { e.target.src = 'https://images.unsplash.com/photo-1542204113-68f44d1ed36d?q=80&w=600'; }}
                    />
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-3">
                        <span className="px-2 py-0.5 rounded bg-flame-600 text-[9px] font-black uppercase tracking-wider">Phim đã chọn</span>
                        <button 
                          onClick={() => { setSelectedMovieId(''); setCurrentStep(0); }}
                          className="text-[9px] font-bold text-slate-400 uppercase tracking-widest hover:text-white transition-colors border border-white/10 px-2 py-0.5 rounded bg-white/5"
                        >
                          Thay đổi phim
                        </button>
                      </div>
                      <h3 className="text-2xl md:text-3xl font-black uppercase tracking-tighter leading-none italic">{selectedMovie.title}</h3>
                      <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1 opacity-70">
                        <span className="text-[10px] font-black uppercase tracking-widest italic">⏱ {selectedMovie.durationMinutes || 120} PHÚT</span>
                        <span className="text-[10px] font-black uppercase tracking-widest italic">🎟️ {selectedMovie.ageRating || 'P'}</span>
                        <span className="text-[10px] font-black uppercase tracking-widest italic text-flame-400">🔥 GIÁ VÉ TỪ 45.000 ₫</span>
                      </div>
                    </div>
                  </div>

                  <div className="relative z-10 flex flex-col gap-2 w-full md:w-auto">
                    <p className="text-[9px] font-black text-white/30 uppercase tracking-[0.3em] ml-1">Lọc theo rạp</p>
                    <div className="relative">
                      <select 
                        value={selectedCinemaId} 
                        onChange={(e) => setSelectedCinemaId(e.target.value)}
                        className="bg-white/10 border border-white/20 text-white rounded-2xl px-5 py-3 text-sm font-black uppercase focus:ring-2 focus:ring-flame-500 outline-none w-full md:w-[240px] appearance-none cursor-pointer"
                      >
                        <option value="" className="text-ink">Tất cả cụm rạp</option>
                        {cinemas.map(c => <option key={c.id} value={c.id} className="text-ink">{c.name}</option>)}
                      </select>
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-white/40">▼</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Date Picker */}
              <div className="space-y-4">
                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Chọn ngày chiếu</h3>
                {loadingSchedules ? (
                  <div className="flex gap-3">{[1,2,3,4,5].map(i => <div key={i} className="flex-none w-24 h-24 rounded-[32px] bg-slate-100 animate-pulse" />)}</div>
                ) : dateKeys.length === 0 ? (
                  <div className="py-16 text-center bg-slate-50 rounded-[48px] border border-slate-100 border-dashed">
                    <p className="text-4xl mb-4 opacity-50">🎬</p>
                    <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Hiện chưa có suất chiếu nào được lên lịch cho phim này.</p>
                    {selectedCinemaId && (
                      <button onClick={() => setSelectedCinemaId('')} className="mt-6 px-8 py-3 rounded-2xl bg-white border border-slate-200 text-xs font-black text-flame-600 uppercase tracking-widest hover:border-flame-200 transition-all shadow-sm">Xem tại rạp khác →</button>
                    )}
                  </div>
                ) : (
                  <div className="relative w-full overflow-hidden">
                    <div ref={dateScrollRef} className="flex gap-3 overflow-x-auto pb-4 scroll-smooth no-scrollbar">
                      {dateKeys.map(dk => {
                        const { top, main } = toVNDateLabel(dk);
                        const isSelected = dk === selectedDateKey;
                        const isPast = dk < new Date().toLocaleDateString('sv-SE', { timeZone: VN_TZ });
                        const count = schedulesByDate[dk]?.length || 0;
                        return (
                          <button
                            key={dk}
                            onClick={() => { if (!isPast) { setSelectedDateKey(dk); setSelectedScheduleId(''); }}}
                            disabled={isPast}
                            className={`flex-none w-24 h-24 rounded-[32px] flex flex-col items-center justify-center transition-all duration-500 border-2 relative ${
                              isSelected ? 'bg-ink border-ink text-white shadow-2xl scale-105' :
                              isPast     ? 'bg-slate-50/60 border-slate-100 text-slate-300 cursor-not-allowed opacity-50' :
                                           'bg-white border-slate-100 text-slate-500 hover:border-flame-200 hover:bg-flame-50/30 hover:scale-[1.02]'
                            }`}
                          >
                            <div className={`absolute -top-1 -right-1 w-5 h-5 rounded-full text-[8px] font-black flex items-center justify-center shadow-lg transition-transform ${
                              isSelected ? 'bg-flame-500 text-white scale-110' : 'bg-slate-200 text-slate-500'
                            }`}>{count}</div>
                            <span className={`text-[9px] font-black uppercase tracking-widest mb-1 ${isSelected ? 'text-flame-400' : 'text-slate-400'}`}>{top}</span>
                            <span className="text-xl font-black">{main.split('/')[0]}</span>
                            <span className="text-[10px] font-bold opacity-60">Tháng {main.split('/')[1]}</span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="absolute top-0 right-0 bottom-4 w-12 bg-gradient-to-l from-white to-transparent pointer-events-none" />
                  </div>
                )}
              </div>

              {/* Showtime Grid grouped by Cinema */}
              {selectedDateKey && (
                <div className="space-y-8 animate-in fade-in duration-500">
                  <div className="flex items-center gap-4">
                    <div className="h-[1px] flex-1 bg-slate-100" />
                    <h3 className="text-sm font-black text-ink uppercase tracking-tight whitespace-nowrap">
                      Khung giờ chiếu · <span className="text-flame-600 italic font-black">{toVNDateLabel(selectedDateKey).main}</span>
                    </h3>
                    <div className="h-[1px] flex-1 bg-slate-100" />
                  </div>

                  <div className="space-y-10">
                    {(() => {
                      // Group schedules for the date by cinema → roomType
                      const cinemaGroups = {};
                      schedulesForDate.forEach(s => {
                        const cinId = s.room?.cinema?.id;
                        if (!cinemaGroups[cinId]) {
                          cinemaGroups[cinId] = { 
                            name: s.room?.cinema?.name, 
                            address: s.room?.cinema?.addressLine,
                            types: {} 
                          };
                        }
                        const type = s.room?.roomType || 'STANDARD';
                        if (!cinemaGroups[cinId].types[type]) {
                          cinemaGroups[cinId].types[type] = [];
                        }
                        cinemaGroups[cinId].types[type].push(s);
                      });

                      const sortedCinemas = Object.values(cinemaGroups).sort((a,b) => a.name.localeCompare(b.name));

                      if (sortedCinemas.length === 0) return (
                        <div className="py-20 text-center">
                          <p className="text-xs font-black text-slate-400 uppercase tracking-widest italic opacity-50">Không có suất chiếu nào khả dụng cho bộ lọc này.</p>
                        </div>
                      );

                      return sortedCinemas.map((cinema, ci) => (
                        <div key={ci} className="space-y-6">
                           <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 px-2">
                             <div>
                               <h4 className="text-lg font-black text-ink uppercase tracking-tight italic flex items-center gap-3">
                                 <div className="w-2.5 h-2.5 rounded-full bg-flame-500 shadow-lg shadow-flame-200" />
                                 {cinema.name}
                               </h4>
                               <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1 ml-5">{cinema.address}</p>
                             </div>
                           </div>

                           <div className="grid gap-6">
                             {Object.entries(cinema.types).map(([type, list], ti) => (
                               <div key={ti} className="bg-white rounded-[40px] border border-slate-100 shadow-xl shadow-slate-100/50 p-8 space-y-6 relative overflow-hidden group/room">
                                 <div className="flex items-center justify-between">
                                   <div className="flex items-center gap-4">
                                     <span className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-sm ${
                                       type.includes('IMAX') ? 'bg-indigo-600 text-white' :
                                       type.includes('4DX')  ? 'bg-purple-600 text-white' :
                                       type.includes('VIP')   ? 'bg-amber-500 text-white' :
                                       'bg-emerald-500 text-white'
                                     }`}>{type}</span>
                                     <span className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] italic">Phụ đề Việt</span>
                                   </div>
                                 </div>

                                 <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                                   {list.map(s => {
                                     const isPast = new Date(s.startAt) < new Date();
                                     const isChosen = selectedScheduleId === s.id;
                                     return (
                                       <button
                                         key={s.id}
                                         disabled={isPast}
                                         onClick={() => { setSelectedScheduleId(s.id); setCurrentStep(2); }}
                                         className={`h-[76px] rounded-[28px] border-2 flex flex-col items-center justify-center transition-all duration-500 relative overflow-hidden group/time ${
                                           isChosen ? 'bg-ink border-ink text-white shadow-2xl scale-105 z-10' :
                                           isPast   ? 'bg-slate-50 border-slate-100 opacity-30 cursor-not-allowed' :
                                                      'bg-white border-slate-100 hover:border-flame-500 hover:scale-105 hover:shadow-2xl hover:shadow-flame-100'
                                         }`}
                                       >
                                         {!isPast && !isChosen && (
                                           <div className="absolute inset-0 bg-flame-600 translate-y-full group-hover/time:translate-y-0 transition-transform duration-500" />
                                         )}
                                         <span className={`text-xl font-black tracking-tighter relative z-10 transition-colors duration-500 ${
                                           isChosen ? 'text-white' : isPast ? 'text-slate-300' : 'text-ink group-hover/time:text-white'
                                         }`}>{toVNTime(s.startAt)}</span>
                                         <span className={`text-[8px] font-black uppercase tracking-widest relative z-10 transition-colors duration-500 ${
                                           isChosen ? 'text-flame-400' : 'text-slate-400 group-hover/time:text-white/70'
                                         }`}>{s.room?.name}</span>
                                         {isChosen && <div className="absolute top-2 right-3 text-[10px] animate-bounce">✓</div>}
                                       </button>
                                     );
                                   })}
                                 </div>
                               </div>
                             ))}
                           </div>
                        </div>
                      ));
                    })()}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── Step 2: Ghế & Combo ── */}
          {currentStep === 2 && (
            <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="bg-white p-8 rounded-[48px] border border-slate-100 shadow-sm space-y-6">
                <h2 className="text-xl font-black text-ink uppercase tracking-tight">Chọn chỗ ngồi</h2>
                {seatMapState.loading ? <LoadingState /> : (
                  <BookingSeatMap
                    seatMap={seatMapState.data}
                    selectedSeatIds={selectedSeats.map(s => s.id)}
                    onToggleSeat={handleToggleSeat}
                    basePrice={selectedSchedule?.basePrice}
                  />
                )}
              </div>
              <div className="space-y-4">
                <h2 className="text-xl font-black text-ink uppercase tracking-tight ml-1">Combo Bắp & Nước</h2>
                <ComboPicker selectedCombos={selectedCombos} setSelectedCombos={setSelectedCombos} />
              </div>
            </div>
          )}

          {/* ── Step 3: Thanh toán ── */}
          {currentStep === 3 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="bg-white p-8 rounded-[48px] border border-slate-100 shadow-sm space-y-8">
                <div className="flex items-center gap-5 pb-6 border-b border-slate-100">
                  <div className="w-14 h-14 bg-flame-50 rounded-2xl flex items-center justify-center text-2xl">💳</div>
                  <div>
                    <h2 className="text-2xl font-black text-ink uppercase tracking-tight">Thanh toán vé</h2>
                    <p className="text-slate-400 font-medium text-sm italic">Kiểm tra thông tin trước khi xác nhận.</p>
                  </div>
                </div>

                {/* Order summary */}
                <div className="bg-slate-50 rounded-[32px] p-6 border border-slate-100 space-y-4">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Chi tiết đơn hàng</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-bold text-slate-600">🎬 {selectedMovie?.title}</span>
                    </div>
                    {selectedSchedule && (
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-500 font-bold">🕒 {toVNTime(selectedSchedule.startAt)} · {selectedDateKey}</span>
                        <span className="text-slate-500 font-bold">{selectedSchedule.room?.cinema?.name}</span>
                      </div>
                    )}
                    <div className="h-px bg-slate-200 my-2" />
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-black text-slate-700">
                        💺 Ghế: {selectedSeats.map(s => `${s.rowLabel}${s.seatNumber}`).join(', ')}
                      </span>
                      <span className="font-black text-ink">{currency(totalSeatPrice)}</span>
                    </div>
                    {selectedCombos.length > 0 && (
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-black text-slate-700">
                          🍿 Combo: {selectedCombos.map(c => `${c.name} ×${c.quantity}`).join(', ')}
                        </span>
                        <span className="font-black text-ink">{currency(totalComboPrice)}</span>
                      </div>
                    )}
                    <div className="h-px bg-slate-200" />
                    <div className="flex justify-between items-center">
                      <span className="text-base font-black text-ink uppercase">Tổng cộng</span>
                      <span className="text-2xl font-black text-flame-600">{currency(totalPrice)}</span>
                    </div>
                  </div>
                </div>

                {/* Payment method */}
                <div className="space-y-3">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Phương thức thanh toán</h4>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {[
                      { id: 'MOMO', label: 'Ví MoMo', icon: '💜', desc: 'Nhanh • Ưu đãi' },
                      { id: 'ZALOPAY', label: 'Ví ZaloPay', icon: '🔵', desc: 'Siêu nhanh • Bảo mật' },
                      { id: 'VNPAY', label: 'VNPay QR', icon: '🪪', desc: 'Ngân hàng nội địa' },
                    ].map(pm => (
                      <div
                        key={pm.id}
                        onClick={() => setPaymentMethod(pm.id)}
                        className={`p-5 rounded-[24px] border-2 cursor-pointer transition-all flex items-center gap-4 ${
                          paymentMethod === pm.id ? 'border-flame-500 bg-flame-50 shadow-md' : 'border-slate-100 bg-white hover:border-slate-200'
                        }`}
                      >
                        <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center text-2xl shadow-sm">{pm.icon}</div>
                        <div>
                          <p className="font-black text-ink uppercase tracking-tight text-sm">{pm.label}</p>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">{pm.desc}</p>
                        </div>
                        <div className={`ml-auto w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          paymentMethod === pm.id ? 'border-flame-500 bg-flame-500' : 'border-slate-300'
                        }`}>
                          {paymentMethod === pm.id && <div className="w-2 h-2 rounded-full bg-white" />}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* User info */}
                <div className="bg-slate-50 rounded-[24px] p-5 border border-slate-100 space-y-3">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Thông tin liên hệ</h4>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500 font-bold">Khách hàng</span>
                    <span className="font-black text-ink">{currentUser?.fullName || currentUser?.name}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500 font-bold">Email</span>
                    <span className="font-bold text-slate-600">{currentUser?.email}</span>
                  </div>
                </div>

                <p className="text-[10px] text-slate-400 font-bold italic text-center px-4 leading-relaxed uppercase tracking-tighter opacity-70">
                  * Vé đã mua không thể hoàn trả sau 30 phút trước giờ chiếu.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Navigation buttons */}
        <div className="flex items-center justify-between pt-4">
          <Button variant="secondary" onClick={handleBack} disabled={currentStep === 0}
            className={`h-14 px-10 rounded-[22px] text-sm font-black uppercase tracking-widest ${currentStep === 0 ? 'invisible' : ''}`}>
            ← Quay lại
          </Button>
          {currentStep === STEPS.length - 1 ? (
            <Button onClick={handleConfirmBooking} disabled={isBooking}
              className="h-14 px-14 rounded-[22px] shadow-2xl shadow-flame-200/60 text-base font-black uppercase tracking-[0.1em] scale-105 active:scale-95 transition-all">
              {isBooking ? 'Đang xử lý...' : `Xác nhận · ${currency(totalPrice)}`}
            </Button>
          ) : (
            <Button onClick={handleNext} disabled={!canGoNext}
              className="h-14 px-14 rounded-[22px] shadow-xl shadow-flame-100 text-sm font-black uppercase tracking-widest active:scale-95 transition-all">
              Tiếp theo →
            </Button>
          )}
        </div>
      </div>

      {/* ── Sidebar Summary ── */}
      <aside className="sticky top-28 hidden lg:block">
        <div className="bg-white rounded-[48px] border border-slate-100 shadow-2xl shadow-slate-200/50 overflow-hidden">
          {/* Poster */}
          <div className="relative h-52">
            <img
              src={resolveUrl(selectedMovie?.posterUrl) || 'https://images.unsplash.com/photo-1542204113-68f44d1ed36d?q=80&w=600'}
              className="w-full h-full object-cover"
              alt="Poster"
              onError={e => { e.target.src = 'https://images.unsplash.com/photo-1542204113-68f44d1ed36d?q=80&w=600'; }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
            <div className="absolute bottom-5 left-6 right-6">
              <span className="text-[10px] font-black text-flame-500 uppercase tracking-[0.3em] block mb-1">Phim đang chọn</span>
              <h4 className="text-xl font-black text-white uppercase tracking-tighter line-clamp-2 leading-tight">
                {selectedMovie?.title || 'Chưa chọn phim'}
              </h4>
            </div>
          </div>

          {/* Info */}
          <div className="p-8 space-y-6">
            {[
              {
                icon: '🏢',
                label: 'Cụm rạp',
                value: selectedCinema?.name || (selectedSchedule?.room?.cinema?.name) || 'Chưa chọn',
              },
              {
                icon: '🕒',
                label: 'Suất chiếu',
                value: selectedSchedule
                  ? `${toVNTime(selectedSchedule.startAt)} · ${selectedDateKey || ''} · ${selectedSchedule.room?.name || ''}`
                  : 'Chưa chọn suất',
              },
              {
                icon: '💺',
                label: `Chỗ ngồi (${selectedSeats.length})`,
                value: selectedSeats.length > 0
                  ? selectedSeats.map(s => `${s.rowLabel}${s.seatNumber}`).join(', ')
                  : 'Chưa chọn ghế',
              },
            ].map(({ icon, label, value }) => (
              <div key={label} className="flex items-start gap-4">
                <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-base shrink-0">{icon}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">{label}</p>
                  <p className="text-sm font-bold text-ink leading-snug">{value}</p>
                </div>
              </div>
            ))}

            {selectedCombos.length > 0 && (
              <div className="flex items-start gap-4">
                <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-base shrink-0">🍿</div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Combo</p>
                  <p className="text-xs font-bold text-ink">{selectedCombos.map(c => `${c.name} ×${c.quantity}`).join(', ')}</p>
                </div>
              </div>
            )}

            {/* Price breakdown */}
            <div className="pt-6 border-t border-dashed border-slate-200 space-y-3">
              {totalSeatPrice > 0 && (
                <div className="flex justify-between text-xs">
                  <span className="font-bold text-slate-500">Ghế ({selectedSeats.length})</span>
                  <span className="font-black text-ink">{currency(totalSeatPrice)}</span>
                </div>
              )}
              {totalComboPrice > 0 && (
                <div className="flex justify-between text-xs">
                  <span className="font-bold text-slate-500">Combo</span>
                  <span className="font-black text-ink">{currency(totalComboPrice)}</span>
                </div>
              )}
              <div className="flex justify-between items-end pt-2">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Tổng tiền</p>
                <p className="text-3xl font-black text-flame-600 tracking-tighter leading-none">{currency(totalPrice)}</p>
              </div>
            </div>

            <p className="text-[9px] text-slate-400 font-bold italic leading-relaxed text-center uppercase tracking-tighter opacity-60">
              * Vé đã mua không thể hoàn trả sau 30 phút trước giờ chiếu.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
