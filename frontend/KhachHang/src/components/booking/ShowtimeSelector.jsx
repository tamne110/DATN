import { useState, useMemo, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { customerApi } from "../../api/customerApi.js";

// Chuyển ISO string → "YYYY-MM-DD" theo giờ Việt Nam
function toVNDateKey(isoStr) {
  return new Date(isoStr).toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
}

// Chuyển ISO string → "HH:MM" theo giờ Việt Nam
function toVNTime(isoStr) {
  return new Date(isoStr).toLocaleTimeString('vi-VN', {
    hour: '2-digit', minute: '2-digit', hour12: false,
    timeZone: 'Asia/Ho_Chi_Minh',
  });
}

// Format nhãn ngày (Hôm nay / Thứ X · DD/MM)
function formatDayLabel(dateKey) {
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
  if (dateKey === today) return 'HÔM NAY';
  const d = new Date(`${dateKey}T00:00:00+07:00`);
  return d.toLocaleDateString('vi-VN', { weekday: 'short' }).toUpperCase();
}

function formatDayNum(dateKey) {
  const d = new Date(`${dateKey}T00:00:00+07:00`);
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
}

function isDatePast(dateKey) {
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
  return dateKey < today;
}

function isDateToday(dateKey) {
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
  return dateKey === today;
}

export function ShowtimeSelector({ movieId, status, selectedId, onSelect }) {
  const navigate = useNavigate();
  const scrollRef = useRef(null);

  const [allSchedules, setAllSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDateKey, setSelectedDateKey] = useState(null);

  // Fetch TẤT CẢ suất chiếu của phim (không lọc theo ngày — để frontend group)
  useEffect(() => {
    if (!movieId) return;
    setLoading(true);
    setAllSchedules([]);
    setSelectedDateKey(null);

    customerApi.getSchedules({ movieId })
      .then(data => {
        const list = Array.isArray(data) ? data : [];
        setAllSchedules(list);
      })
      .catch(err => console.error("Lỗi lấy lịch chiếu:", err))
      .finally(() => setLoading(false));
  }, [movieId]);

  // Group suất chiếu theo ngày (VN timezone)
  const schedulesByDate = useMemo(() => {
    const map = {};
    allSchedules.forEach(s => {
      const dateKey = toVNDateKey(s.startAt);
      if (!map[dateKey]) map[dateKey] = [];
      map[dateKey].push(s);
    });
    // Sắp xếp theo ngày tăng dần
    return Object.fromEntries(
      Object.entries(map).sort(([a], [b]) => a.localeCompare(b))
    );
  }, [allSchedules]);

  // Danh sách ngày có suất chiếu (đã sort)
  const dateKeys = useMemo(() => Object.keys(schedulesByDate), [schedulesByDate]);

  // Tự động chọn ngày gần nhất (hôm nay hoặc tương lai có suất)
  useEffect(() => {
    if (dateKeys.length === 0) return;
    const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
    // Ưu tiên: ngày hôm nay hoặc ngày tương lai gần nhất
    const firstFuture = dateKeys.find(d => d >= today);
    const autoSelect = firstFuture || dateKeys[dateKeys.length - 1];
    setSelectedDateKey(autoSelect);

    // Scroll đến ngày đã chọn
    setTimeout(() => {
      const idx = dateKeys.indexOf(autoSelect);
      if (scrollRef.current && idx > 0) {
        const btnWidth = 96 + 12; // w-24 + gap-3
        scrollRef.current.scrollTo({ left: idx * btnWidth, behavior: 'smooth' });
      }
    }, 350);
  }, [dateKeys]);

  // Suất chiếu của ngày đang chọn, group theo rạp → định dạng phòng
  const groupedForSelectedDate = useMemo(() => {
    if (!selectedDateKey) return [];
    const daySchedules = schedulesByDate[selectedDateKey] || [];

    const cinemaMap = {};
    daySchedules.forEach(s => {
      const cinemaId = s.room?.cinema?.id || 'unknown';
      const cinemaName = s.room?.cinema?.name || 'RẠP';
      const roomType = s.room?.roomType || 'STANDARD';

      if (!cinemaMap[cinemaId]) {
        cinemaMap[cinemaId] = { id: cinemaId, name: cinemaName, rooms: {} };
      }
      const key = `${roomType}`;
      if (!cinemaMap[cinemaId].rooms[key]) {
        cinemaMap[cinemaId].rooms[key] = { type: roomType, showtimes: [] };
      }
      cinemaMap[cinemaId].rooms[key].showtimes.push({
        id: s.id,
        time: toVNTime(s.startAt),
        endTime: toVNTime(s.endAt),
        roomName: s.room?.name,
        startAt: s.startAt,
      });
    });

    return Object.values(cinemaMap).map(cinema => ({
      ...cinema,
      rooms: Object.values(cinema.rooms).sort((a, b) => a.type.localeCompare(b.type)),
    }));
  }, [selectedDateKey, schedulesByDate]);

  const isPreOrder = status === 'UPCOMING';

  const handleTimeClick = (scheduleId) => {
    if (onSelect) {
      onSelect(scheduleId);
    } else {
      navigate(`/booking?movieId=${movieId}&scheduleId=${scheduleId}`);
    }
  };

  // Kiểm tra suất đã qua (ngày hôm nay, giờ đã qua)
  const isShowtimePast = (startAt) => {
    return new Date(startAt) < new Date();
  };

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">

      {/* ── Date Selector ── */}
      <section className="space-y-4" id="showtimes-section">
        <div className="flex items-center justify-between">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            Chọn ngày xem
            {!loading && dateKeys.length > 0 && (
              <span className="ml-2 text-slate-300 normal-case tracking-normal font-medium">
                — {dateKeys.length} ngày có suất chiếu
              </span>
            )}
          </h3>
          {isPreOrder && (
            <span className="px-3 py-1 rounded-full bg-flame-500/10 text-flame-600 text-[10px] font-black uppercase tracking-widest border border-flame-500/20">
              Phim sắp chiếu · Đặt vé trước
            </span>
          )}
        </div>

        {loading ? (
          <div className="flex gap-3">
            {[1,2,3,4,5].map(i => (
              <div key={i} className="flex-none w-24 h-24 rounded-[32px] bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : dateKeys.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Hiện chưa có suất chiếu nào được lên lịch.</p>
          </div>
        ) : (
          <div className="relative w-full overflow-hidden">
            <div
              ref={scrollRef}
              id="date-scroll-container"
              className="flex gap-3 overflow-x-auto pb-3 scroll-smooth no-scrollbar w-full"
            >
              {dateKeys.map((dateKey) => {
                const past = isDatePast(dateKey);
                const today = isDateToday(dateKey);
                const isSelected = selectedDateKey === dateKey;
                const count = schedulesByDate[dateKey]?.length || 0;
                const dayNum = formatDayNum(dateKey);

                return (
                  <button
                    key={dateKey}
                    onClick={() => setSelectedDateKey(dateKey)}
                    disabled={past}
                    className={`flex-none w-24 h-24 rounded-[32px] flex flex-col items-center justify-center transition-all duration-500 border relative ${
                      isSelected
                        ? 'bg-ink border-ink text-white shadow-2xl scale-105'
                        : past
                          ? 'bg-slate-50/60 border-slate-100 text-slate-400 cursor-not-allowed'
                          : 'bg-white border-slate-100 text-slate-500 hover:border-flame-200 hover:bg-flame-50/20 hover:scale-[1.02]'
                    }`}
                  >
                    {/* Badge số suất */}
                    <div className={`absolute -top-1 -right-1 w-5 h-5 rounded-full text-[8px] font-black flex items-center justify-center ${
                      isSelected ? 'bg-flame-500 text-white' : 'bg-slate-200 text-slate-500'
                    }`}>
                      {count}
                    </div>

                    <span className={`text-[9px] font-black uppercase tracking-widest mb-1 ${
                      isSelected ? 'text-flame-400' : today ? 'text-flame-500' : 'text-slate-400'
                    }`}>
                      {formatDayLabel(dateKey)}
                    </span>
                    <span className="text-xl font-black">
                      {dayNum.split('/')[0]}
                    </span>
                    <span className="text-[10px] font-bold opacity-60">
                      Tháng {dayNum.split('/')[1]}
                    </span>
                  </button>
                );
              })}
            </div>
            {/* Fade right indicator */}
            <div className="absolute top-0 right-0 bottom-3 w-10 bg-gradient-to-l from-slate-50 to-transparent pointer-events-none" />
          </div>
        )}
      </section>

      {/* ── Showtime Grid ── */}
      <section className="space-y-8">
        <div className="flex items-center gap-4">
          <div className="h-[1px] flex-1 bg-slate-100" />
          <h2 className="text-2xl font-black text-ink uppercase tracking-tighter">
            {selectedDateKey ? (
              <>Suất chiếu · <span className="text-flame-600">{formatDayNum(selectedDateKey)}</span></>
            ) : 'Chọn khung giờ'}
          </h2>
          <div className="h-[1px] flex-1 bg-slate-100" />
        </div>

        {loading ? (
          <div className="py-16 flex justify-center items-center gap-2">
            <div className="w-2 h-2 bg-flame-500 rounded-full animate-bounce" />
            <div className="w-2 h-2 bg-flame-500 rounded-full animate-bounce" style={{animationDelay:'0.15s'}} />
            <div className="w-2 h-2 bg-flame-500 rounded-full animate-bounce" style={{animationDelay:'0.3s'}} />
          </div>
        ) : !selectedDateKey || groupedForSelectedDate.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <div className="text-4xl">🌵</div>
            <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">
              Không có suất chiếu nào trong ngày này.
            </p>
          </div>
        ) : (
          <div className="space-y-10">
            {groupedForSelectedDate.map((cinema) => (
              <div key={cinema.id} className="space-y-6">
                {/* Cinema header */}
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-flame-500" />
                  <h4 className="font-black text-ink uppercase tracking-widest text-sm">
                    {cinema.name}
                  </h4>
                </div>

                {cinema.rooms.map((room, rIdx) => (
                  <div
                    key={rIdx}
                    className="p-7 rounded-[40px] bg-white border border-slate-100 shadow-lg shadow-slate-100/60 space-y-6 relative overflow-hidden"
                  >
                    {/* Room type badge */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest shadow-sm ${
                          room.type.includes('IMAX') ? 'bg-indigo-600 text-white' :
                          room.type.includes('4DX') ? 'bg-purple-600 text-white' :
                          room.type.includes('VIP') ? 'bg-amber-500 text-white' :
                          'bg-emerald-500 text-white'
                        }`}>
                          {room.type}
                        </span>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic">
                          Phụ đề / Lồng tiếng
                        </span>
                      </div>
                      <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">
                        {room.showtimes.length} suất
                      </span>
                    </div>

                    {/* Showtime buttons */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                      {room.showtimes
                        .sort((a, b) => a.startAt.localeCompare(b.startAt))
                        .map((t) => {
                          const past = isShowtimePast(t.startAt);
                          const hour = parseInt(t.time.split(':')[0]);
                          const isChosen = selectedId === t.id;
                          return (
                            <button
                              key={t.id}
                              disabled={past}
                              onClick={() => handleTimeClick(t.id)}
                              className={`group h-[72px] rounded-[24px] flex flex-col items-center justify-center border-2 transition-all duration-500 relative overflow-hidden ${
                                isChosen
                                  ? 'bg-ink border-ink text-white shadow-2xl scale-105'
                                  : past
                                    ? 'bg-slate-50 border-slate-100 opacity-40 cursor-not-allowed'
                                    : 'bg-white border-slate-100 hover:border-flame-500 hover:scale-105 hover:shadow-xl hover:shadow-flame-500/20'
                              }`}
                            >
                              {!past && !isChosen && (
                                <div className="absolute inset-0 bg-flame-500 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
                              )}
                              <span className={`text-lg font-black tracking-tight relative z-10 transition-colors duration-500 ${
                                isChosen ? 'text-white' : past ? 'text-slate-300' : 'text-ink group-hover:text-white'
                              }`}>
                                {t.time}
                              </span>
                              <span className={`text-[8px] font-black uppercase tracking-widest relative z-10 transition-colors duration-500 ${
                                isChosen ? 'text-flame-400' : past ? 'text-slate-200' : 'text-slate-400 group-hover:text-white/70'
                              }`}>
                                {t.roomName}
                              </span>
                              {hour >= 21 && !past && !isChosen && (
                                <div className="absolute top-1 right-2 text-[7px] font-black text-flame-500 group-hover:text-white/80 relative z-10 uppercase tracking-tighter animate-pulse">
                                  Late Night
                                </div>
                              )}
                            </button>
                          );
                        })}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Legend */}
      {!loading && dateKeys.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3 py-4 px-6 rounded-3xl bg-slate-50/50 border border-slate-100">
          {/* Suất đã qua */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-[12px] bg-slate-50 border border-slate-100 flex items-center justify-center opacity-40">
              <span className="text-[10px] font-black text-slate-400">--:--</span>
            </div>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Suất đã qua</span>
          </div>

          {/* Còn đặt được */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-[12px] bg-white border-2 border-slate-100 flex items-center justify-center">
              <span className="text-[10px] font-black text-ink">▶</span>
            </div>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Còn đặt được</span>
          </div>

          {/* Hover / đang chọn */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-[12px] bg-flame-500 flex items-center justify-center">
              <span className="text-[10px] font-black text-white">▶</span>
            </div>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Đang chọn</span>
          </div>

          {/* IMAX */}
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-indigo-600 text-white text-[9px] font-black uppercase">IMAX</span>
            <span className="px-2 py-0.5 rounded-md bg-purple-600 text-white text-[9px] font-black uppercase">4DX</span>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Định dạng đặc biệt</span>
          </div>

          {/* Badge số suất */}
          <div className="flex items-center gap-2 ml-auto">
            <div className="w-5 h-5 rounded-full bg-flame-500 text-white text-[8px] font-black flex items-center justify-center shadow-sm">3</div>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Số suất trong ngày (badge trên lịch)</span>
          </div>
        </div>
      )}
    </div>
  );
}
