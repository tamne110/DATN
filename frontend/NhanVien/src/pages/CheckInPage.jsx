import { useState, useEffect } from 'react';
import { staffApi } from '../api/staffApi.js';
import { Card } from '../components/shared/Card.jsx';
import { Button } from '../components/shared/Button.jsx';
import { SectionTitle } from '../components/shared/SectionTitle.jsx';
import { StatusPill } from '../components/shared/StatusPill.jsx';
import { currency, dateTime } from '../utils/format.js';
import { toast } from 'react-hot-toast';
import { Html5QrcodeScanner } from 'html5-qrcode';

export function CheckInPage() {
  const [qrCode, setQrCode] = useState(''); //mã vé nhập tay hoặc từ QR
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [isScanning, setIsScanning] = useState(false);

  useEffect(() => {
    let scanner = null;
    if (isScanning) {
      scanner = new Html5QrcodeScanner('reader', { 
        fps: 10, 
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1.0
      }, false);

      scanner.render((decodedText) => {
        setQrCode(decodedText);
        handleCheckIn(decodedText);
        setIsScanning(false);
        scanner.clear();
      }, (error) => {
        // Silent error for scanning
      });
    }

    return () => {
      if (scanner) {
        scanner.clear().catch(err => console.error("Failed to clear scanner", err));
      }
    };
  }, [isScanning]);

  const handleCheckIn = async (code = qrCode) => {
    if (!code) {
      toast.error('Vui lòng nhập mã vé hoặc quét QR!');
      return;
    }

    setLoading(true);
    setResult(null);
    try {
      const data = await staffApi.checkIn(code);
      setResult(data);
      toast.success('Soát vé thành công!');
      setQrCode('');
    } catch (error) {
      toast.error(error.message || 'Mã vé không hợp lệ hoặc đã sử dụng');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in slide-in-from-bottom-4 duration-500">
      <SectionTitle 
        title="Soát Vé & Check-in" 
        description="Nhập mã đặt vé hoặc sử dụng máy quét QR để xác nhận vé vào cổng cho khách hàng." 
      />

      <div className="grid gap-8 md:grid-cols-[1fr_1.5fr]">
        <div className="space-y-6">
          <Card title="Quét / Nhập Mã">
            <div className="space-y-4">
              <div className="relative group">
                <div className="absolute inset-y-0 left-4 flex items-center text-slate-400 group-focus-within:text-staff-500 transition-colors">
                  🔍
                </div>
                <input 
                  className="field !pl-12 !py-4 text-lg font-mono tracking-widest placeholder:tracking-normal placeholder:font-sans" 
                  placeholder="Nhập mã vé (VD: BK12345)" 
                  value={qrCode}
                  onChange={(e) => setQrCode(e.target.value.toUpperCase())}
                  onKeyDown={(e) => e.key === 'Enter' && handleCheckIn()}
                />
              </div>
              <Button 
                className="w-full !rounded-2xl !py-4 text-base font-bold shadow-lg shadow-staff-600/20"
                onClick={() => handleCheckIn()}
                disabled={loading}
              >
                {loading ? 'Đang kiểm tra...' : 'Xác Nhận Soát Vé'}
              </Button>
            </div>
          </Card>

          <div className={`rounded-3xl p-6 transition-all duration-300 ${isScanning ? 'bg-white border-2 border-staff-500 shadow-2xl' : 'bg-slate-100 border-2 border-dashed border-slate-200'}`}>
            {isScanning ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-slate-700">Đang Quét QR...</p>
                  <button 
                    onClick={() => setIsScanning(false)}
                    className="text-xs font-bold text-red-500 hover:text-red-700 underline"
                  >
                    Hủy Bỏ
                  </button>
                </div>
                <div id="reader" className="overflow-hidden rounded-2xl border border-slate-200 bg-black aspect-square"></div>
                <p className="text-[10px] text-slate-400 text-center italic">Đưa mã QR vào khung hình để tự động nhận diện</p>
              </div>
            ) : (
              <button 
                onClick={() => setIsScanning(true)}
                className="w-full flex flex-col items-center justify-center space-y-4 group"
              >
                <div className="text-4xl group-hover:scale-110 transition-transform duration-300">📸</div>
                <div>
                  <p className="text-sm font-bold text-staff-600 group-hover:text-staff-700">Kích Hoạt Camera Quét QR</p>
                  <p className="text-[10px] text-slate-500 px-4 mt-1">
                    Nhấn để bật camera và quét mã vé trực tiếp thay vì nhập tay
                  </p>
                </div>
              </button>
            )}
          </div>
        </div>

        <div className="space-y-6">
          {result ? (
            <Card title="Kết Quả Soát Vé" subtitle="Thông tin vé hợp lệ" className="border-2 border-green-500 bg-green-50/10">
              <div className="space-y-6 pt-2">
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 rounded-full bg-emerald-100 flex items-center justify-center text-3xl">🎉</div>
                  <div>
                    <h4 className="text-xl font-black text-slate-900 tracking-tight">Soát Vé Thành Công</h4>
                    <p className="text-sm font-bold text-emerald-600 uppercase tracking-widest mt-0.5">Mời khách vào rạp</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 rounded-3xl bg-white p-6 border-2 border-slate-100 shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 right-0 h-1 bg-emerald-500 w-full" />
                  <div className="col-span-2 pb-2 border-b border-slate-50 mb-1">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest leading-none mb-1.5">Phim</p>
                    <p className="font-black text-slate-900 text-lg uppercase leading-tight line-clamp-2">{result.movieTitle || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1">Suất Chiếu</p>
                    <p className="font-bold text-slate-700 text-sm">{dateTime(result.startTime)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1">Phòng</p>
                    <p className="font-bold text-slate-700 text-sm uppercase">{result.roomName}</p>
                  </div>
                  <div className="col-span-2 pt-2 border-t border-slate-50 mt-1">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1">
                      {result.isMultiple ? `Danh sách ghế (${result.count} vé)` : 'Số ghế'}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {result.seats?.map((s, idx) => (
                        <span key={idx} className="px-2.5 py-1 bg-slate-900 text-white text-xs font-black rounded-lg">{s}</span>
                      ))}
                    </div>
                  </div>
                </div>

                {!!result.combos?.length && (
                  <div className="rounded-2xl border-2 border-amber-100 bg-amber-50/50 p-5 relative overflow-hidden group">
                    <div className="absolute top-0 left-0 h-full w-1.5 bg-amber-400" />
                    <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest mb-3 flex items-center gap-2">
                       <span className="text-base">🎁</span> Thực phẩm đi kèm
                    </p>
                    <div className="space-y-2">
                      {result.combos.map((c, i) => (
                        <div key={i} className="flex justify-between items-center bg-white/60 p-2 rounded-xl border border-amber-100 shadow-sm">
                          <span className="text-xs font-black text-slate-700">{c.name}</span>
                          <span className="px-2 py-0.5 bg-amber-500 text-white text-[10px] font-black rounded-full">x{c.quantity}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <Button variant="ghost" className="w-full !rounded-xl !py-3" onClick={() => setResult(null)}>
                  Tiếp Tục Soát Vé Mới
                </Button>
              </div>
            </Card>
          ) : (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-[40px] text-slate-400 space-y-4">
               <div className="text-6xl grayscale opacity-20">🎫</div>
               <p className="text-sm">Chưa có thông tin soát vé. Vui lòng nhập mã.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
