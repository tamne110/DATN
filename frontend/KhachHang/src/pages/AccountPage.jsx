import { useState, useRef, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { customerApi, resolveApiUrl } from '../api/customerApi.js';
import { Card } from '../components/shared/Card.jsx';
import { Button } from '../components/shared/Button.jsx';
import { PROVINCES } from '../utils/provinces.js';

// Icon Con mắt (Hiển thị)
const EyeIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path><circle cx="12" cy="12" r="3"></circle></svg>
);

// Icon Con mắt (Ẩn)
const EyeOffIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"></path><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"></path><path d="M6.61 6.61A13.52 13.52 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"></path><line x1="2" y1="2" x2="22" y2="22"></line></svg>
);

export function AccountPage() {
  const navigate = useNavigate();
  const { currentUser, logout, myBookings, updateUser, isLoadingBookings, refreshBookings } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [subActiveTab, setSubActiveTab] = useState('current');
const [isEditing, setIsEditing] = useState(false);
  
  const { currentTickets, pastTickets } = useMemo(() => {
    const now = new Date();
    const current = [];
    const past = [];
    
    (myBookings || []).forEach(booking => {
      // Chỉ hiển thị các booking đã hoàn tất thanh toán hoặc đã bị hủy/hết hạn
      // Không hiển thị booking PENDING (đang đứng giữa luồng thanh toán MoMo)
      if (booking.status === 'PENDING') return;

      const isUsed = booking.tickets?.some(t => t.status === 'CHECKED_IN');
      const isCancelled = booking.status === 'CANCELLED';
      const isExpired = new Date(booking.schedule?.startAt) < now;

      if (isCancelled || isUsed || isExpired) {
        past.push(booking);
      } else {
        current.push(booking);
      }
    });

    return { currentTickets: current, pastTickets: past };
  }, [myBookings]);
  const [is2FA, setIs2FA] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);
  
  // States cho ẩn hiện mật khẩu
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  
  const [profileData, setProfileData] = useState({
    fullName: currentUser?.fullName || '',
    email: currentUser?.email || '',
    phoneNumber: currentUser?.phoneNumber || '',
    hometown: currentUser?.hometown || 'Hà Nội',
  });

  if (!currentUser) {
    return (
      <div className="flex flex-col items-center justify-center py-20 animate-in fade-in duration-700">
        <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center text-slate-300 mb-6">
          <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 00-2 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
        </div>
        <h2 className="text-2xl font-bold text-ink mb-2">Yêu cầu đăng nhập</h2>
        <p className="text-slate-500 mb-8">Vui lòng đăng nhập để xem thông tin tài khoản của bạn.</p>
        <Button onClick={() => navigate('/')}>Quay lại trang chủ</Button>
      </div>
    );
  }

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getAvatarUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('http')) return url;
    if (url.startsWith('/') ) return resolveApiUrl(url);
    return resolveApiUrl(`/api/public/storage/${encodeURIComponent(url)}`);
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('Kích thước ảnh tối đa là 5MB');
      return;
    }

    try {
      setIsUploading(true);
      const formData = new FormData();
      formData.append('avatar', file);

      const updatedUser = await customerApi.uploadAvatar(formData);
      updateUser(updatedUser);
      alert('Cập nhật ảnh đại diện thành công!');
    } catch (err) {
      console.error(err);
      alert(err.message || 'Lỗi khi tải ảnh lên');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSaveProfile = async () => {
    try {
      const updatedUser = await customerApi.updateProfile(profileData);
      updateUser(updatedUser);
      alert('Cập nhật thông tin thành công!');
    } catch (err) {
      console.error(err);
      alert(err.message || 'Lỗi khi cập nhật thông tin');
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
      {/* Profile Hero Section */}
      <div className="relative rounded-[40px] overflow-hidden bg-white border border-slate-200/60 shadow-2xl shadow-slate-200/50">
        <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-r from-flame-500 via-flame-600 to-rose-600"></div>
        
        <div className="relative pt-20 pb-10 px-10 flex flex-col md:flex-row items-center md:items-end gap-8">
          <div className="relative -mt-24 md:mt-0">
            <div className="h-40 w-40 rounded-[40px] bg-white p-2 shadow-2xl shadow-slate-200 overflow-hidden">
              {currentUser.avatarUrl ? (
                <img src={getAvatarUrl(currentUser.avatarUrl)} className="w-full h-full object-cover rounded-[34px]" alt={currentUser.fullName} />
              ) : (
                <div className="w-full h-full bg-slate-50 rounded-[34px] flex items-center justify-center text-slate-300">
                  <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>
                </div>
              )}
              {isUploading && (
                <div className="absolute inset-0 bg-white/60 flex items-center justify-center rounded-[40px]">
                  <div className="w-8 h-8 border-4 border-flame-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
              )}
            </div>
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*" 
              onChange={handleAvatarChange}
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="absolute bottom-2 right-2 h-11 w-11 bg-flame-600 rounded-2xl shadow-lg shadow-flame-100 flex items-center justify-center text-white hover:scale-110 active:scale-95 transition-all border-4 border-white cursor-pointer z-10"
              disabled={isUploading}
            >
               <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
            </button>
          </div>

          <div className="flex-1 text-center md:text-left pb-2">
            <h1 className="text-4xl font-black text-ink tracking-tighter uppercase leading-none">{currentUser.fullName}</h1>
            <div className="mt-3 flex flex-wrap items-center justify-center md:justify-start gap-3">
              <p className="text-slate-500 font-semibold">{currentUser.email || currentUser.phoneNumber || 'Tài khoản hệ thống'}</p>
              <span className="w-1.5 h-1.5 rounded-full bg-slate-300 hidden md:block"></span>
              <span className="bg-flame-50 text-flame-700 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest border border-flame-100/50 shadow-sm">Thành viên bạc</span>
            </div>
          </div>

          <div className="pb-2">
            <button 
                onClick={handleLogout}
                className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-rose-50 text-rose-600 font-black text-xs uppercase tracking-widest hover:bg-rose-100 transition-all active:scale-95 border border-rose-100"
            >
              <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
              Đăng Xuất
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-8 items-start">
        {/* Sidebar Nav */}
        <aside className="space-y-2">
          {[
            { id: 'profile', label: 'Hồ sơ cá nhân', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' },
            { id: 'tickets', label: 'Vé đã đặt', icon: 'M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z' },
            { id: 'security', label: 'Bảo mật', icon: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-7.618 3.040 12.02 12.02 0 00-1.131 4.757c0 1.173.169 2.307.485 3.387A12.035 12.035 0 0012 20.914a12.035 12.035 0 008.264-6.786c.316-1.08.485-2.214.485-3.387a12.02 12.02 0 00-1.131-4.757z' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-6 py-4 rounded-3xl font-bold transition-all ${activeTab === tab.id ? 'bg-flame-600 text-white shadow-xl shadow-flame-100' : 'text-slate-500 hover:bg-slate-50'}`}
            >
              <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={tab.icon}></path></svg>
              {tab.label}
            </button>
          ))}
        </aside>

        {/* Main Content Area */}
        <main className="space-y-6">
          {activeTab === 'profile' && (
            <div className="grid gap-6">
              <div className="grid md:grid-cols-3 gap-6">
                 <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col items-center group hover:border-flame-200 transition-all">
                    <span className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">Tổng chi tiêu</span>
                    <span className="text-2xl font-black text-ink group-hover:scale-110 transition-transform">2.450.000đ</span>
                 </div>
                 <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col items-center group hover:border-flame-200 transition-all">
                    <span className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">Vé đã mua</span>
                    <span className="text-2xl font-black text-ink group-hover:scale-110 transition-transform">{myBookings?.length || 0}</span>
                 </div>
                 <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col items-center group hover:border-flame-200 transition-all">
                    <span className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">Điểm Flame</span>
                    <span className="text-2xl font-black text-flame-600 group-hover:scale-110 transition-transform">850 P</span>
                 </div>
              </div>

              <Card title="Chỉnh sửa thông tin" className="border-none shadow-sm">
                <div className="grid md:grid-cols-2 gap-6 mt-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Họ và tên</label>
                    <input 
                      className="field h-14 bg-slate-50 border-none rounded-2xl font-bold focus:bg-white focus:ring-2 focus:ring-flame-100" 
                      value={profileData.fullName}
                      onChange={e => setProfileData({...profileData, fullName: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Địa chỉ Email</label>
                    <input 
                      disabled
                      className="field h-14 bg-slate-50 border-none rounded-2xl font-bold opacity-60 cursor-not-allowed" 
                      value={profileData.email}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Quê quán / Tỉnh thành</label>
                    <select 
                      className="field h-14 bg-slate-50 border-none rounded-2xl font-bold focus:bg-white focus:ring-2 focus:ring-flame-100 outline-none appearance-none cursor-pointer" 
                      value={profileData.hometown}
                      onChange={e => setProfileData({...profileData, hometown: e.target.value})}
                    >
                      {PROVINCES.map(p => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2 text-slate-400">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Số điện thoại</label>
                    <input 
                      className="field h-14 bg-slate-50 border-none rounded-2xl font-bold focus:bg-white focus:ring-2 focus:ring-flame-100 text-ink" 
                      value={profileData.phoneNumber}
                      onChange={e => setProfileData({...profileData, phoneNumber: e.target.value})}
                    />
                  </div>
                  <div className="md:col-span-2 flex items-end">
                    <Button 
                      className="w-full h-14 rounded-2xl shadow-lg shadow-flame-100 animate-in fade-in duration-500"
                      onClick={handleSaveProfile}
                    >
                      Lưu thay đổi hồ sơ
                    </Button>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
               <div className="grid lg:grid-cols-2 gap-8 items-start">
                  {/* Cột 1: Đổi mật khẩu */}
                  <div className="bg-white rounded-[32px] p-8 border border-slate-100 shadow-sm space-y-8">
                    <div className="flex items-center gap-4">
                       <div className="h-12 w-12 rounded-2xl bg-flame-50 flex items-center justify-center text-flame-600">
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"></path></svg>
                       </div>
                       <div>
                          <h2 className="text-xl font-black text-ink uppercase tracking-tight">Đổi mật khẩu</h2>
                          <p className="text-xs text-slate-400 font-medium tracking-wide">Cập nhật mật khẩu để bảo vệ tài khoản.</p>
                       </div>
                    </div>

                    <div className="space-y-6">
                       <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Mật khẩu hiện tại</label>
                          <div className="relative">
                            <input 
                              type={showCurrent ? "text" : "password"} 
                              placeholder="••••••••" 
                              className="field bg-slate-50 border-none h-14 rounded-2xl focus:bg-white focus:ring-2 focus:ring-flame-100 font-bold pr-12" 
                            />
                            <button 
                              type="button"
                              onClick={() => setShowCurrent(!showCurrent)}
                              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-flame-600 transition-colors"
                            >
                              {showCurrent ? <EyeOffIcon /> : <EyeIcon />}
                            </button>
                          </div>
                       </div>
                       <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Mật khẩu mới</label>
                          <div className="relative">
                            <input 
                              type={showNew ? "text" : "password"} 
                              placeholder="••••••••" 
                              className="field bg-slate-50 border-none h-14 rounded-2xl focus:bg-white focus:ring-2 focus:ring-flame-100 font-bold pr-12" 
                            />
                            <button 
                              type="button"
                              onClick={() => setShowNew(!showNew)}
                              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-flame-600 transition-colors"
                            >
                              {showNew ? <EyeOffIcon /> : <EyeIcon />}
                            </button>
                          </div>
                       </div>
                       <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Xác nhận mật khẩu mới</label>
                          <div className="relative">
                            <input 
                              type={showConfirm ? "text" : "password"} 
                              placeholder="••••••••" 
                              className="field bg-slate-50 border-none h-14 rounded-2xl focus:bg-white focus:ring-2 focus:ring-flame-100 font-bold pr-12" 
                            />
                            <button 
                              type="button"
                              onClick={() => setShowConfirm(!showConfirm)}
                              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-flame-600 transition-colors"
                            >
                              {showConfirm ? <EyeOffIcon /> : <EyeIcon />}
                            </button>
                          </div>
                       </div>
                       <Button className="w-full h-14 rounded-2xl shadow-lg shadow-flame-100 uppercase tracking-widest font-black text-xs pt-1">Cập nhật mật khẩu</Button>
                    </div>
                  </div>

                  {/* Cột 2: Cài đặt nâng cao */}
                  <div className="space-y-6">
                    <div className="bg-white rounded-[32px] p-8 border border-slate-100 shadow-sm space-y-8">
                       <div className="flex items-center gap-4">
                          <div className="h-12 w-12 rounded-2xl bg-ocean-50 flex items-center justify-center text-ocean-600">
                             <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-7.618 3.040 12.02 12.02 0 00-1.131 4.757c0 1.173.169 2.307.485 3.387A12.035 12.035 0 0012 20.914a12.035 12.035 0 008.264-6.786c.316-1.08.485-2.214.485-3.387a12.02 12.02 0 00-1.131-4.757z"></path></svg>
                          </div>
                          <div>
                             <h2 className="text-xl font-black text-ink uppercase tracking-tight">Cài đặt bảo mật</h2>
                             <p className="text-xs text-slate-400 font-medium tracking-wide">Quản lý các lớp bảo vệ phụ trợ.</p>
                          </div>
                       </div>

                       <div className="space-y-4">
                          <div 
                            onClick={() => setIs2FA(!is2FA)}
                            className={`flex items-center justify-between p-4 rounded-2xl border transition-all cursor-pointer group ${is2FA ? 'bg-ocean-50 border-ocean-100' : 'bg-slate-50 border-transparent hover:border-ocean-100'}`}
                          >
                             <div className="flex items-center gap-4">
                                <div className={`h-10 w-10 rounded-xl flex items-center justify-center shadow-sm transition-colors ${is2FA ? 'bg-white text-ocean-600' : 'bg-white text-slate-400'}`}>
                                   <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 00-2 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
                                </div>
                                <div>
                                   <p className={`text-sm font-bold transition-colors ${is2FA ? 'text-ocean-700' : 'text-ink'}`}>Xác thực 2 yếu tố (2FA)</p>
                                   <p className={`text-[10px] font-bold uppercase tracking-wider ${is2FA ? 'text-ocean-400' : 'text-slate-400'}`}>
                                      {is2FA ? 'Đã kích hoạt' : 'Chưa kích hoạt'}
                                   </p>
                                </div>
                             </div>
                             <div className={`w-12 h-6 rounded-full relative p-1 transition-all duration-300 ${is2FA ? 'bg-ocean-500' : 'bg-slate-200'}`}>
                                <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-all duration-500 transform ${is2FA ? 'translate-x-6' : 'translate-x-0'}`}></div>
                             </div>
                          </div>

                          <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 flex flex-col items-center text-center">
                             <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center text-slate-300 shadow-sm mb-4">
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"></path></svg>
                             </div>
                             <p className="text-sm font-bold text-ink uppercase tracking-tight">Windows 11 • Hà Nội, VN</p>
                             <p className="text-[11px] text-slate-400 font-medium mb-4">Thiết bị hiện tại của bạn</p>
                             <button className="text-[10px] font-black text-flame-600 uppercase tracking-widest bg-white px-4 py-2 rounded-xl shadow-sm hover:bg-flame-50 transition-all">Đăng xuất mọi thiết bị</button>
                          </div>
                       </div>
                    </div>

                    <div className="bg-rose-50/50 rounded-[32px] p-6 border border-rose-100 flex items-center justify-between gap-4">
                       <div className="flex-1">
                          <p className="text-sm font-bold text-rose-600 mb-0.5">Xóa tài khoản</p>
                          <p className="text-[11px] text-rose-400 font-medium">Hành động này không thể hoàn tác.</p>
                       </div>
                       <Button variant="secondary" className="px-5 py-2.5 rounded-xl text-xs font-bold bg-white text-rose-500 border-rose-200 hover:bg-rose-50">Yêu cầu xóa</Button>
                    </div>
                  </div>
               </div>
            </div>
          )}

          {activeTab === 'tickets' && (
            <div className="space-y-6">
               <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                 <h2 className="text-2xl font-black text-ink uppercase tracking-tighter">Đơn hàng của tôi</h2>
                 <div className="flex bg-slate-100 p-1 rounded-2xl">
                    <button 
                      onClick={() => setSubActiveTab('current')} 
                      className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${subActiveTab === 'current' ? 'bg-white text-flame-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                    >
                      Vé hiện hành {currentTickets.length > 0 && `(${currentTickets.length})`}
                    </button>
                    <button 
                      onClick={() => setSubActiveTab('history')} 
                      className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${subActiveTab === 'history' ? 'bg-white text-flame-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                    >
                      Lịch sử vé
                    </button>
                 </div>
               </div>

               {isLoadingBookings ? (
                 <div className="py-20 flex justify-center">
                    <div className="w-8 h-8 border-4 border-flame-600 border-t-transparent rounded-full animate-spin"></div>
                 </div>
               ) : (subActiveTab === 'current' ? currentTickets : pastTickets).length > 0 ? (
                 <div className="grid gap-6">
                    {(subActiveTab === 'current' ? currentTickets : pastTickets).map((booking) => {
                      const isUsed = booking.tickets?.some(t => t.status === 'CHECKED_IN');
                      const isCancelled = booking.status === 'CANCELLED';
                      const isExpired = new Date(booking.schedule?.startAt) < new Date();
                      
                      return (
                        <div key={booking.id} className={`bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm hover:shadow-xl hover:shadow-slate-200/40 transition-all group ${ (isCancelled || isUsed || isExpired) && subActiveTab === 'history' ? 'opacity-70 grayscale-[0.3]' : ''}`}>
                           <div className="flex flex-col md:flex-row gap-6">
                              <div className="h-24 w-20 rounded-2xl overflow-hidden bg-slate-100 flex-shrink-0 shadow-md">
                                 <img src={resolveApiUrl(booking.schedule?.movie?.posterUrl)} className="w-full h-full object-cover" alt="" />
                              </div>
                              <div className="flex-1 space-y-2">
                                 <div className="flex items-start justify-between gap-4">
                                    <div>
                                       <h3 className="text-lg font-black text-ink uppercase leading-tight group-hover:text-flame-600 transition-colors">{booking.schedule?.movie?.title}</h3>
                                       <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mt-1">
                                          {booking.schedule?.room?.cinema?.name} • {booking.schedule?.room?.name}
                                       </p>
                                    </div>
                                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                                       isCancelled ? 'bg-rose-50 text-rose-600 border-rose-100' :
                                       isUsed ? 'bg-blue-50 text-blue-600 border-blue-100' : 
                                       isExpired ? 'bg-slate-50 text-slate-400 border-slate-100' :
                                       'bg-emerald-50 text-emerald-600 border-emerald-100'
                                    }`}>
                                       {isCancelled ? 'Đã hủy' : isUsed ? 'Đã soát vé' : isExpired ? 'Hết hạn' : 'Sẵn sàng'}
                                    </span>
                                 </div>

                                 <div className="flex flex-wrap gap-y-2 gap-x-6 pt-2">
                                    <div className="flex items-center gap-2">
                                       <span className="text-slate-300">📅</span>
                                       <span className="text-xs font-black text-slate-600">{new Date(booking.schedule?.startAt).toLocaleDateString('vi-VN')}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                       <span className="text-slate-300">⏰</span>
                                       <span className="text-xs font-black text-slate-600">{new Date(booking.schedule?.startAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                       <span className="text-slate-300">💺</span>
                                       <span className="text-xs font-black text-slate-600">
                                          Ghế: {booking.tickets?.map(t => `${t.seat?.rowLabel}${t.seat?.columnNumber}`).join(', ')}
                                       </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                       <span className="text-slate-300">💰</span>
                                       <span className="text-xs font-black text-flame-600">{booking.totalAmount?.toLocaleString('vi-VN')}đ</span>
                                    </div>
                                 </div>
                              </div>
                              <div className="flex md:flex-col items-center justify-center gap-2 border-t md:border-t-0 md:border-l border-slate-50 pt-4 md:pt-0 md:pl-6 min-w-[120px]">
                                 <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Mã vé</p>
                                 <p className="text-sm font-black text-ink font-mono">{booking.code}</p>
                              </div>
                           </div>
                        </div>
                      );
                    })}
                 </div>
               ) : (
                 <div className="bg-slate-50/50 rounded-[40px] border border-dashed border-slate-200 py-20 flex flex-col items-center">
                    <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-slate-300 shadow-sm mb-4">
                       <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"></path></svg>
                    </div>
                    <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">
                       {subActiveTab === 'current' ? 'Bạn không có vé nào sắp chiếu' : 'Lịch sử giao dịch trống'}
                    </p>
                    <Button variant="secondary" className="mt-6 rounded-xl border-slate-200" onClick={() => navigate('/movies')}>Đặt vé ngay</Button>
                 </div>
               )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

