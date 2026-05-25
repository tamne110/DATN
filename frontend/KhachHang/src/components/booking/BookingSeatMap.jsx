import { useMemo } from 'react';
import { currency } from '../../utils/format.js';

// Icon Ghế Đơn
const SeatIcon = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor"><path d="M4 18v3h3v-3h10v3h3v-3h1c1.1 0 2-.9 2-2V9c0-1.1-.9-2-2-2V5c0-1.1-.9-2-2-2H7c-1.1 0-2 .9-2 2v2c-1.1 0-2 .9-2 2v7c0 1.1.9 2 2 2h1zM7 5h10v2H7V5zm-2 4h14v7H5V9z"/></svg>
);

// Icon Ghế Đôi
const DoubleSeatIcon = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor"><path d="M18 10V7c0-1.1-.9-2-2-2H8c-1.1 0-2 .9-2 2v3c-1.1 0-2 .9-2 2v5c0 1.1.9 2 2 2h1v2h2v-2h10v2h2v-2h1c1.1 0 2-.9 2-2v-5c0-1.1-.9-2-2-2zM8 7h8v3H8V7zm11 10H5v-5h14v5z"/></svg>
);

const tones = {
  available: 'text-slate-200 hover:text-flame-200 hover:scale-110',
  vip: 'text-amber-400 hover:text-amber-300 hover:scale-110',
  couple: 'text-rose-400 hover:text-rose-300 hover:scale-110',
  held: 'text-slate-600 cursor-not-allowed opacity-40',
  sold: 'text-slate-800 cursor-not-allowed opacity-20',
  unavailable: 'text-slate-100 cursor-not-allowed opacity-10',
  selected: 'text-flame-600 scale-125 drop-shadow-xl ring-4 ring-flame-100 rounded-lg z-20',
};

