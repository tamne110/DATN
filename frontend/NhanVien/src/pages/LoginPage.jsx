import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { Button } from '../components/shared/Button.jsx';
import { staffAuthApi } from '../api/authApi.js';

export function LoginPage() {
  const { login } = useAuth();
  const [view, setView] = useState('login'); // 'login', 'forgot', 'sent'
  
  // Login State
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Forgot Password State
  const [forgotEmail, setForgotEmail] = useState('');
  
  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleLoginSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setMessage('');
    try {
      await login(form);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (event) => {
    event.preventDefault();
    if (!forgotEmail) {
      setMessage('Vui lòng nhập email để cấp lại mật khẩu!');
      return;
    }
    setSubmitting(true);
    setMessage('');
    try {
      await staffAuthApi.forgotPassword({ email: forgotEmail });
      setView('sent');
    } catch (error) {
      setMessage(error.message || 'Gửi email thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-8 relative overflow-hidden">
      {/* Hình nền chuyên nghiệp dành cho nhân viên */}
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat scale-105"
        style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1440404653325-ab127d49abc1?q=80&w=2070&auto=format&fit=crop")' }}
      ></div>
      
      {/* Lớp phủ tối nhẹ */}
      <div className="absolute inset-0 z-10 bg-black/60"></div>

      {/* Hiệu ứng đốm sáng xanh dương/tím của nhân viên */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-sky-500/20 blur-[120px] rounded-full pointer-events-none z-20"></div>
      
      <div className="panel w-full max-w-lg p-10 rounded-[48px] relative z-30 border-none shadow-2xl bg-white/95">
        
        {view === 'login' && (
          <>
            <p className="text-[10px] font-black uppercase tracking-[0.35em] text-sky-600 block mb-2">Hệ thống cổng nhân viên</p>
            <h1 className="mt-1 text-4xl font-black text-ink tracking-tighter italic">Nhân Viên Đăng Nhập</h1>
            
            <form className="mt-8 grid gap-5" onSubmit={handleLoginSubmit}>
              <div>
                <label className="label">Tài khoản / Email</label>
                <input 
                  className="field" 
                  name="email" 
                  autoComplete="off"
                  placeholder="Nhập địa chỉ email nhân viên..."
                  value={form.email} 
                  onChange={handleChange} 
                  required
                />
              </div>
              
              <div>
                <label className="label">Mật khẩu</label>
                <div className="relative">
                  <input 
                    className="field pr-12" 
                    name="password" 
                    autoComplete="new-password"
                    type={showPassword ? 'text' : 'password'} 
                    placeholder="Nhập mật khẩu..."
                    value={form.password} 
                    onChange={handleChange} 
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-sky-600 transition"
                  >
                    {showPassword ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                    )}
                  </button>
                </div>
                <div className="flex justify-end mt-2">
                  <button 
                    type="button"
                    onClick={() => setView('forgot')}
                    className="text-xs font-bold text-sky-600 hover:text-sky-700 transition"
                  >
                    Quên mật khẩu?
                  </button>
                </div>
              </div>

              {message && <div className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 border border-rose-100">{message}</div>}
              
              <Button type="submit" className="mt-2" disabled={submitting}>
                {submitting ? 'Đang kiểm tra...' : 'Đăng nhập hệ thống'}
              </Button>
            </form>
          </>
        )}

        {view === 'forgot' && (
          <>
            <button 
              onClick={() => { setView('login'); setMessage(''); }}
              className="w-10 h-10 mb-6 flex items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-sky-50 hover:text-sky-600 transition"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" /></svg>
            </button>
            <h1 className="text-3xl font-black text-ink tracking-tight">Khôi phục mật khẩu</h1>
            <p className="mt-3 text-sm text-slate-500 font-medium">Nhập email công việc của bạn, chúng tôi sẽ gửi liên kết xác nhận để đặt lại mật khẩu nhân viên.</p>
            
            <form className="mt-8 grid gap-5" onSubmit={handleForgotSubmit}>
              <div>
                <label className="label">Đia chỉ Email</label>
                <input 
                  className="field" 
                  name="forgotEmail" 
                  type="email"
                  placeholder="nhanvien@cinema.local..."
                  value={forgotEmail} 
                  onChange={(e) => setForgotEmail(e.target.value)} 
                />
              </div>

              {message && <div className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 border border-rose-100">{message}</div>}
              
              <Button type="submit" className="mt-2" disabled={submitting}>
                {submitting ? 'Đang xử lý...' : 'Gửi yêu cầu khôi phục'}
              </Button>
            </form>
          </>
        )}

        {view === 'sent' && (
          <div className="text-center py-6">
            <div className="w-20 h-20 mx-auto bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6">
              <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
            </div>
            <h1 className="text-2xl font-black text-ink tracking-tight mb-3">Email đã được gửi!</h1>
            <p className="text-sm text-slate-500 font-medium mb-8">Vui lòng kiểm tra hộp thư của <span className="font-bold text-ink">{forgotEmail}</span> để biết các bước tiếp theo hướng dẫn đặt lại mật khẩu nhân viên.</p>
            <Button onClick={() => setView('login')} variant="secondary" className="w-full">Quay lại Đăng nhập</Button>
          </div>
        )}

      </div>
      
      {/* Footer bản quyền */}
      <div className="absolute bottom-6 left-0 right-0 text-center z-30">
         <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.4em]">© 2024 Flame Cinema Management System</p>
      </div>
    </div>
  );
}
