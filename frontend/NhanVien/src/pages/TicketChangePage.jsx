import { useState, useEffect } from 'react';
import { staffApi } from '../api/staffApi.js';
import { Card } from '../components/shared/Card.jsx';
import { Button } from '../components/shared/Button.jsx';
import { SectionTitle } from '../components/shared/SectionTitle.jsx';
import { ComboSelector } from '../components/shared/ComboSelector.jsx';
import { SeatMap } from '../components/shared/SeatMap.jsx';
import { currency, dateTime, resolveUrl } from '../utils/format.js';
import { toast } from 'react-hot-toast';

export function TicketChangePage() {
  const [bookingCode, setBookingCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [booking, setBooking] = useState(null);
  const [selectedCombos, setSelectedCombos] = useState([]);
  const [selectedSeatIds, setSelectedSeatIds] = useState([]);
  const [seatMap, setSeatMap] = useState(null);
  const [originalSeatIds, setOriginalSeatIds] = useState([]);
  const [updating, setUpdating] = useState(false);
  const [activeTab, setActiveTab] = useState('combos'); // 'combos' or 'seats'

  const handleSearch = async () => {
    if (!bookingCode) return;
    setLoading(true);
    setBooking(null);
    setSeatMap(null);
    setOriginalSeatIds([]);
    try {
      const data = await staffApi.searchAdjustment(bookingCode); 
      setBooking(data);
      const bookingSeatIds = data.seats?.map(s => s.id) || [];
      setSelectedSeatIds(bookingSeatIds);
      setOriginalSeatIds(bookingSeatIds);
      setSelectedCombos(data.combos?.map(c => ({
        comboId: c.comboId,
        name: c.combo?.name || 'Combo', 
        price: Number(c.price),
        quantity: c.quantity,
        isCustom: !!c.customization,
        flavor: c.customization?.flavor,
        drinkType: c.customization?.drinkType
      })) || []);

      // Fetch seat map for the schedule
      const seatsData = await staffApi.getSeatMap(data.scheduleId);
      setSeatMap(seatsData);
    } catch (error) {
      toast.error(error.message || 'Không tìm thấy mã đặt vé này.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateCombos = async () => {
    if (!booking) return;
    setUpdating(true);
    try {
      await staffApi.updateBookingCombos(booking.bookingId, { 
        combos: selectedCombos.map(c => ({ 
          comboId: c.comboId, 
          quantity: c.quantity,
          customization: c.isCustom ? { flavor: c.flavor, drinkType: c.drinkType } : null
        })) 
      });
      toast.success('Cập nhật combo thành công!');
      handleSearch(); 
    } catch (error) {
      toast.error(error.message || 'Lỗi khi cập nhật combo.');
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdateSeats = async () => {
    if (!booking) return;
    if (selectedSeatIds.length === 0) {
      toast.error('Vui lòng chọn ít nhất một ghế.');
      return;
    }
    setUpdating(true);
    try {
      await staffApi.updateBookingSeats(booking.bookingId, selectedSeatIds);
      toast.success('Cập nhật ghế thành công!');
      handleSearch();
    } catch (error) {
      toast.error(error.message || 'Lỗi khi cập nhật ghế.');
    } finally {
      setUpdating(false);
    }
  };

  const handleConfirmAdjustment = async () => {
    if (!booking) return;
    if (selectedSeatIds.length === 0) {
      toast.error('Vui lòng chọn ít nhất một ghế.');
      return;
    }

    setUpdating(true);
    try {
      const payload = {
        seatIds: selectedSeatIds,
        combos: selectedCombos.map(c => ({
          comboId: c.comboId,
          quantity: c.quantity,
          customization: c.isCustom ? { flavor: c.flavor, drinkType: c.drinkType } : null
        }))
      };

      await staffApi.adjustBooking(booking.bookingId, payload);
      toast.success('Điều chỉnh đơn hàng thành công!');
      handleSearch();
    } catch (error) {
      console.error('Adjustment Error:', error);
      toast.error(error.message || 'Lỗi khi điều chỉnh đơn hàng.');
    } finally {
      setUpdating(false);
    }
  };

  const handleToggleSeat = (seat) => {
    if (selectedSeatIds.includes(seat.id)) {
      setSelectedSeatIds(prev => prev.filter(id => id !== seat.id));
    } else {
      setSelectedSeatIds(prev => [...prev, seat.id]);
    }
  };

  const totalComboPrice = selectedCombos.reduce((a, b) => a + b.price * b.quantity, 0);
  
  // Calculate new ticket price based on selected seats and seat map
  const newTicketPrice = selectedSeatIds.reduce((sum, seatId) => {
    const seat = seatMap?.seats?.find(s => s.id === seatId);
    if (!seat) return sum;
    let price = Number(booking?.basePrice || 0);
    if (seat.seatType === 'VIP') price += 20000;
    else if (seat.seatType === 'COUPLE') price *= 2;
    return sum + price;
  }, 0);

  return (
    <div className="space-y-8 pb-32 animate-in fade-in duration-700">
      <SectionTitle 
        title="Điều Chỉnh Dịch Vụ & Ghế" 
        description="Thêm hoặc thay đổi các gói combo bắp nước và vị trí ghế ngồi cho các đơn hàng." 
      />

      <div className="panel p-6 flex gap-4">
        <div className="relative flex-1">
          <input 
            className="field !pl-12 !h-14 !bg-slate-50/50" 
            placeholder="Nhập mã đặt vé (ví dụ: CX882)..." 
            value={bookingCode}
            onChange={(e) => setBookingCode(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          />
          <span className="absolute left-4 top-4 text-slate-300 text-xl">🔍</span>
        </div>
        <Button 
          className="px-10 h-14 !rounded-2xl !bg-staff-500 font-black uppercase tracking-widest active:scale-95 transition-all shadow-lg shadow-staff-500/20" 
          onClick={handleSearch} 
          disabled={loading}
        >
          {loading ? 'Chờ...' : 'Tìm Kiếm'}
        </Button>
      </div>

      {booking ? (
        <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr] items-start">
          <div className="space-y-8">
            <div className="panel p-8">
              <div className="flex items-center justify-between gap-6 mb-8 pb-6 border-b border-slate-100">
                <div className="space-y-1">
                   <p className="text-[10px] font-black text-staff-500 uppercase tracking-[0.3em]">Thông tin đơn hàng</p>
                   <h3 className="text-2xl font-black text-slate-900 italic uppercase tracking-tighter">#{booking.bookingCode || booking.code}</h3>
                </div>
                <div className="text-right space-y-1">
                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ngày đặt</p>
                   <p className="text-xs font-bold text-slate-800">{dateTime(booking.createdAt || new Date())}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-8 text-[11px] font-black uppercase tracking-widest text-slate-400 mb-8">
                 <div>
                    <p className="mb-2">Phim được chọn</p>
                    <p className="text-lg text-slate-900 font-black italic tracking-normal normal-case">{booking.movieTitle}</p>
                 </div>
                 <div>
                    <p className="mb-2">Ghế & Phòng</p>
                    <div className="flex flex-wrap gap-2">
                       <span className="bg-staff-50 text-staff-600 px-3 py-1 rounded-lg border border-staff-100 text-xs shadow-sm">
                          {booking.roomName}
                       </span>
                       {booking.seats?.map(s => (
                         <span key={s.seatNumber} className="bg-slate-100 text-slate-700 px-3 py-1 rounded-lg text-xs shadow-sm">
                           {s.seatNumber}
                           {s.type !== 'NORMAL' && <span className="ml-1 text-[8px] opacity-60">({s.type})</span>}
                         </span>
                       ))}
                    </div>
                 </div>
              </div>

              <div className="p-6 bg-slate-50/50 rounded-3xl border border-slate-100">
                 <div className="flex items-center gap-3 mb-6">
                    <span className="text-xl">🎬</span>
                    <div>
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Suất chiếu</p>
                       <p className="text-sm font-black text-slate-800">{dateTime(booking.startTime)}</p>
                    </div>
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-white rounded-2xl border border-slate-100 text-center shadow-sm">
                       <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Tổng tiền vé</p>
                       <p className="text-lg font-black text-staff-600">{currency(booking.ticketPrice || 0)}</p>
                    </div>
                    <div className="p-4 bg-white rounded-2xl border border-slate-100 text-center shadow-sm">
                       <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Trạng thái</p>
                       <p className="text-lg font-black text-emerald-600">ĐÃ THANH TOÁN</p>
                    </div>
                 </div>
              </div>
            </div>

            <div className="panel p-4 pb-0 flex gap-1 bg-slate-100/50 rounded-3xl overflow-hidden mb-4">
              <button 
                onClick={() => setActiveTab('combos')}
                className={`flex-1 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all ${activeTab === 'combos' ? 'bg-white shadow-lg text-staff-600 scale-105' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Combo Bắp Nước
              </button>
              <button 
                onClick={() => setActiveTab('seats')}
                className={`flex-1 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all ${activeTab === 'seats' ? 'bg-white shadow-lg text-staff-600 scale-105' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Thay Đổi Vị Trí Ghế
              </button>
            </div>

            {activeTab === 'combos' ? (
              <div className="panel p-8">
                <div className="flex items-center gap-4 mb-4">
                   <div className="w-1.5 h-8 bg-staff-500 rounded-full shadow-xl"></div>
                   <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight italic">Điều Chỉnh Combo</h3>
                </div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-8 italic">Nhân viên có thể thêm hoặc thay đổi combo cho khách hàng</p>
                
                <ComboSelector selectedCombos={selectedCombos} setSelectedCombos={setSelectedCombos} />
                
                <div className="mt-12 flex items-center justify-between gap-6 pt-8 border-t border-slate-100">
                  <div className="space-y-1">
                     <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Phí combo mới</p>
                     <p className="text-2xl font-black text-staff-500 leading-none">{currency(totalComboPrice)}</p>
                  </div>
                  <Button 
                    className="px-12 h-14 !rounded-2xl !bg-staff-500 hover:!bg-staff-600 font-black uppercase tracking-widest shadow-xl shadow-staff-500/20 active:scale-95 transition-all" 
                    onClick={handleUpdateCombos} 
                    disabled={updating}
                  >
                    {updating ? 'Đang Lưu...' : 'Cập Nhật Combo'}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="panel p-8">
                <div className="flex items-center gap-4 mb-4">
                   <div className="w-1.5 h-8 bg-amber-500 rounded-full shadow-xl"></div>
                   <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight italic">Thay Đổi Vị Trí Ghế</h3>
                </div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-12 italic">Vị trí hiện tại: {booking.seats?.map(s => s.seatNumber).join(', ')}</p>
                
                <div className="bg-slate-100/50 rounded-3xl p-12 overflow-hidden border border-slate-200/60 shadow-inner">
                  <SeatMap 
                    seatMap={seatMap} 
                    selectedSeatIds={selectedSeatIds} 
                    onToggleSeat={handleToggleSeat}
                    basePrice={booking.basePrice || 75000}
                    originalSeatIds={originalSeatIds}
                  />
                </div>

                <div className="mt-12 flex items-center justify-between gap-6 pt-8 border-t border-slate-100">
                  <div className="space-y-1">
                     <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Thành tiền vé mới</p>
                     <p className="text-2xl font-black text-amber-500 leading-none">{currency(newTicketPrice)}</p>
                     <p className="text-[9px] font-bold text-slate-400 italic">Số lượng ghế: {selectedSeatIds.length}</p>
                  </div>
                  <Button 
                    className="px-12 h-14 !rounded-2xl !bg-amber-500 hover:!bg-amber-600 font-black uppercase tracking-widest shadow-xl shadow-amber-500/20 active:scale-95 transition-all border-none" 
                    onClick={handleUpdateSeats} 
                    disabled={updating}
                  >
                    {updating ? 'Đang Lưu...' : 'Cập Nhật Ghế'}
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="sticky top-24 space-y-8">
            <div className="panel !p-0 overflow-hidden shadow-2xl border-white/60">
              <div className="p-8 space-y-6">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-4 italic">Tóm tắt điều chỉnh</p>
                
                <div className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-black text-slate-400 uppercase tracking-widest">Vé (Tạm tính)</span>
                      <span className="font-black text-slate-800">{currency(newTicketPrice)}</span>
                    </div>
                    {selectedSeatIds.length > 0 && seatMap && (
                      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                        <div className="flex flex-wrap gap-1">
                          {selectedSeatIds.map(sid => {
                            const s = seatMap.seats.find(x => x.id === sid);
                            return (
                              <span key={sid} className="text-[10px] font-black px-2 py-1 bg-white rounded border border-slate-200">
                                {s?.seatNumber}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="flex justify-between items-center text-xs pt-4 border-t border-dashed border-slate-200">
                      <span className="font-black text-slate-400 uppercase tracking-widest">Dịch vụ (Tạm tính)</span>
                      <span className="font-black text-staff-600">{currency(totalComboPrice)}</span>
                    </div>
                    {selectedCombos.length > 0 && (
                      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                        {selectedCombos.map(c => (
                          <div key={c.comboId} className="flex justify-between items-center text-[10px]">
                            <span className="font-bold text-slate-600 truncate italic">{c.name} x{c.quantity}</span>
                            <span className="font-black text-slate-800">{currency(c.price * c.quantity)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-6 mt-6 border-t-2 border-slate-900 border-dashed space-y-6">
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 text-center">Tổng giá trị đơn hàng mới</p>
                      <div className="text-center">
                        <p className="text-5xl font-black text-staff-600 tracking-tighter">
                          {currency(newTicketPrice + totalComboPrice)}
                        </p>
                        <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest mt-2">( Bao gồm thuế & phí )</p>
                      </div>
                    </div>

                    {(newTicketPrice + totalComboPrice) !== booking.totalAmount && (
                      <div className={`p-4 rounded-2xl border-2 border-dashed shadow-sm animate-in zoom-in duration-300 ${
                        (newTicketPrice + totalComboPrice) > booking.totalAmount 
                          ? 'bg-rose-50 border-rose-200 text-rose-600' 
                          : 'bg-emerald-50 border-emerald-200 text-emerald-600'
                      }`}>
                         <p className="text-[9px] font-black uppercase tracking-widest mb-1 text-center">
                           {(newTicketPrice + totalComboPrice) > booking.totalAmount ? 'SỐ TIỀN CẦN THU THÊM' : 'SỐ TIỀN CẦN HOÀN TRẢ'}
                         </p>
                         <p className="text-2xl font-black text-center tracking-tighter">
                           {currency(Math.abs((newTicketPrice + totalComboPrice) - booking.totalAmount))}
                         </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-8 border-t border-slate-100 flex flex-col items-center">
                  <button
                    onClick={handleConfirmAdjustment}
                    disabled={updating}
                    className="w-fit px-12 bg-staff-600 hover:bg-staff-700 disabled:bg-slate-300 text-white py-4 rounded-2xl font-black text-lg shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-0.5 flex items-center justify-center gap-2 group uppercase tracking-tighter"
                  >
                    {updating ? (
                      <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <span>XÁC NHẬN & CẬP NHẬT</span>
                    )}
                  </button>
                <p className="text-center text-[10px] font-black text-slate-400 mt-4 mb-4 uppercase tracking-[0.2em]">Hành động này sẽ ghi nhận thanh toán tiền mặt nếu có chênh lệch</p>
              </div>
            </div>

            <div className="panel p-6 bg-amber-50 border-amber-100">
              <div className="relative z-10">
                 <p className="flex items-center gap-2 text-[10px] font-black text-amber-600 uppercase tracking-widest mb-3">
                    <span>⚠️</span> Lưu ý nghiệp vụ
                 </p>
                 <div className="space-y-4">
                    <p className="text-[10px] text-amber-700 leading-relaxed font-bold italic">
                      1. Thay đổi ghế có thể làm thay đổi giá trị đơn hàng nếu khác loại ghế (Normal/VIP/Couple).
                    </p>
                    <p className="text-[10px] text-amber-700 leading-relaxed font-bold italic">
                      2. Tổng giá trị mới = {currency(newTicketPrice + totalComboPrice)}. Nếu lớn hơn số tiền đã trả ({currency(booking.totalAmount)}), nhân viên cần thu thêm tiền mặt từ khách.
                    </p>
                    <p className="text-[10px] text-amber-700 leading-relaxed font-bold italic">
                      3. Vé đã soát hoặc phim đã chiếu không được phép điều chỉnh.
                    </p>
                 </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="py-32 text-center flex flex-col items-center justify-center space-y-6 panel !bg-slate-50/50 border-dashed border-4 border-slate-200">
           <div className="text-7xl animate-bounce duration-[3s]">🛍️</div>
           <div className="space-y-2">
              <p className="text-xl font-black text-slate-400 uppercase tracking-tighter italic">Sẵn sàng điều chỉnh</p>
              <p className="text-xs font-bold text-slate-300 uppercase tracking-widest">Nhập mã vé để bắt đầu kiểm tra và cập nhật dịch vụ/ghế ngồi</p>
           </div>
        </div>
      )}
    </div>
  );
}
