import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Button } from '../components/shared/Button.jsx';
import { PROVINCES } from '../utils/provinces.js';

// Icon Con mắt (Hiển thị)
const EyeIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path><circle cx="12" cy="12" r="3"></circle></svg>
);

// Icon Con mắt (Ẩn)
const EyeOffIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"></path><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"></path><path d="M6.61 6.61A13.52 13.52 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"></path><line x1="2" y1="2" x2="22" y2="22"></line></svg>
);

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const isRegister = searchParams.get('mode') === 'register';
  const navigate = useNavigate();
  const { login, register } = useAuth();
  
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  const [formData, setFormData] = useState({
    identifier: '', // Email hoặc SĐT
    password: '',
    confirmPassword: '',
    fullName: '',
    birthDate: '',
    gender: 'MALE',
    hometown: 'Hà Nội',
  });

  const handleDevelopTip = () => alert('Tính năng đăng nhập qua mạng xã hội đang được phát triển!');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isRegister && formData.password !== formData.confirmPassword) {
      alert('Mật khẩu xác nhận không khớp! Vui lòng kiểm tra lại.');
      return;
    }
    setLoading(true);
    try {
      if (isRegister) {
        await register(formData);
      } else {
        await login(formData.identifier, formData.password);
      }
      navigate('/');
    } catch (error) {
      alert(error.message || 'Có lỗi xảy ra, vui lòng thử lại!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-slate-900 overflow-hidden font-sans">
      {/* Background Image rực nét */}
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center scale-100 opacity-50"
        style={{ backgroundImage: 'url("/auth-bg.png")' }}
      ></div>
      <div className="absolute inset-0 z-10 bg-slate-950/40 backdrop-blur-[1px]"></div>

      {/* Auth Card - Sắc nét & Gọn gàng */}
      <div className="relative z-20 w-full max-w-xl p-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="bg-white/95 rounded-[32px] shadow-2xl p-8 md:p-10 border border-white/40">
          
          <div className="mb-8 text-center">
            <h2 className="text-3xl md:text-4xl font-extrabold text-slate-800 mb-2 tracking-tight">
              {isRegister ? 'Tạo tài khoản' : 'Đăng nhập'}
            </h2>
            <p className="text-slate-500 font-medium text-sm tracking-wide">
              {isRegister ? 'Khám phá thế giới điện ảnh ngay hôm nay.' : 'Chào mừng quay trở lại với Flame Cinema.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className={`grid gap-4 ${isRegister ? 'grid-cols-1 md:grid-cols-2 text-left' : 'grid-cols-1 text-left'}`}>
              
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider ml-1">Tài khoản</label>
                <input 
                  required
                  type="text"
                  placeholder="Email hoặc số điện thoại"
                  className="w-full h-11 rounded-xl bg-slate-50 border border-slate-200 px-4 text-slate-800 font-medium placeholder:text-slate-400 focus:border-flame-500 outline-none transition-all text-sm focus:ring-4 focus:ring-flame-500/5"
                  value={formData.identifier}
                  onChange={e => setFormData({...formData, identifier: e.target.value})}
                />
              </div>

              {isRegister && (
                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider ml-1">Họ và tên</label>
                  <input 
                    required
                    type="text"
                    placeholder="Họ tên của bạn"
                    className="w-full h-11 rounded-xl bg-slate-50 border border-slate-200 px-4 text-slate-800 font-medium placeholder:text-slate-400 focus:border-flame-500 outline-none transition-all text-sm focus:ring-4 focus:ring-flame-500/5"
                    value={formData.fullName}
                    onChange={e => setFormData({...formData, fullName: e.target.value})}
                  />
                </div>
              )}

              {isRegister && (
                <>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider ml-1">Ngày sinh</label>
                    <input 
                      required
                      type="date"
                      className="w-full h-11 rounded-xl bg-slate-50 border border-slate-200 px-4 text-slate-800 font-medium focus:border-flame-500 outline-none transition-all text-sm focus:ring-4 focus:ring-flame-500/5"
                      value={formData.birthDate || ''}
                      onChange={e => setFormData({...formData, birthDate: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider ml-1">Giới tính</label>
                    <select 
                      className="w-full h-11 rounded-xl bg-slate-50 border border-slate-200 px-4 text-slate-800 font-medium focus:border-flame-500 outline-none transition-all appearance-none cursor-pointer text-sm focus:ring-4 focus:ring-flame-500/5"
                      value={formData.gender || 'MALE'}
                      onChange={e => setFormData({...formData, gender: e.target.value})}
                    >
                      <option value="MALE">Nam</option>
                      <option value="FEMALE">Nữ</option>
                      <option value="OTHER">Khác</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider ml-1">Quê quán</label>
                    <select 
                      required
                      className="w-full h-11 rounded-xl bg-slate-50 border border-slate-200 px-4 text-slate-800 font-medium focus:border-flame-500 outline-none transition-all appearance-none cursor-pointer text-sm focus:ring-4 focus:ring-flame-500/5"
                      value={formData.hometown || ''}
                      onChange={e => setFormData({...formData, hometown: e.target.value})}
                    >
                      <option value="">Chọn tỉnh thành</option>
                      {PROVINCES.map(p => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider ml-1">Mật khẩu</label>
                <div className="relative group">
                  <input 
                    required
                    type={showPassword ? "text" : "password"}
                    placeholder="Nhập mật khẩu"
                    className="w-full h-11 rounded-xl bg-slate-50 border border-slate-200 px-4 pr-10 text-slate-800 font-medium placeholder:text-slate-400 focus:border-flame-500 outline-none transition-all text-sm focus:ring-4 focus:ring-flame-500/5"
                    value={formData.password}
                    onChange={e => setFormData({...formData, password: e.target.value})}
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-slate-400 hover:text-flame-500 transition-colors"
                  >
                    {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                  </button>
                  {!isRegister && (
                    <div className="text-right mt-1.5">
                      <Link to="/forgot-password" title="Quên mật khẩu" className="text-[10px] font-bold text-flame-600 hover:text-flame-700 transition-colors uppercase tracking-widest border-b border-flame-100">Quên mật khẩu?</Link>
                    </div>
                  )}
                </div>
              </div>

              {isRegister && (
                 <div className="space-y-1 md:col-span-2">
                   <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider ml-1">Xác nhận mật khẩu</label>
                   <div className="relative">
                    <input 
                      required
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Nhập lại mật khẩu một lần nữa"
                      className="w-full h-11 rounded-xl bg-slate-50 border border-slate-200 px-4 pr-10 text-slate-800 font-medium placeholder:text-slate-400 focus:border-flame-500 outline-none transition-all text-sm focus:ring-4 focus:ring-flame-500/5"
                      value={formData.confirmPassword || ''}
                      onChange={e => setFormData({...formData, confirmPassword: e.target.value})}
                    />
                    <button 
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-3 text-slate-400 hover:text-flame-500 transition-colors"
                    >
                      {showConfirmPassword ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                   </div>
                 </div>
              )}
            </div>

            <div className="pt-2">
              <Button 
                  type="submit" 
                  className="w-full h-12 rounded-xl text-base font-bold shadow-lg shadow-flame-500/20 active:scale-[0.98] transition-all bg-flame-600 hover:bg-flame-700" 
                  loading={loading}
              >
                {isRegister ? 'Đăng ký' : 'Đăng nhập'}
              </Button>
            </div>
          </form>

          <div className="relative my-6 text-center">
            <div className="absolute inset-x-0 top-1/2 h-px bg-slate-100"></div>
            <span className="relative px-4 text-[10px] font-bold uppercase text-slate-500 tracking-[0.2em]">Hoặc tiếp tục với</span>
          </div>

          <div className="flex gap-4 mb-6">
            <button 
                onClick={handleDevelopTip}
                className="flex-1 h-11 rounded-xl bg-[#ea4335] text-white flex items-center justify-center gap-2 text-sm font-bold shadow-lg shadow-red-500/20 transition-all hover:brightness-110 active:scale-95"
            >
              Google
            </button>
            <button 
                onClick={handleDevelopTip}
                className="flex-1 h-11 rounded-xl bg-[#1877f2] text-white flex items-center justify-center gap-2 text-sm font-bold shadow-lg shadow-blue-500/20 transition-all hover:brightness-110 active:scale-95"
            >
              Facebook
            </button>
          </div>

          <p className="text-center text-slate-500 font-bold text-sm">
            {isRegister ? 'Đã có tài khoản?' : 'Người dùng mới?'} {' '}
            <Link 
              className="text-flame-500 font-bold hover:text-flame-600 ml-1 border-b-2 border-flame-100 hover:border-flame-500 transition-all"
              to={isRegister ? '/auth' : '/auth?mode=register'}
            >
              {isRegister ? 'Đăng nhập ngay' : 'Đăng ký ngay'}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
