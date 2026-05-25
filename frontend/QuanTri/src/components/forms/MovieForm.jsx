import { useEffect, useState } from 'react';
import { Button } from '../shared/Button.jsx';
import { adminApi } from '../../api/adminApi.js';

const initialState = {
  title: '',
  code: '',
  slug: '',
  synopsis: '',
  durationMinutes: 120,
  ageRating: 'P',
  language: 'Phụ đề',
  subtitleLanguage: 'Tiếng Việt',
  releaseDate: '',
  endDate: '',
  posterUrl: '',
  trailerUrl: '',
  status: 'NOW_SHOWING',
  genres: [],
  director: '',
  actors: '',
};

const GENRE_OPTIONS = [
  'Hành động', 'Hài', 'Tình cảm', 'Kinh dị', 'Hoạt hình', 
  'Khoa học viễn tưởng', 'Phiêu lưu', 'Tâm lý', 'Nhạc kịch'
];

const AGE_RATINGS = [
  { value: 'P', label: 'P - Phim được phép phổ biến đến người xem ở mọi độ tuổi.' },
  { value: 'K', label: 'K - Phim được phổ biến đến người xem dưới 13 tuổi với điều kiện xem cùng cha, mẹ hoặc người giám hộ.' },
  { value: 'T13', label: 'T13 - Phim được phổ biến đến người xem từ đủ 13 tuổi trở lên.' },
  { value: 'T16', label: 'T16 - Phim được phổ biến đến người xem từ đủ 16 tuổi trở lên.' },
  { value: 'T18', label: 'T18 - Phim được phổ biến đến người xem từ đủ 18 tuổi trở lên.' },
  { value: 'C', label: 'C - Phim không được phép phổ biến.' },
];

// Helper tạo slug từ tiếng Việt
const createSlug = (str) => {
  if (!str) return '';
  str = str.toLowerCase();
  str = str.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); // Bỏ dấu
  str = str.replace(/[đĐ]/g, 'd');
  str = str.replace(/([^0-9a-z-\s])/g, ''); // Bỏ ký tự đặc biệt
  str = str.replace(/(\s+)/g, '-'); // Đổi khoảng trắng thành gạch ngang
  str = str.replace(/-+/g, '-'); // Bỏ gạch ngang trùng lặp
  str = str.replace(/^-+|-+$/g, ''); // Bỏ gạch ngang ở đầu/cuối
  return str;
};

// Helper tạo mã phim từ các chữ cái đầu
const createCode = (str) => {
  if (!str) return '';
  return str
    .split(/\s+/)
    .map(word => word.charAt(0))
    .join('')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, ''); // Chỉ giữ chữ và số
};

