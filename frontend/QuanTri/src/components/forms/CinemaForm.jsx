import { useEffect, useState } from 'react';
import { adminApi } from '../../api/adminApi.js';
import { Button } from '../shared/Button.jsx';
import { resolveUrl } from '../../utils/format.js';

const initialState = {
  name: '',
  code: '',
  addressLine: '',
  ward: '',
  district: '',
  city: '',
  phoneNumber: '',
  email: '',
  imageUrl: '',
  isActive: true,
};

export function CinemaForm({ initialValues, onSubmit, submitting }) {
  const [form, setForm] = useState(initialState);
  const [provinces, setProvinces] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [wards, setWards] = useState([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetch('https://provinces.open-api.vn/api/?depth=1')
      .then(res => res.json())
      .then(data => setProvinces(data));
  }, []);

  useEffect(() => {
    if (initialValues) {
      setForm({ ...initialState, ...initialValues });
      if (initialValues.city) {
        const cityObj = provinces.find(p => p.name === initialValues.city);
        if (cityObj) {
           fetch(`https://provinces.open-api.vn/api/p/${cityObj.code}?depth=2`)
             .then(res => res.json())
             .then(data => setDistricts(data.districts));
        }
      }
    } else {
      setForm(initialState);
    }
  }, [initialValues, provinces]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const finalValue = type === 'checkbox' ? checked : value;

    setForm((prev) => {
      const next = { ...prev, [name]: finalValue };

      if (name === 'name' && !initialValues) {
        const initials = value
          .split(' ')
          .map(word => word[0])
          .join('')
          .toUpperCase();
        next.code = initials + (value ? '-' + Math.floor(Math.random() * 100) : '');
      }

      return next;
    });

    if (name === 'city') {
      const cityObj = provinces.find(p => p.name === value);
      if (cityObj) {
        fetch(`https://provinces.open-api.vn/api/p/${cityObj.code}?depth=2`)
          .then(res => res.json())
          .then(data => setDistricts(data.districts));
      }
      setWards([]);
      setForm(p => ({ ...p, district: '', ward: '' }));
    }

    if (name === 'district') {
      const distObj = districts.find(d => d.name === value);
      if (distObj) {
        fetch(`https://provinces.open-api.vn/api/d/${distObj.code}?depth=2`)
          .then(res => res.json())
          .then(data => setWards(data.wards));
      }
      setForm(p => ({ ...p, ward: '' }));
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const data = await adminApi.uploadMovieFile(file);
      setForm(prev => ({ ...prev, imageUrl: data.url }));
    } catch (err) {
      alert('Tải ảnh thất bại: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <form className="space-y-8 animate-in fade-in duration-500" onSubmit={(e) => { e.preventDefault(); onSubmit(form); }}>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="md:col-span-1 space-y-4">
           <label className="label">Hình ảnh rạp chiếu</label>
           <div className="relative group aspect-video rounded-[32px] overflow-hidden bg-slate-100 border-2 border-dashed border-slate-200 hover:border-flame-400 transition-colors">
              {form.imageUrl ? (
                <>
                  <img src={resolveUrl(form.imageUrl)} className="w-full h-full object-cover" alt="Cinema" />
                  <div className="absolute inset-0 bg-ink/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                     <p className="text-white text-xs font-black uppercase tracking-[0.2em]">Thay đổi ảnh</p>
                  </div>
                </>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400">
                   <svg className="w-10 h-10 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                   <p className="text-[10px] font-black uppercase tracking-widest">Click hoặc kéo thả ảnh vào đây</p>
                </div>
              )}
              <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handleImageUpload} disabled={uploading} accept="image/*" />
              {uploading && (
                <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center">
                   <svg className="w-8 h-8 animate-spin text-flame-600" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                </div>
              )}
           </div>
        </div>

        <div className="md:col-span-1 space-y-6">
           <div className="space-y-2">
              <label className="label">Tên rạp chiếu</label>
              <input className="field font-bold !bg-slate-50" name="name" value={form.name} onChange={handleChange} required />
           </div>
           <div className="space-y-2">
              <label className="label">Mã rạp (Code)</label>
              <input className="field font-mono text-xs" name="code" value={form.code} onChange={handleChange} readOnly={!!initialValues} />
           </div>
           <div className="space-y-2 flex items-center gap-4 pt-2">
              <label className="relative inline-flex items-center cursor-pointer">
                 <input type="checkbox" name="isActive" checked={form.isActive} onChange={handleChange} className="sr-only peer" />
                 <div className="w-11 h-6 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-emerald-500 after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
              </label>
              <span className="text-xs font-black text-slate-500 uppercase tracking-widest">Đang hoạt động</span>
           </div>
        </div>
        
        <div className="md:col-span-2 grid gap-6 md:grid-cols-3">
          <div className="space-y-2">
            <label className="label">Tỉnh / Thành phố</label>
            <select className="field" name="city" value={form.city} onChange={handleChange} required>
              <option value="">-- Chọn Tỉnh/TP --</option>
              {provinces.map(p => <option key={p.code} value={p.name}>{p.name}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <label className="label">Quận / Huyện</label>
            <select className="field" name="district" value={form.district} onChange={handleChange} required disabled={!form.city}>
              <option value="">-- Chọn Quận/Huyện --</option>
              {districts.map(d => <option key={d.code} value={d.name}>{d.name}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <label className="label">Phường / Xã</label>
            <select className="field" name="ward" value={form.ward} onChange={handleChange} required disabled={!form.district}>
              <option value="">-- Chọn Phường/Xã --</option>
              {wards.map(w => <option key={w.code} value={w.name}>{w.name}</option>)}
            </select>
          </div>
        </div>

        <div className="md:col-span-2 space-y-2">
          <label className="label">Địa chỉ chi tiết</label>
          <input className="field" name="addressLine" value={form.addressLine} onChange={handleChange} placeholder="VD: 208 Nguyễn Hữu Cảnh" required />
        </div>

        <div className="space-y-2">
          <label className="label">Hotline</label>
          <input className="field" name="phoneNumber" value={form.phoneNumber} onChange={handleChange} />
        </div>
        <div className="space-y-2">
          <label className="label">Email liên hệ</label>
          <input className="field" name="email" type="email" value={form.email} onChange={handleChange} />
        </div>
      </div>

      <div className="pt-6 border-t border-slate-100 flex justify-end gap-4">
        <Button 
          type="submit" 
          disabled={submitting || uploading} 
          className="px-12 !rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-flame-100 active:scale-95 transition-transform"
        >
          {submitting ? 'Đang xử lý...' : initialValues ? 'Cập nhật hệ thống' : 'Khai trương rạp mới'}
        </Button>
      </div>
    </form>
  );
}
