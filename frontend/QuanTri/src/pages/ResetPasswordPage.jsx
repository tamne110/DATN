import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../components/shared/Button.jsx';
import { adminAuthApi } from '../api/authApi.js';
import { toast } from 'react-hot-toast';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      return setMessage('Mật khẩu xác nhận không khớp');
    }

    setLoading(true);
    setMessage('');
    try {
      await adminAuthApi.resetPassword({ token, newPassword: password });
      toast.success('Đặt lại mật khẩu thành công!');
      navigate('/login');
    } catch (error) {
      setMessage(error.message || 'Đặt lại mật khẩu thất bại');
      toast.error(error.message || 'Đặt lại mật khẩu thất bại');
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ink p-4">
        <div className="bg-white p-10 rounded-[48px] shadow-2xl text-center max-w-md w-full border-none">
          <div className="w-24 h-24 mx-auto bg-flame-100 text-flame-600 rounded-full flex items-center justify-center mb-8 text-4xl font-black italic">!</div>
          <h2 className="text-3xl font-black text-ink mb-3 tracking-tighter uppercase italic">Mã không hợp lệ</h2>
          <p className="text-slate-500 mb-10 font-medium">Link khôi phục mật khẩu không hợp lệ hoặc đã hết hạn.</p>
          <Button onClick={() => navigate('/login')} className="w-full">Quay lại đăng nhập</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-8 relative overflow-hidden">
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat scale-105"
        style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=2070&auto=format&fit=crop")' }}
      ></div>
      <div className="absolute inset-0 z-10 bg-ink/60"></div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-flame-500/20 blur-[120px] rounded-full pointer-events-none z-20"></div>
      
      <div className="panel w-full max-w-lg p-10 rounded-[48px] relative z-30 border-none shadow-2xl bg-white/95 text-center">
        <p className="text-[10px] font-black uppercase tracking-[0.35em] text-flame-600 block mb-2">Trung tâm bảo mật quản trị</p>
        <h1 className="mt-1 text-4xl font-black text-ink tracking-tighter italic uppercase underline decoration-flame-500 decoration-4 underline-offset-8">Đặt lại mật khẩu</h1>
        <p className="mt-10 text-sm text-slate-500 font-medium">Thiết lập mật khẩu mới an toàn cho tài khoản Quản Trị Hệ Thống.</p>

        <form className="mt-10 grid gap-6 text-left" onSubmit={handleSubmit}>
          <div>
            <label className="label uppercase tracking-widest text-[10px] font-black opacity-60">Mật khẩu mới</label>
            <div className="relative">
              <input 
                required
                type={showPassword ? 'text' : 'password'}
                className="field h-16 rounded-2xl pr-14" 
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-flame-600 transition-colors"
              >
                {showPassword ? (
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                ) : (
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                )}
              </button>
            </div>
          </div>

          <div>
            <label className="label uppercase tracking-widest text-[10px] font-black opacity-60">Xác nhận mật khẩu</label>
            <div className="relative">
              <input 
                required
                type={showConfirmPassword ? 'text' : 'password'}
                className="field h-16 rounded-2xl pr-14" 
                placeholder="••••••••"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-flame-600 transition-colors"
              >
                {showConfirmPassword ? (
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                ) : (
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                )}
              </button>
            </div>
          </div>

          {message && <div className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 border border-rose-100">{message}</div>}

          <Button type="submit" className="mt-4 h-16 rounded-2xl text-lg font-black uppercase tracking-widest shadow-xl shadow-flame-500/30" disabled={loading}>
            {loading ? 'Đang cập nhật...' : 'Xác nhận cập nhật'}
          </Button>
        </form>

        <div className="mt-10 pt-6 border-t border-slate-100">
           <button onClick={() => navigate('/login')} className="text-xs font-black text-slate-400 hover:text-flame-600 transition uppercase tracking-widest">
             Hủy bỏ & Quay lại
           </button>
        </div>
      </div>
      
      <div className="absolute bottom-6 left-0 right-0 text-center z-30">
         <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.4em]">© 2024 Flame Cinema Advanced Management</p>
      </div>
    </div>
  );
}
