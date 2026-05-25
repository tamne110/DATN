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
  available: 'text-slate-700 hover:text-staff-500 hover:scale-110',
  vip: 'text-amber-500 hover:text-amber-400 hover:scale-110',
  couple: 'text-rose-500 hover:text-rose-400 hover:scale-110',
  held: 'text-slate-400 cursor-not-allowed opacity-40',
  sold: 'text-slate-300 cursor-not-allowed opacity-20',
  unavailable: 'text-slate-200 cursor-not-allowed opacity-10',
  selected: 'text-staff-500 scale-125 drop-shadow-xl ring-4 ring-staff-500/10 rounded-lg z-20',
};

export function SeatMap({ seatMap, selectedSeatIds, onToggleSeat, basePrice = 75000, originalSeatIds = [] }) {
  const groupedRows = useMemo(() => {
    if (!seatMap || !Array.isArray(seatMap.seats)) return {};
    
    const rows = {};
    seatMap.seats.forEach(seat => {
      if (!rows[seat.rowLabel]) rows[seat.rowLabel] = [];
      rows[seat.rowLabel].push(seat);
    });

    Object.keys(rows).forEach(label => {
      rows[label].sort((a, b) => a.columnNumber - b.columnNumber);
    });

    return Object.keys(rows).sort().reduce((obj, key) => {
      obj[key] = rows[key];
      return obj;
    }, {});
  }, [seatMap]);

  if (!seatMap?.seats?.length) {
    return (
      <div className="py-20 text-center space-y-4 rounded-3xl border border-dashed border-slate-200 bg-slate-50/50">
        <div className="w-12 h-12 border-4 border-staff-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Đang tải sơ đồ ghế...</p>
      </div>
    );
  }

  return (
    <div className="space-y-12 animate-in fade-in duration-300">
      {/* Legend */}
      <div className="flex flex-wrap justify-center items-center gap-x-6 gap-y-3 p-5 bg-white rounded-3xl border border-slate-200 shadow-sm">
        {[
          { icon: <SeatIcon className="w-4 h-4 text-slate-700" />, label: 'Thường' },
          { icon: <SeatIcon className="w-4 h-4 text-amber-500" />, label: 'VIP' },
          { icon: <DoubleSeatIcon className="w-5 h-5 text-rose-500" />, label: 'Couple' },
          { icon: <SeatIcon className="w-4 h-4 text-staff-500" />, label: 'Đang chọn' },
          { icon: <SeatIcon className="w-4 h-4 text-slate-300 opacity-20" />, label: 'Đã bán' },
        ].map((item, i) => (
          <div key={i} className="flex items-center gap-2">
            {item.icon}
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{item.label}</span>
          </div>
        ))}
      </div>

      {/* Screen */}
      <div className="relative pt-2 text-center">
         <div className="h-1.5 w-[80%] mx-auto bg-gradient-to-r from-transparent via-slate-300 to-transparent rounded-full shadow-sm"></div>
         <p className="mt-4 text-[9px] font-black text-slate-300 uppercase tracking-[0.8em]">MÀN HÌNH</p>
      </div>

      {/* Matrix */}
      <div className="overflow-x-auto pb-4 no-scrollbar">
        <div className="min-w-fit mx-auto px-4 flex flex-col gap-3">
          {Object.entries(groupedRows).map(([rowLabel, seats]) => (
            <div key={rowLabel} className="flex items-center justify-center gap-4 group/row">
              <div className="w-5 text-[10px] font-black text-slate-300 group-hover/row:text-staff-500 transition-colors uppercase">{rowLabel}</div>
              
              <div className="flex gap-2">
                {seats.map((seat) => {
                  const isSelected = selectedSeatIds.includes(seat.id);
                  const isOriginal = originalSeatIds.includes(seat.id);
                  const isSold = seat.status === 'sold';
                  const isHeld = seat.status === 'held';
                  const isUnavailable = seat.status === 'unavailable';
                  
                  // If it's our original seat, it's not "disabled" for us
                  const isDisabled = (isSold || isHeld || isUnavailable) && !isSelected && !isOriginal;

                  let finalPrice = Number(basePrice);
                  if (seat.seatType === 'VIP') finalPrice += 20000;
                  else if (seat.seatType === 'COUPLE') finalPrice *= 2;

                  const typeKey = seat.seatType?.toLowerCase() || 'available';
                  
                  // If selected, show purple. If it's original but NOT selected, show its type (Normal/VIP/...)
                  const statusClass = isSelected 
                    ? tones.selected 
                    : tones[isDisabled ? seat.status : typeKey];

                  return (
                    <button
                      key={seat.id}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => onToggleSeat({ ...seat, price: finalPrice })}
                      className={`relative group/seat flex flex-col items-center transition-all duration-300 ${statusClass}`}
                    >
                      {seat.seatType === 'COUPLE' ? (
                        <DoubleSeatIcon className="w-8 h-8" />
                      ) : (
                        <SeatIcon className="w-6 h-6" />
                      )}

                      <div className="absolute -top-8 bg-slate-800 text-white text-[8px] font-black px-2 py-0.5 rounded-lg opacity-0 scale-50 translate-y-2 group-hover/seat:opacity-100 group-hover/seat:scale-100 group-hover/seat:translate-y-0 transition-all z-30 pointer-events-none shadow-xl border border-white/10">
                        {seat.seatNumber} · {currency(finalPrice)}
                      </div>

                      <span className={`text-[7px] font-black mt-0.5 transition-all duration-300 ${isSelected ? 'text-staff-400 opacity-100' : 'text-slate-400 opacity-0 group-hover/seat:opacity-100'}`}>
                        {seat.seatNumber}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="w-5 text-[10px] font-black text-slate-300 group-hover/row:text-staff-500 transition-colors uppercase text-right">{rowLabel}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
