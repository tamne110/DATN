import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { adminApi } from '../api/adminApi.js';
import { Button } from '../components/shared/Button.jsx';
import { resolveUrl } from '../utils/format.js';

export function ProfilePage() {
  const { currentUser, refreshUser } = useAuth();
  const [provinces, setProvinces] = useState([]);
  const [form, setForm] = useState({
    fullName: '',
    phoneNumber: '',
    hometown: '',
    avatarUrl: '',
  });
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch('https://provinces.open-api.vn/api/?depth=1')
      .then(res => res.json())
      .then(data => setProvinces(data))
      .catch(err => console.error('Lỗi lấy tỉnh thành:', err));

    if (currentUser) {
      setForm({
        fullName: currentUser.fullName || '',
        phoneNumber: currentUser.phoneNumber || '',
        hometown: currentUser.hometown || '',
        avatarUrl: currentUser.avatarUrl || '',
      });
    }
  }, [currentUser]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const data = await adminApi.uploadMovieFile(file);
      setForm(prev => ({ ...prev, avatarUrl: data.url }));
    } catch (err) {
      alert('Tải ảnh thất bại: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      await adminApi.updateProfile(form);
      await refreshUser();
      setMessage('Cập nhật hồ sơ thành công!');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      alert('Mật khẩu mới không khớp nhau!');
      return;
    }
    setChangingPassword(true);
    try {
      await adminApi.changePassword({
        oldPassword: passwordForm.oldPassword,
        newPassword: passwordForm.newPassword,
      });
      alert('Đổi mật khẩu thành công!');
      setIsPasswordModalOpen(false);
      setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      alert(err.message);
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="space-y-1">
        <h2 className="text-3xl font-black text-ink uppercase tracking-tight">Hồ sơ cá nhân</h2>
        <p className="text-sm font-medium text-slate-500 italic">Quản lý thông tin định danh và bảo mật tài khoản của bạn trên hệ thống điều hành.</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-6">
          <div className="panel p-8 rounded-[48px] text-center space-y-6 border-none shadow-2xl bg-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-flame-500/5 blur-3xl rounded-full"></div>
            
            <div className="relative inline-block group">
              <div className="w-32 h-32 rounded-[40px] overflow-hidden bg-slate-100 border-4 border-white shadow-xl mx-auto">
                {form.avatarUrl ? (
                  <img src={resolveUrl(form.avatarUrl)} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-4xl font-black text-slate-300">
                    {form.fullName.charAt(0) || 'A'}
                  </div>
                )}
              </div>
              <label className="absolute -bottom-2 -right-2 w-10 h-10 bg-flame-600 text-white rounded-2xl flex items-center justify-center shadow-lg cursor-pointer hover:bg-flame-700 transition-transform hover:scale-110 active:scale-95">
                <input type="file" className="hidden" accept="image/*" onChange={handleAvatarUpload} disabled={uploading} />
                {uploading ? (
                  <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                )}
              </label>
            </div>

            <div className="space-y-1">
              <h3 className="text-xl font-black text-ink tracking-tight uppercase">{form.fullName || 'Chưa đặt tên'}</h3>
              <p className="text-xs font-bold text-flame-600 uppercase tracking-widest">{currentUser?.role || 'Admin'}</p>
            </div>

            <div className="pt-4 border-t border-slate-50 space-y-3">
               <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-medium italic">Ngày gia nhập:</span>
                  <span className="text-ink font-bold">{new Date(currentUser?.createdAt).toLocaleDateString('vi-VN')}</span>
               </div>
               <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-medium italic">Trạng thái:</span>
                  <span className="text-emerald-600 font-bold uppercase tracking-wider">Hoạt động</span>
               </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleSubmit} className="panel p-10 rounded-[48px] border-none shadow-2xl bg-white/80 backdrop-blur-md space-y-8">
            <div className="grid md:grid-cols-2 gap-6">
               <div className="space-y-2">
                  <label className="label">Họ và tên</label>
                  <input className="field !bg-slate-50 font-bold" name="fullName" value={form.fullName} onChange={handleChange} required />
               </div>
               <div className="space-y-2">
                  <label className="label">Số điện thoại</label>
                  <input className="field" name="phoneNumber" value={form.phoneNumber} onChange={handleChange} />
               </div>
               <div className="space-y-2">
                  <label className="label">Email hệ thống</label>
                  <input className="field bg-slate-100 text-slate-500 cursor-not-allowed italic" value={currentUser?.email || ''} readOnly />
                  <p className="text-[10px] text-slate-400">Email hệ thống không thể tự thay đổi.</p>
               </div>
               <div className="space-y-2">
                  <label className="label">Quê quán</label>
                  <div className="relative">
                    <select 
                      className="field appearance-none cursor-pointer font-medium pr-10" 
                      name="hometown" 
                      value={form.hometown} 
                      onChange={handleChange}
                    >
                      <option value="">-- Chọn tỉnh thành --</option>
                      {provinces.map(p => (
                        <option key={p.code} value={p.name}>{p.name}</option>
                      ))}
                    </select>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" /></svg>
                    </div>
                  </div>
               </div>
            </div>

            {message && (
              <div className="p-4 rounded-2xl bg-emerald-50 text-emerald-700 text-sm font-bold border border-emerald-100 animate-in zoom-in-95">
                {message}
              </div>
            )}

            <div className="pt-4 flex justify-end gap-4">
              <Button type="submit" disabled={saving || uploading} className="px-10 !rounded-2xl font-black uppercase tracking-widest shadow-xl">
                {saving ? 'Đang lưu...' : 'Lưu cập nhật'}
              </Button>
            </div>
          </form>

          <div className="panel p-8 rounded-[40px] border-none shadow-xl bg-ink text-white relative overflow-hidden">
             <div className="absolute top-0 right-0 w-48 h-48 bg-flame-500/10 blur-[80px] rounded-full"></div>
             <h4 className="text-xs font-black uppercase tracking-[0.2em] text-flame-400 mb-4">An toàn & Bảo mật</h4>
             <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-3xl bg-white/5 border border-white/10">
                   <div>
                      <p className="text-sm font-bold">Mật khẩu</p>
                      <p className="text-xs text-white/50 italic mt-1">Thay đổi mật khẩu đăng nhập định kỳ để bảo vệ tài khoản.</p>
                   </div>
                   <button 
                     type="button"
                     onClick={() => {

                       setIsPasswordModalOpen(true);
                     }} 
                     className="bg-white text-ink border-2 border-ink/10 hover:bg-slate-50 !py-2 !px-4 rounded-2xl text-xs font-bold uppercase tracking-widest shadow-sm active:scale-95 transition-all relative z-10"
                   >
                     Đổi mật khẩu
                   </button>
                </div>
                <div className="flex items-center justify-between p-4 rounded-3xl bg-white/5 border border-white/10">
                   <div>
                      <p className="text-sm font-bold">Phiên đăng nhập</p>
                      <p className="text-xs text-white/50 italic mt-1">Bạn đang đăng nhập trên trình duyệt {navigator.userAgent.includes('Mobile') ? 'Mobile' : 'Desktop'}.</p>
                   </div>
                </div>
             </div>
          </div>
        </div>
      </div>

      {/* Password Modal */}
      {isPasswordModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink/60 backdrop-blur-sm" onClick={() => setIsPasswordModalOpen(false)}></div>
          <div className="panel w-full max-w-md p-10 rounded-[48px] relative z-20 border-none shadow-[0_40px_100px_rgba(0,0,0,0.4)] animate-in zoom-in-95 duration-300">
             <div className="flex items-center justify-between mb-8">
                <h3 className="text-2xl font-black text-ink uppercase tracking-tight">Đổi mật khẩu</h3>
                <button onClick={() => setIsPasswordModalOpen(false)} className="w-10 h-10 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center hover:bg-rose-50 hover:text-rose-600 transition">
                   <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
             </div>
             <form onSubmit={handlePasswordSubmit} className="space-y-6">
                <div className="space-y-2">
                   <label className="label">Mật khẩu hiện tại</label>
                   <div className="relative group">
                     <input 
                       type={showOld ? 'text' : 'password'} 
                       className="field pr-12" 
                       value={passwordForm.oldPassword} 
                       onChange={(e) => setPasswordForm(p => ({ ...p, oldPassword: e.target.value }))}
                       required 
                     />
                     <button 
                        type="button" 
                        onClick={() => setShowOld(!showOld)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-flame-600 transition outline-none"
                     >
                        {showOld ? (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" /></svg>
                        ) : (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                        )}
                     </button>
                   </div>
                </div>
                <div className="space-y-2">
                   <label className="label">Mật khẩu mới</label>
                   <div className="relative group">
                     <input 
                       type={showNew ? 'text' : 'password'} 
                       className="field pr-12" 
                       value={passwordForm.newPassword} 
                       onChange={(e) => setPasswordForm(p => ({ ...p, newPassword: e.target.value }))}
                       required 
                     />
                     <button 
                        type="button" 
                        onClick={() => setShowNew(!showNew)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-flame-600 transition outline-none"
                     >
                        {showNew ? (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" /></svg>
                        ) : (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                        )}
                     </button>
                   </div>
                </div>
                <div className="space-y-2">
                   <label className="label">Xác nhận mật khẩu mới</label>
                   <div className="relative group">
                     <input 
                       type={showConfirm ? 'text' : 'password'} 
                       className="field pr-12" 
                       value={passwordForm.confirmPassword} 
                       onChange={(e) => setPasswordForm(p => ({ ...p, confirmPassword: e.target.value }))}
                       required 
                     />
                     <button 
                        type="button" 
                        onClick={() => setShowConfirm(!showConfirm)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-flame-600 transition outline-none"
                     >
                        {showConfirm ? (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" /></svg>
                        ) : (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                        )}
                     </button>
                   </div>
                </div>
                <div className="pt-4">
                   <Button type="submit" disabled={changingPassword} className="w-full !rounded-2xl !py-4 font-black uppercase tracking-widest text-sm shadow-xl">
                      {changingPassword ? 'Đang thực hiện...' : 'Xác nhận thay đổi'}
                   </Button>
                </div>
             </form>
          </div>
        </div>
      )}
    </div>
  );
}
