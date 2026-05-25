import { useEffect, useMemo, useState } from 'react';
import { staffApi } from '../api/staffApi.js';
import { Button } from '../components/shared/Button.jsx';
import { LoadingState } from '../components/shared/LoadingState.jsx';
import { SeatMap } from '../components/shared/SeatMap.jsx';
import { ComboSelector } from '../components/shared/ComboSelector.jsx';
import { currency, dateTime, resolveUrl } from '../utils/format.js';
import { toast } from 'react-hot-toast';

export function CounterSalesPage() {
  const [selectedMovieId, setSelectedMovieId] = useState('');
  const [selectedCinemaId, setSelectedCinemaId] = useState('');
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [selectedScheduleId, setSelectedScheduleId] = useState('');
  const [selectedSeats, setSelectedSeats] = useState([]); 
  const [selectedCombos, setSelectedCombos] = useState([]);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [saleResult, setSaleResult] = useState(null);
  const [activeStep, setActiveStep] = useState(0);
  
  const [view, setView] = useState('sale'); // 'sale' or 'history'
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [movies, setMovies] = useState([]);  // Danh sách phim để hiển thị và chọn
  const [cinemas, setCinemas] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchHistory = async () => {
    try {
      setLoadingHistory(true);
      const data = await staffApi.getSalesHistory();
      setHistory(data);
    } catch (error) {
      toast.error('Không thể tải lịch sử bán vé');
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    if (view === 'history') {
      fetchHistory();
    }
  }, [view]);

  useEffect(() => {
    const init = async () => {
      try {
        const [movieData, cinemaData] = await Promise.all([
          staffApi.getMovies(),
          staffApi.getCinemas()
        ]);
        setMovies(movieData);
        setCinemas(cinemaData);
        if (movieData.length) setSelectedMovieId(movieData[0].id);
        if (cinemaData.length) setSelectedCinemaId(cinemaData[0].id);
      } catch (err) {
        toast.error('Lỗi tải dữ liệu ban đầu');
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  useEffect(() => {
    if (selectedCinemaId) {
      staffApi.getRoomsByCinema(selectedCinemaId).then(setRooms);
    }
  }, [selectedCinemaId]);

  useEffect(() => {
    if (selectedMovieId && selectedCinemaId) {
      staffApi.getSchedules({ 
        movieId: selectedMovieId, 
        cinemaId: selectedCinemaId, 
        roomId: selectedRoomId 
      }).then(data => {
        const sorted = [...data].sort((a,b) => a.startAt.localeCompare(b.startAt));
        setSchedules(sorted);
        if (sorted.length && !sorted.some(s => s.id === selectedScheduleId)) {
          setSelectedScheduleId(sorted[0].id);
        } else if (!sorted.length) {
          setSelectedScheduleId('');
        }
      });
    }
  }, [selectedMovieId, selectedCinemaId, selectedRoomId]);

  const [seatMap, setSeatMap] = useState(null);
  const [loadingSeatMap, setLoadingSeatMap] = useState(false);

  useEffect(() => {
    if (selectedScheduleId) {
      setLoadingSeatMap(true);
      staffApi.getSeatMap(selectedScheduleId)
        .then(setSeatMap)
        .catch(() => toast.error('Lỗi tải sơ đồ ghế'))
        .finally(() => setLoadingSeatMap(false));
    } else {
      setSeatMap(null);
    }
  }, [selectedScheduleId]);

  const selectedMovie = movies.find(m => m.id === selectedMovieId);
  const selectedSchedule = schedules.find(s => s.id === selectedScheduleId);

  const totalSeatPrice = selectedSeats.reduce((sum, s) => {
    let price = Number(selectedSchedule?.basePrice || 0);
    if (s.seatType === 'VIP') price += 20000;
    if (s.seatType === 'COUPLE') price *= 2;
    return sum + price;
  }, 0);
  const totalComboPrice = selectedCombos.reduce((sum, c) => sum + Number(c.price || 0) * c.quantity, 0);
  const totalAmount = totalSeatPrice + totalComboPrice;

  const handleToggleSeat = (seat) => {
    const isSelected = selectedSeats.some(s => s.id === seat.id);
    if (isSelected) {
      setSelectedSeats(prev => prev.filter(s => s.id !== seat.id));
    } else {
      setSelectedSeats(prev => [...prev, seat]);
    }
  };

  const handleSubmit = async () => {
    if (!selectedScheduleId || !selectedSeats.length) {
      toast.error('Vui lòng chọn suất chiếu và ghế!');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        scheduleId: selectedScheduleId,
        seatIds: selectedSeats.map(s => s.id),
        customerEmail: email || null,
        combos: selectedCombos.map(c => ({
          comboId: c.comboId,
          quantity: c.quantity,
          customization: c.isCustom ? { flavor: c.flavor, drinkType: c.drinkType } : null
        })),
        paymentMethod: 'CASH',
      };
      const result = await staffApi.createCounterSale(payload);
      setSaleResult(result);
      setSelectedSeats([]);
      setSelectedCombos([]);
      setEmail('');
      
      // Refresh seat map after sale
      const newMap = await staffApi.getSeatMap(selectedScheduleId);
      setSeatMap(newMap);

      toast.success('Bán vé thành công!');
    } catch (error) {
      toast.error(error.message || 'Lỗi hệ thống');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="min-h-screen font-sans selection:bg-staff-500/20 pb-20 animate-in fade-in duration-300">
      <div className="max-w-[1600px] mx-auto px-6 pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-8 items-start">
          
          {/* Main Area */}
          <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-200">
               <div className="space-y-1">
                  <h1 className="text-4xl font-black text-slate-900 tracking-tighter italic uppercase">Bán vé tại quầy</h1>
                  <p className="text-sm font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                    <span className="w-2 h-2 bg-staff-500 rounded-full animate-pulse"></span>
                    Hệ thống bán vé trực tiếp nhân viên
                  </p>
               </div>
               <div className="flex items-center gap-3 bg-white/50 backdrop-blur-md p-2 rounded-2xl border border-white/60 shadow-sm">
                  <button 
                    onClick={() => setView('sale')}
                    className={`px-6 py-2.5 rounded-xl font-black text-xs uppercase tracking-widest active:scale-95 transition-all ${
                      view === 'sale' ? 'bg-staff-500 text-white shadow-lg shadow-staff-500/20' : 'text-slate-400 hover:bg-slate-100'
                    }`}
                  >
                    Bán vé
                  </button>
                  <button 
                    onClick={() => setView('history')}
                    className={`px-6 py-2.5 rounded-xl font-black text-xs uppercase tracking-widest active:scale-95 transition-all ${
                      view === 'history' ? 'bg-staff-500 text-white shadow-lg shadow-staff-500/20' : 'text-slate-400 hover:bg-slate-100'
                    }`}
                  >
                    Lịch sử
                  </button>
               </div>
            </div>

            {view === 'sale' ? (
              <>
                {/* Filter Section */}
                <div className="panel p-8 space-y-6">
                   <div className="space-y-4">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] block">1. Chọn Bộ Phim</label>
                      <div className="flex gap-4 overflow-x-auto pb-2 custom-scrollbar">
                         {movies.map(m => (
                           <button 
                            key={m.id}
                            onClick={() => {
                              setSelectedMovieId(m.id);
                              setSelectedSeats([]); // Reset seats when movie changes
                            }}
                            className={`relative flex-none w-24 aspect-[2/3] rounded-xl border-4 transition-all duration-300 overflow-hidden ${
                              m.id === selectedMovieId ? 'border-staff-500 scale-105 shadow-xl' : 'border-transparent opacity-60 grayscale hover:grayscale-0'
                            }`}
                           >
                             <img src={resolveUrl(m.posterUrl)} className="w-full h-full object-cover" alt="" />
                           </button>
                         ))}
                      </div>
                   </div>

                   <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="space-y-2">
                         <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Rạp chiếu</label>
                         <select className="field !bg-slate-50/50" value={selectedCinemaId} onChange={e => {
                           setSelectedCinemaId(e.target.value);
                           setSelectedSeats([]);
                         }}>
                            {cinemas.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                         </select>
                      </div>
                      <div className="space-y-2">
                         <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Phòng chiếu</label>
                         <select className="field !bg-slate-50/50" value={selectedRoomId} onChange={e => {
                           setSelectedRoomId(e.target.value);
                           setSelectedSeats([]);
                         }}>
                            <option value="">Tất cả phòng</option>
                            {rooms.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                         </select>
                      </div>
                      <div className="space-y-2">
                         <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Suất chiếu khả dụng</label>
                          <select className="field !bg-slate-50" value={selectedScheduleId} onChange={e => {
                            setSelectedScheduleId(e.target.value);
                            setSelectedSeats([]);
                          }}>
                             <option value="">-- Chọn suất chiếu --</option>
                             {schedules.map(s => (
                               <option key={s.id} value={s.id}>{dateTime(s.startAt).split(' ')[1]} - {s.room?.name}</option>
                             ))}
                          </select>
                      </div>
                   </div>
                </div>

                {/* Selection Tabs */}
                <div className="panel overflow-hidden">
                   <div className="flex border-b border-slate-100 bg-slate-50/30">
                      {['Chọn Ghế', 'Dịch Vụ Combo'].map((step, i) => (
                        <button 
                          key={step}
                          onClick={() => setActiveStep(i)}
                          className={`flex-1 py-5 text-xs font-black uppercase tracking-[0.2em] transition-all relative ${
                            activeStep === i ? 'text-staff-600 bg-white' : 'text-slate-400 hover:text-slate-600'
                          }`}
                        >
                          {step}
                          {activeStep === i && <div className="absolute bottom-0 left-0 w-full h-1 bg-staff-500"></div>}
                        </button>
                      ))}
                   </div>

                   <div className="p-8 min-h-[400px]">
                      {activeStep === 0 ? (
                        selectedScheduleId ? (
                          <SeatMap 
                            seatMap={seatMap}
                            selectedSeatIds={selectedSeats.map(s => s.id)}
                            onToggleSeat={handleToggleSeat}
                            basePrice={selectedSchedule?.basePrice}
                            loading={loadingSeatMap}
                          />
                        ) : (
                          <div className="h-full flex flex-col items-center justify-center text-slate-300 gap-4 py-20">
                             <div className="w-20 h-20 rounded-full bg-slate-50 flex items-center justify-center text-3xl">💺</div>
                             <p className="font-bold uppercase tracking-widest text-[10px]">Vui lòng chọn suất chiếu để xem sơ đồ ghế</p>
                          </div>
                        )
                      ) : (
                        <ComboSelector 
                          selectedCombos={selectedCombos}
                          setSelectedCombos={setSelectedCombos}
                        />
                      )}
                   </div>
                </div>
              </>
            ) : (
              <div className="space-y-6">
                 {loadingHistory ? (
                   <div className="panel p-20 flex flex-col items-center justify-center gap-4">
                      <div className="w-12 h-12 border-4 border-staff-500/20 border-t-staff-500 rounded-full animate-spin"></div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Đang tải lịch sử...</p>
                   </div>
                 ) : history.length === 0 ? (
                   <div className="panel p-20 flex flex-col items-center justify-center gap-4 text-slate-300">
                      <div className="w-20 h-20 rounded-full bg-slate-50 flex items-center justify-center text-3xl">📜</div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-center">Bạn chưa thực hiện giao dịch nào</p>
                      <Button onClick={() => setView('sale')} className="!bg-slate-100 !text-slate-600 mt-4">Bắt đầu bán vé</Button>
                   </div>
                 ) : (
                   <div className="grid gap-4">
                      {history.map(item => (
                        <div key={item.id} className="panel p-6 hover:shadow-xl transition-all group">
                           <div className="flex items-center justify-between gap-6">
                              <div className="flex items-center gap-5">
                                 <div className="w-14 h-20 bg-slate-200 rounded-lg overflow-hidden flex-none">
                                    <img src={resolveUrl(item.schedule?.movie?.posterUrl)} className="w-full h-full object-cover" alt="" />
                                 </div>
                                 <div className="space-y-1">
                                    <p className="text-[9px] font-black text-staff-500 uppercase tracking-[0.2em]">{item.code}</p>
                                    <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight">{item.schedule?.movie?.title}</h3>
                                    <p className="text-[10px] font-bold text-slate-500 italic">
                                       {dateTime(item.schedule?.startAt)} · Phòng {item.schedule?.room?.name}
                                    </p>
                                 </div>
                              </div>
                              <div className="text-right space-y-1">
                                 <p className="text-base font-black text-slate-900">{currency(item.totalAmount)}</p>
                                 <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                                    {item.tickets?.length} vé · {item.bookingCombos?.length} combos
                                 </p>
                                 <div className="pt-2">
                                    <span className="px-2 py-0.5 rounded-md bg-green-50 text-green-600 text-[8px] font-black uppercase tracking-widest border border-green-100">
                                       Đã thanh toán (Quầy)
                                    </span>
                                 </div>
                              </div>
                           </div>
                        </div>
                      ))}
                   </div>
                 )}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="sticky top-6">
             <div className="panel !p-0 overflow-hidden shadow-2xl border-white/60">
                <div className="aspect-[4/5] relative bg-slate-200">
                   {selectedMovie?.posterUrl && (
                     <img src={resolveUrl(selectedMovie.posterUrl)} className="w-full h-full object-cover" alt="" />
                   )}
                   <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent opacity-80"></div>
                   <div className="absolute bottom-0 left-0 p-8 w-full">
                      <p className="text-[10px] font-black text-staff-400 uppercase tracking-widest mb-1">Thanh toán</p>
                      <h2 className="text-2xl font-black text-white italic uppercase tracking-tighter line-clamp-2">{selectedMovie?.title || 'Chưa chọn phim'}</h2>
                   </div>
                </div>

                <div className="p-8 space-y-6">
                   <div className="flex justify-between items-start">
                       <div className="space-y-1">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Rạp & Phòng</p>
                          <p className="text-xs font-bold text-slate-800">{selectedSchedule?.room?.cinema?.name} · Phòng {selectedSchedule?.room?.name}</p>
                       </div>
                       <div className="text-right space-y-1">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Thời gian</p>
                          <p className="text-xs font-bold text-slate-800">{selectedSchedule ? dateTime(selectedSchedule.startAt) : '--:--'}</p>
                       </div>
                    </div>

                   <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ghế ({selectedSeats.length})</p>
                        <p className="text-sm font-black text-slate-900">{selectedSeats.length ? selectedSeats.map(s => `${s.rowLabel}${s.seatNumber}`).join(', ') : 'Chưa chọn'}</p>
                      </div>
                      <p className="text-sm font-black text-staff-600">{currency(totalSeatPrice)}</p>
                   </div>

                   {selectedCombos.length > 0 && (
                     <div className="pt-4 border-t border-slate-100 flex justify-between items-start">
                        <div className="flex-1">
                           <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Combos</p>
                           {selectedCombos.map(c => (
                             <p key={c.comboId} className="text-[10px] font-bold text-slate-600 italic">{c.name} x{c.quantity}</p>
                           ))}
                        </div>
                        <p className="text-sm font-black text-staff-600">{currency(totalComboPrice)}</p>
                     </div>
                   )}

                   <div className="pt-6 border-t border-slate-200">
                      <div className="flex justify-between items-end mb-6">
                         <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Tổng tiền</p>
                         <p className="text-4xl font-black text-staff-600 tracking-tighter">{currency(totalAmount)}</p>
                      </div>
                      <div className="space-y-3">
                         <div className="flex justify-between items-center bg-slate-50 p-3 rounded-xl border border-slate-100">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Phương thức</span>
                            <span className="text-[10px] font-black text-slate-900 uppercase tracking-tighter flex items-center gap-1">
                               <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                               Tiền mặt (CASH)
                            </span>
                         </div>
                         <div className="space-y-1">
                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1">Email khách hàng (Gửi vé)</label>
                            <input className="field !bg-slate-50" placeholder="Nhập email để gửi vé..." value={email} onChange={e => setEmail(e.target.value)} />
                         </div>
                         <Button className="w-full h-14 !rounded-2xl !bg-staff-500 shadow-xl shadow-staff-500/20 font-black uppercase tracking-widest" disabled={!selectedScheduleId || !selectedSeats.length || submitting} onClick={handleSubmit}>
                            {submitting ? 'Đang xử lý...' : 'Xác nhận bán vé'}
                         </Button>
                      </div>
                   </div>

                   {saleResult && (
                     <div className="p-4 bg-green-50 rounded-2xl border border-green-100 flex flex-col items-center gap-2">
                        <p className="text-[10px] font-black text-green-600 uppercase tracking-widest">Giao dịch thành công</p>
                        <p className="text-lg font-black text-green-700">#{saleResult.code}</p>
                        <button onClick={() => setSaleResult(null)} className="text-[9px] font-bold text-green-600/40 uppercase tracking-widest">Đóng</button>
                     </div>
                   )}
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