export function BookingSeatMap({ seatMap, selectedSeatIds, onToggleSeat, basePrice = 75000 }) {
  // 1. Nhóm ghế theo hàng (rowLabel)
  const groupedRows = useMemo(() => {
    if (!seatMap || !Array.isArray(seatMap.seats)) return {};
    
    const rows = {};
    seatMap.seats.forEach(seat => {
      if (!rows[seat.rowLabel]) rows[seat.rowLabel] = [];
      rows[seat.rowLabel].push(seat);
    });

    // Sắp xếp các ghế trong hàng theo columnNumber
    Object.keys(rows).forEach(label => {
      rows[label].sort((a, b) => a.columnNumber - b.columnNumber);
    });

    // Sắp xếp các hàng theo alphabet
    return Object.keys(rows).sort().reduce((obj, key) => {
      obj[key] = rows[key];
      return obj;
    }, {});
  }, [seatMap]);

  if (!seatMap) {
    return (
      <div className="py-20 text-center space-y-4">
        <div className="w-12 h-12 border-4 border-flame-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Đang tải sơ đồ ghế...</p>
      </div>
    );
  }

  return (
    <div className="space-y-16 animate-in fade-in duration-700">
      {/* Legend */}
      <div className="flex flex-wrap justify-center items-center gap-x-8 gap-y-4 p-8 bg-slate-50/50 rounded-[40px] border border-slate-100 backdrop-blur-sm">
        {[
          { icon: <SeatIcon className="w-5 h-5 text-slate-200" />, label: 'Thường' },
          { icon: <SeatIcon className="w-5 h-5 text-amber-400" />, label: 'VIP' },
          { icon: <DoubleSeatIcon className="w-7 h-7 text-rose-400" />, label: 'Couple' },
          { icon: <SeatIcon className="w-5 h-5 text-flame-600" />, label: 'Đang chọn' },
          { icon: <SeatIcon className="w-5 h-5 text-slate-800 opacity-20" />, label: 'Đã bán' },
        ].map((item, i) => (
          <div key={i} className="flex items-center gap-3">
            {item.icon}
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{item.label}</span>
          </div>
        ))}
      </div>

      {/* Sơ đồ ghế */}
      <div className="relative space-y-12">
        {/* Màn hình */}
        <div className="relative pt-4 text-center">
           <div className="h-1.5 w-[80%] mx-auto bg-gradient-to-r from-transparent via-slate-300 to-transparent rounded-full shadow-[0_15px_30px_-5px_rgba(0,0,0,0.1)]"></div>
           <p className="mt-6 text-[10px] font-black text-slate-400 uppercase tracking-[1em] opacity-60">MÀN HÌNH CHÍNH</p>
        </div>

        {/* Ma trận ghế */}
        <div className="overflow-x-auto pb-10 no-scrollbar">
          <div className="min-w-fit mx-auto px-12 flex flex-col gap-5">
            {Object.entries(groupedRows).map(([rowLabel, seats]) => (
              <div key={rowLabel} className="flex items-center justify-center gap-6 group/row">
                <div className="w-6 text-sm font-black text-slate-300 group-hover/row:text-flame-500 transition-colors uppercase select-none">{rowLabel}</div>
                
                <div className="flex gap-2.5 md:gap-3.5">
                  {seats.map((seat) => {
                    const isSelected = selectedSeatIds.includes(seat.id);
                    const isSold = seat.status === 'sold';
                    const isHeld = seat.status === 'held';
                    const isUnavailable = seat.status === 'unavailable';
                    const isDisabled = isSold || isHeld || isUnavailable;

                    // Tính giá hiển thị dựa trên loại ghế
                    let finalPrice = Number(basePrice);
                    if (seat.seatType === 'VIP') finalPrice += 20000;
                    else if (seat.seatType === 'COUPLE') finalPrice *= 2;

                    const typeKey = seat.seatType?.toLowerCase() || 'available';
                    const statusClass = isSelected ? tones.selected : tones[isDisabled ? seat.status : typeKey];

                    return (
                      <button
                        key={seat.id}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => onToggleSeat({ ...seat, price: finalPrice })}
                        className={`relative group/seat flex flex-col items-center transition-all duration-500 ${statusClass}`}
                      >
                        {seat.seatType === 'COUPLE' ? (
                          <DoubleSeatIcon className="w-10 h-10 md:w-12 md:h-12" />
                        ) : (
                          <SeatIcon className="w-7 h-7 md:w-8 md:h-8" />
                        )}

                        {/* Tooltip */}
                        <div className="absolute -top-10 bg-ink text-white text-[9px] font-black px-2.5 py-1 rounded-xl opacity-0 scale-50 translate-y-4 group-hover/seat:opacity-100 group-hover/seat:scale-100 group-hover/seat:translate-y-0 transition-all z-30 pointer-events-none shadow-2xl">
                          {seat.seatNumber} · {currency(finalPrice)}
                          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-ink rotate-45" />
                        </div>

                        {/* Nhãn số ghế (hiện khi hover hoặc chọn) */}
                        <span className={`text-[8px] font-black mt-1 transition-all duration-300 ${isSelected ? 'text-flame-700 opacity-100' : 'text-slate-400 opacity-0 group-hover/seat:opacity-100'}`}>
                          {seat.seatNumber}
                        </span>

                        {/* VIP Highlight animation */}
                        {seat.seatType === 'VIP' && !isSelected && !isDisabled && (
                          <div className="absolute inset-0 rounded-lg border-2 border-amber-400/20 animate-pulse pointer-events-none scale-125" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="w-6 text-sm font-black text-slate-300 group-hover/row:text-flame-500 transition-colors uppercase select-none text-right">{rowLabel}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer info */}
      <div className="max-w-md mx-auto py-6 px-10 rounded-3xl bg-slate-50 border border-slate-100 text-center space-y-2">
        <p className="text-[11px] text-slate-500 font-bold uppercase tracking-widest">Ghi chú trải nghiệm</p>
        <p className="text-xs text-slate-400 leading-relaxed italic">
          Các ghế màu <span className="text-amber-500 font-black">Amber (VIP)</span> nằm ở khu vực trung tâm, mang lại góc nhìn và âm thanh tối ưu nhất cho bạn.
        </p>
      </div>
    </div>
  );
}