export function MovieForm({ initialValues, onSubmit, submitting }) {
  const [form, setForm] = useState(initialState);
  const [uploadingPoster, setUploadingPoster] = useState(false);

  useEffect(() => {
    if (initialValues) {
      setForm({ ...initialState, ...initialValues });
    } else {
      setForm(initialState);
    }
  }, [initialValues]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    
    // Auto-generate slug & code if title changes
    if (name === 'title' && !initialValues) {
      setForm(current => ({ 
        ...current, 
        title: value, 
        slug: createSlug(value),
        code: createCode(value)
      }));
      return;
    }

    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleGenreToggle = (genre) => {
    setForm(prev => {
      const exists = prev.genres.includes(genre);
      const newGenres = exists 
        ? prev.genres.filter(g => g !== genre)
        : [...prev.genres, genre];
      return { ...prev, genres: newGenres };
    });
  };

  const handleFileUpload = async (event, type) => {
    const file = event.target.files[0];
    if (!file) return;

    if (type === 'poster') setUploadingPoster(true);

    try {
      const data = await adminApi.uploadMovieFile(file);
      setForm(prev => ({ ...prev, [type === 'poster' ? 'posterUrl' : 'trailerUrl']: data.url }));
    } catch (error) {
      alert('Tải lên thất bại: ' + error.message);
    } finally {
      if (type === 'poster') setUploadingPoster(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ 
      ...form, 
      durationMinutes: Number(form.durationMinutes)
    });
  };

  return (
    <form className="grid gap-8 md:grid-cols-2" onSubmit={handleSubmit}>
      <div className="space-y-6">
        <div className="space-y-4">
          <h4 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 border-b pb-2">Thông tin cơ bản</h4>
          <div className="grid gap-4">
            <div>
              <label className="label">Tên phim <span className="text-rose-500">*</span></label>
              <input className="field !bg-slate-50 font-bold" name="title" value={form.title} onChange={handleChange} required placeholder="Ví dụ: Lật Mặt 7: Một Điều Ước" />
            </div>
            <div className="grid grid-cols-2 gap-4">
               <div>
                  <label className="label">Mã phim</label>
                  <input className="field" name="code" value={form.code} onChange={handleChange} placeholder="LM7-2024" />
               </div>
               <div>
                  <label className="label">Đường dẫn (Slug)</label>
                  <input className="field bg-slate-50/50" name="slug" value={form.slug} onChange={handleChange} placeholder="lat-mat-7" />
               </div>
            </div>
            <div>
              <label className="label">Trạng thái phát hành</label>
              <select className="field appearance-none cursor-pointer" name="status" value={form.status} onChange={handleChange}>
                <option value="DRAFT">Bản nháp (Nội bộ)</option>
                <option value="UPCOMING">Sắp chiếu (Chưa có lịch)</option>
                <option value="NOW_SHOWING">Đang chiếu (Có thể đặt vé)</option>
                <option value="ENDED">Ngừng chiếu</option>
              </select>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h4 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 border-b pb-2">Nội dung & Phân loại</h4>
          <div className="grid gap-4">
            <div>
              <label className="label">Mô tả tóm tắt</label>
              <textarea className="field min-h-32 text-sm leading-relaxed italic" name="synopsis" value={form.synopsis} onChange={handleChange} placeholder="Nhập tóm tắt nội dung phim..." />
            </div>
            <div className="grid grid-cols-2 gap-4">
               <div>
                  <label className="label">Đạo diễn</label>
                  <input className="field font-bold" name="director" value={form.director} onChange={handleChange} placeholder="Ví dụ: Christopher Nolan" />
               </div>
               <div>
                  <label className="label">Diễn viên chính</label>
                  <input className="field" name="actors" value={form.actors} onChange={handleChange} placeholder="Diễn viên cách nhau bằng dấu phẩy..." />
               </div>
            </div>
            <div>
               <label className="label">Thể loại</label>
               <div className="flex flex-wrap gap-2 mt-2">
                  {GENRE_OPTIONS.map(genre => {
                    const isSelected = form.genres.includes(genre);
                    return (
                      <button
                        key={genre}
                        type="button"
                        onClick={() => handleGenreToggle(genre)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all border ${
                          isSelected 
                            ? 'bg-flame-600 border-flame-600 text-white shadow-md shadow-flame-100' 
                            : 'bg-white border-slate-200 text-slate-500 hover:border-flame-300'
                        }`}
                      >
                        {genre}
                      </button>
                    )
                  })}
               </div>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <div className="space-y-4">
          <h4 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 border-b pb-2">Kỹ thuật & Thời gian</h4>
          <div className="grid gap-4">
            <div>
              <label className="label">Phân loại lứa tuổi (Theo Bộ VH-TT-DL)</label>
              <select className="field appearance-none cursor-pointer text-sm" name="ageRating" value={form.ageRating} onChange={handleChange}>
                {AGE_RATINGS.map(rate => (
                  <option key={rate.value} value={rate.value}>{rate.label}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Thời lượng (Phút)</label>
                <input className="field" type="number" name="durationMinutes" value={form.durationMinutes} onChange={handleChange} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="col-span-1">
                   <label className="label">Ngôn ngữ</label>
                   <input className="field" name="language" value={form.language} onChange={handleChange} />
                </div>
                <div className="col-span-1">
                   <label className="label">Phụ đề</label>
                   <input className="field" name="subtitleLanguage" value={form.subtitleLanguage} onChange={handleChange} />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Ngày khởi chiếu</label>
                <input className="field" type="date" name="releaseDate" value={form.releaseDate?.slice?.(0, 10) || form.releaseDate} onChange={handleChange} />
              </div>
              <div>
                <label className="label">Ngày kết thúc (Dự kiến)</label>
                <input className="field" type="date" name="endDate" value={form.endDate?.slice?.(0, 10) || form.endDate} onChange={handleChange} />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h4 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 border-b pb-2">Truyền thông</h4>
          <div className="grid gap-4">
            <div className="grid grid-cols-[1fr_auto] gap-4 items-end">
              <div>
                <label className="label">Poster (Ảnh Minio)</label>
                <input 
                  className="field" 
                  value={form.posterUrl} 
                  readOnly 
                  placeholder="Chọn file để hệ thống tự tải lên..." 
                />
              </div>
              <label className="cursor-pointer bg-slate-900 px-6 py-3 rounded-2xl text-xs font-black text-white hover:bg-flame-600 transition shadow-lg active:scale-95">
                {uploadingPoster ? 'ĐANG TẢI...' : (form.posterUrl ? 'THAY ĐỔI' : 'TẢI ẢNH')}
                <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'poster')} disabled={uploadingPoster} />
              </label>
            </div>

            <div>
              <label className="label">Trailer (YouTube Embed Script/URL)</label>
              <input 
                className="field" 
                name="trailerUrl"
                value={form.trailerUrl} 
                onChange={(e) => {
                  const val = e.target.value;
                  if (val.includes('<iframe')) {
                    const match = val.match(/src="([^"]+)"/);
                    if (match && match[1]) {
                      setForm(prev => ({ ...prev, trailerUrl: match[1] }));
                      return;
                    }
                  }
                  handleChange(e);
                }} 
                placeholder="Dán Iframe từ YouTube..." 
              />
              <p className="text-[10px] text-slate-400 mt-2 font-medium">Hỗ trợ tự động bóc tách Link từ code nhúng.</p>
            </div>
          </div>
        </div>

        <div className="pt-6">
          <Button type="submit" disabled={submitting || uploadingPoster} className="w-full !py-5 font-black uppercase tracking-widest text-base shadow-2xl active:scale-[0.98] transition-transform">
            {submitting ? 'ĐANG LƯU HÀNH...' : (initialValues ? 'LƯU CHỈNH SỬA' : 'PHÁT HÀNH PHIM')}
          </Button>
        </div>
      </div>
    </form>
  );
}
