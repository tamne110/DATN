import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { Button } from './Button.jsx';

export function AuthModal({ open, onClose }) {
  const { login, register, socialLogin } = useAuth();
  const [mode, setMode] = useState('login');
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({ fullName: '', email: 'thanhbinh6a7@gmail.com', phone: '', password: 'Customer@123' });
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(form);
      } else {
        await register(form);
      }
      onClose();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSocial = async (provider) => {
    setMessage('');
    setSubmitting(true);
    try {
      await socialLogin(provider);
      onClose();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4">
      <div className="panel w-full max-w-xl p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-2xl font-semibold text-ink">{mode === 'login' ? 'Dang nhap' : 'Dang ky tai khoan'}</h3>
            <p className="mt-2 text-sm text-slate-500">Tai khoan seed khach hang: thanhbinh6a7@gmail.com / Customer@123</p>
          </div>
          <button className="text-slate-400 hover:text-slate-600" onClick={onClose}>Dong</button>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <Button variant="secondary" onClick={() => handleSocial('GOOGLE')} disabled={submitting}>Tiep tuc voi Google</Button>
          <Button variant="secondary" onClick={() => handleSocial('FACEBOOK')} disabled={submitting}>Tiep tuc voi Facebook</Button>
        </div>
        <form className="mt-5 grid gap-4" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <div>
              <label className="label">Ho ten</label>
              <input className="field" name="fullName" value={form.fullName} onChange={handleChange} required />
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Email</label>
              <input className="field" name="email" value={form.email} onChange={handleChange} />
            </div>
            <div>
              <label className="label">So dien thoai</label>
              <input className="field" name="phone" value={form.phone} onChange={handleChange} />
            </div>
          </div>
          <div>
            <label className="label">Mat khau</label>
            <input className="field" name="password" type="password" value={form.password} onChange={handleChange} required />
          </div>
          {message && <div className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{message}</div>}
          <div className="flex items-center justify-between gap-4">
            <button type="button" className="text-sm font-medium text-flame-700" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
              {mode === 'login' ? 'Chua co tai khoan? Dang ky' : 'Da co tai khoan? Dang nhap'}
            </button>
            <Button type="submit" disabled={submitting}>{mode === 'login' ? 'Dang nhap' : 'Tao tai khoan'}</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
