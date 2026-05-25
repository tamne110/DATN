import { useState, useEffect } from 'react';
import { Button } from '../shared/Button.jsx';

const STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Đang kinh doanh' },
  { value: 'INACTIVE', label: 'Ngừng kinh doanh' },
];

const CATEGORY_OPTIONS = [
  { value: 'combo', label: 'Combo Tiết Kiệm' },
  { value: 'popcorn', label: 'Bắp Rang Bơ' },
  { value: 'drink', label: 'Nước Giải Khát' },
];

const initialState = {
  name: '',
  code: '',
  description: '',
  price: 0,
  stockQuantity: 100,
  imageUrl: '',
  status: 'ACTIVE',
  category: 'combo',
  isCustom: false,
};

export function ComboForm({ initialValues, onSubmit, submitting }) {
  const [form, setForm] = useState(initialState);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (initialValues) {
      setForm({
        ...initialState,
        ...initialValues,
      });
    }
  }, [initialValues]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    // Clear error when user types
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!form.name?.trim()) newErrors.name = 'Tên không được để trống';
    if (form.price === undefined || form.price === '') newErrors.price = 'Giá không được để trống';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (validate()) {
      onSubmit(form);
    }
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Tên sản phẩm */}
        <div className="space-y-2">
          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Tên bộ Combo / Sản phẩm</label>
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="VD: Combo Bắp Nước Solo"
            className="w-full h-14 bg-slate-50 border border-slate-100 rounded-2xl px-5 text-sm font-bold focus:ring-2 focus:ring-flame-500 outline-none transition-all"
          />
          {errors.name && <p className="text-xs text-rose-500 font-bold ml-1">{errors.name}</p>}
        </div>

        {/* Mã sản phẩm */}
        <div className="space-y-2">
          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Mã sản phẩm (Tự động nếu để trống)</label>
          <input
            name="code"
            value={form.code}
            onChange={handleChange}
            placeholder="VD: CB-SOLO-01"
            className="w-full h-14 bg-slate-50 border border-slate-100 rounded-2xl px-5 text-sm font-bold focus:ring-2 focus:ring-flame-500 outline-none transition-all uppercase"
          />
        </div>

        {/* Giá tiền */}
        <div className="space-y-2">
          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Giá bán (VNĐ)</label>
          <input
            name="price"
            type="number"
            value={form.price}
            onChange={handleChange}
            className="w-full h-14 bg-slate-50 border border-slate-100 rounded-2xl px-5 text-sm font-bold focus:ring-2 focus:ring-flame-500 outline-none transition-all"
          />
          {errors.price && <p className="text-xs text-rose-500 font-bold ml-1">{errors.price}</p>}
        </div>

        {/* Phân loại */}
        <div className="space-y-2">
          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Phân loại</label>
          <select
            name="category"
            value={form.category}
            onChange={handleChange}
            className="w-full h-14 bg-slate-50 border border-slate-100 rounded-2xl px-5 text-sm font-bold focus:ring-2 focus:ring-flame-500 outline-none transition-all appearance-none cursor-pointer"
          >
            {CATEGORY_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
          </select>
        </div>

        {/* Trạng thái */}
        <div className="space-y-2">
          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Trạng thái kinh doanh</label>
          <select
            name="status"
            value={form.status}
            onChange={handleChange}
            className="w-full h-14 bg-slate-50 border border-slate-100 rounded-2xl px-5 text-sm font-bold focus:ring-2 focus:ring-flame-500 outline-none transition-all appearance-none cursor-pointer"
          >
            {STATUS_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
          </select>
        </div>

        {/* Tồn kho */}
        <div className="space-y-2">
          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Số lượng tồn kho</label>
          <input
            name="stockQuantity"
            type="number"
            value={form.stockQuantity}
            onChange={handleChange}
            className="w-full h-14 bg-slate-50 border border-slate-100 rounded-2xl px-5 text-sm font-bold focus:ring-2 focus:ring-flame-500 outline-none transition-all"
          />
        </div>

        {/* Ảnh minh họa */}
        <div className="space-y-2 md:col-span-2">
          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">URL Ảnh minh họa</label>
          <input
            name="imageUrl"
            value={form.imageUrl || ''}
            onChange={handleChange}
            placeholder="https://..."
            className="w-full h-14 bg-slate-50 border border-slate-100 rounded-2xl px-5 text-sm font-bold focus:ring-2 focus:ring-flame-500 outline-none transition-all"
          />
        </div>

        {/* Mô tả */}
        <div className="space-y-2 md:col-span-2">
          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Mô tả chi tiết (Thành phần combo)</label>
          <textarea
            name="description"
            value={form.description || ''}
            onChange={handleChange}
            rows={3}
            placeholder="VD: 1 bắp lớn + 1 nước ngọt 600ml..."
            className="w-full bg-slate-50 border border-slate-100 rounded-3xl p-5 text-sm font-medium focus:ring-2 focus:ring-flame-500 outline-none transition-all resize-none"
          />
        </div>

        {/* Is Custom? */}
        <div className="md:col-span-2 flex items-center gap-3 p-6 bg-slate-50 rounded-3xl border border-slate-100">
           <input
             name="isCustom"
             type="checkbox"
             checked={form.isCustom}
             onChange={handleChange}
             id="isCustom"
             className="w-5 h-5 rounded-lg border-slate-300 text-flame-600 focus:ring-flame-500"
           />
           <label htmlFor="isCustom" className="flex-1 cursor-pointer">
              <p className="text-sm font-black text-ink uppercase tracking-tight">Sản phẩm tùy chỉnh vị</p>
              <p className="text-[10px] text-slate-400 font-bold leading-tight">Bật nếu sản phẩm cho phép Khách hàng chọn vị bắp (Phô mai, Socola...) hoặc loại nước.</p>
           </label>
        </div>
      </div>

      <div className="pt-6 border-t border-slate-100 flex justify-end gap-4">
        <Button 
          type="submit" 
          disabled={submitting} 
          className="px-12 h-14 rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-flame-100"
        >
          {submitting ? 'Đang xử lý...' : initialValues ? 'Lưu cập nhật' : 'Thêm sản phẩm'}
        </Button>
      </div>
    </form>
  );
}
