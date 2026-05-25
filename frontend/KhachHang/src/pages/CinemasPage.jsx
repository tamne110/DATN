import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { customerApi } from '../api/customerApi.js';
import { LoadingState } from '../components/shared/LoadingState.jsx';
import { EmptyState } from '../components/shared/EmptyState.jsx';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { PROVINCES } from '../utils/provinces.js';
import { resolveUrl } from '../utils/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Button } from '../components/shared/Button.jsx';

export function CinemasPage() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [selectedCity, setSelectedCity] = useState(currentUser?.hometown || 'ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showPicker, setShowPicker] = useState(false);

  const cinemaState = useAsyncData(
    () => customerApi.getCinemas(selectedCity === 'ALL' ? {} : { city: selectedCity }), 
    [selectedCity]
  );

  const cinemas = cinemaState.data || [];
  
  const filteredCinemas = cinemas.filter(cinema => 
    cinema.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    cinema.addressLine.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSelectCity = (city) => {
    setSelectedCity(city);
    setShowPicker(false);
  };

  return (
    <div className="space-y-12 pb-24">
      {/* Header Section with discovery feel */}
      <div className="relative pt-12 pb-6">
        <div className="max-w-4xl space-y-4">
          <div className="flex items-center gap-3 animate-in fade-in slide-in-from-left-4 duration-500">
             <span className="w-12 h-[2px] bg-flame-600 rounded-full"></span>
             <span className="text-[10px] font-black uppercase text-flame-600 tracking-[0.3em]">Hệ thống rạp toàn quốc</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-black text-ink tracking-tight uppercase italic leading-none animate-in fade-in slide-in-from-left-6 duration-700">
            Khám phá <br /> <span className="text-transparent bg-clip-text bg-gradient-to-r from-flame-600 to-orange-500">Thế giới điện ảnh</span>
          </h1>
          <p className="text-slate-500 text-lg font-medium max-w-2xl animate-in fade-in slide-in-from-left-8 duration-1000">
            Chào mừng bạn đến với hệ thống rạp Flame Cinema. Nơi hội tụ công nghệ âm thanh và hình ảnh đẳng cấp nhất.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-col md:flex-row items-center gap-6 mt-12 bg-white p-4 rounded-[32px] shadow-2xl shadow-slate-200/50 border border-slate-100 animate-in zoom-in-95 duration-700">
            {/* Search Input */}
            <div className="relative flex-1 w-full group">
                <input 
                    type="text" 
                    placeholder="Tìm tên rạp, địa chỉ, khu vực..." 
                    className="w-full h-14 pl-14 pr-6 bg-slate-50 border-none rounded-2xl text-ink font-bold placeholder:text-slate-400 focus:ring-4 focus:ring-flame-500/5 transition-all outline-none"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                />
                <svg className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-flame-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
            </div>

            <div className="h-8 w-[1px] bg-slate-100 hidden md:block"></div>

            {/* City Picker */}
            <div className="relative w-full md:w-auto">
                <button 
                    onClick={() => setShowPicker(!showPicker)}
                    className="w-full flex items-center justify-between gap-4 bg-slate-50 px-6 h-14 rounded-2xl hover:bg-slate-100 transition-colors group"
                >
                    <div className="flex items-center gap-3">
                        <svg className="w-5 h-5 text-flame-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path></svg>
                        <span className="font-black text-ink uppercase tracking-widest text-xs whitespace-nowrap">
                            {selectedCity === 'ALL' ? 'Tất cả thành phố' : selectedCity}
                        </span>
                    </div>
                    <svg className={`w-4 h-4 text-slate-400 transition-transform duration-300 ${showPicker ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7"></path></svg>
                </button>

                {showPicker && (
                    <div className="absolute top-full right-0 mt-4 w-[320px] md:w-[600px] max-h-[460px] bg-white border border-slate-100 shadow-2xl rounded-[32px] p-8 z-50 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-300">
                        <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Chọn tỉnh thành ({PROVINCES.length})</span>
                            <button 
                                onClick={() => handleSelectCity('ALL')}
                                className={`text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-xl transition-all ${selectedCity === 'ALL' ? 'bg-flame-600 text-white shadow-lg shadow-flame-200' : 'text-slate-500 hover:bg-slate-50 hover:text-ink'}`}
                            >
                                Tất cả
                            </button>
                        </div>
                        
                        <div className="overflow-y-auto pr-2 grid grid-cols-2 md:grid-cols-4 gap-3 custom-scrollbar max-h-[300px]">
                            {PROVINCES.map(province => (
                                <button
                                    key={province}
                                    onClick={() => handleSelectCity(province)}
                                    className={`text-left px-4 py-3 rounded-2xl text-xs font-black uppercase tracking-tight transition-all transition-duration-300 ${selectedCity === province ? 'bg-flame-100 text-flame-700 shadow-sm' : 'text-slate-600 hover:bg-slate-50 hover:text-flame-600 hover:-translate-y-1'}`}
                                >
                                    {province}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
      </div>

      {/* Results Grid */}
      <div className="space-y-8 animate-in fade-in duration-1000 delay-300">
          {cinemaState.loading ? (
             <div className="py-20 flex flex-col items-center gap-6">
                <LoadingState />
                <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.3em] animate-pulse">Đang định vị rạp gần bạn...</p>
             </div>
          ) : filteredCinemas.length > 0 ? (
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                {filteredCinemas.map((cinema, idx) => (
                    <div 
                        key={cinema.id} 
                        className="group bg-white rounded-[40px] shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 overflow-hidden cursor-pointer flex flex-col border border-slate-100 animate-in fade-in slide-in-from-bottom-8 duration-700"
                        style={{ animationDelay: `${idx * 100}ms` }}
                        onClick={() => navigate(`/cinemas/${cinema.id}`)}
                    >
                        {/* Cinema Image */}
                        <div className="h-64 bg-slate-100 relative overflow-hidden">
                            <img 
                                src={resolveUrl(cinema.imageUrl) || `https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=600&auto=format&fit=crop`} 
                                className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110" 
                                alt={cinema.name} 
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
                            
                            <div className="absolute top-4 left-4">
                                <span className="bg-white/10 backdrop-blur-md border border-white/20 text-white text-[10px] uppercase font-black px-4 py-2 rounded-xl tracking-widest shadow-lg shadow-black/20">{cinema.city}</span>
                            </div>

                            <div className="absolute bottom-6 left-6 right-6">
                                <h3 className="text-2xl font-black text-white uppercase tracking-tight line-clamp-1 italic">{cinema.name}</h3>
                                <p className="text-white/60 text-xs mt-1 font-medium tracking-tight flex items-center gap-2">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path></svg>
                                    {cinema.addressLine}
                                </p>
                            </div>
                        </div>

                        {/* Cinema Actions */}
                        <div className="p-6 flex items-center justify-between bg-white group-hover:bg-slate-50 transition-colors">
                            <div className="flex -space-x-2">
                                {[1,2,3].map(i => (
                                    <div key={i} className="w-8 h-8 rounded-full border-2 border-white bg-slate-200 overflow-hidden">
                                        <img src={`https://i.pravatar.cc/80?img=${i+20}`} alt="viewer" />
                                    </div>
                                ))}
                            </div>
                            
                            <button className="h-12 px-8 bg-ink text-white text-[10px] font-black uppercase tracking-widest rounded-2xl group-hover:bg-flame-600 transition-all shadow-xl shadow-slate-200 group-hover:shadow-flame-500/20 active:scale-95">
                                Đặt vé ngay
                            </button>
                        </div>
                    </div>
                ))}
            </div>
          ) : (
            <div className="bg-white py-32 rounded-[56px] shadow-sm border border-slate-100/50">
               <EmptyState 
                   title="Không tìm thấy dữ liệu rạp" 
                   description={selectedCity === 'ALL' ? "Hiện tại hệ thống Flame Cinema đang cập nhật thông tin." : `Flame Cinema hiện tại chưa có mặt tại ${selectedCity}. Hẹn gặp bạn sớm trong tương lai!`} 
               />
            </div>
          )}
      </div>

      {/* Call to Action Banner */}
      <div className="relative h-64 rounded-[48px] overflow-hidden group animate-in zoom-in-95 duration-1000 cursor-pointer">
         <img 
            src="https://images.unsplash.com/photo-1542204113-68f44d1ed36d?q=80&w=2070&auto=format&fit=crop" 
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-1000 opacity-20 bg-ink" 
            alt="PROMO" 
         />
         <div className="absolute inset-0 bg-gradient-to-r from-flame-600/80 to-transparent flex flex-col justify-center px-12 space-y-4">
            <span className="text-[10px] font-black text-white uppercase tracking-[0.4em]">Đặc quyền thành viên</span>
            <h2 className="text-3xl md:text-5xl font-black text-white uppercase italic leading-none max-w-xl tracking-tighter">
                ĐĂNG KÝ NGAY — <br />NHẬN ƯU ĐÃI LÊN ĐẾN 50%
            </h2>
            <div className="pt-2">
                <button className="bg-white text-ink px-10 py-4 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-slate-100 transition-all active:scale-95 shadow-2xl">Tham gia ngay</button>
            </div>
         </div>
      </div>
    </div>
  );
}
