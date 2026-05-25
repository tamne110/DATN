import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/shared/Button.jsx';
import { customerAuthApi } from '../api/authApi.js';
import { toast } from 'react-hot-toast';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isSent, setIsSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await customerAuthApi.forgotPassword({ email });
      setIsSent(true);
      toast.success('Đã gửi email khôi phục');
    } catch (error) {
      toast.error(error.message || 'Gửi email thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-slate-100 overflow-hidden font-sans">
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center opacity-70"
        style={{ backgroundImage: 'url("/forgot-bg.png")' }}
      ></div>
      <div className="absolute inset-0 z-10 bg-slate-900/40"></div>

      <div className="relative z-20 w-full max-w-md p-4">
        <div className="bg-white rounded-[40px] shadow-2xl p-8 md:p-10 border border-white/20">
          
          <div className="text-center mb-10">
            <h2 className="text-3xl font-extrabold text-ink mb-2">Quên mật khẩu?</h2>
            <p className="text-slate-500 text-sm">
              Đừng lo, chỉ cần nhập email của bạn và chúng tôi sẽ gửi hướng dẫn khôi phục mật khẩu.
            </p>
          </div>

          {!isSent ? (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-400 tracking-wider ml-1">Email khôi phục</label>
                <input 
                  required
                  type="email"
                  placeholder="Nhập email của bạn"
                  className="w-full h-14 rounded-2xl bg-slate-50 border border-slate-100 px-6 text-xl text-ink focus:border-flame-500 focus:ring-4 focus:ring-flame-500/10 outline-none transition-all"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                />
              </div>

              <Button 
                type="submit" 
                className="w-full h-14 rounded-2xl text-lg font-bold shadow-xl shadow-flame-500/20 active:scale-95 transition-transform" 
                loading={loading}
              >
                Gửi hướng dẫn
              </Button>
            </form>
          ) : (
            <div className="text-center space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
               <div className="h-20 w-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-3xl mx-auto">✓</div>
               <p className="text-slate-700 font-bold">Email đã được gửi thành công!</p>
               <p className="text-sm text-slate-500 text-center">Vui lòng kiểm tra hộp thư đến và làm theo hướng dẫn để đổi mật khẩu.</p>
               <Link to="/auth">
                 <Button variant="secondary" className="w-full">Quay lại đăng nhập</Button>
               </Link>
            </div>
          )}

          <div className="mt-8 text-center">
            <Link to="/auth" className="text-sm font-bold text-slate-400 hover:text-flame-600 transition-colors flex items-center justify-center gap-2">
               ← Quay lại đăng nhập
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
}
