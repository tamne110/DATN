import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-100 bg-white pt-16 pb-8">
      <div className="mx-auto max-w-7xl px-4 lg:px-6">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
          
          {/* Logo & Slogan */}
          <div className="space-y-6">
            <Link to="/" className="flex items-center gap-3">
              <img src="/logo.png" className="h-14 w-14 rounded-2xl drop-shadow-md" alt="Flame Cinema" />
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.25em] text-flame-700">Cinema</p>
                <h1 className="text-xl font-black text-ink">FLAME CINEMA</h1>
              </div>
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-slate-500 font-medium">
              Tận hưởng từng giây phút điện ảnh tuyệt vời nhất với công nghệ âm thanh và hình ảnh hàng đầu thế giới. Khơi nguồn đam mê, bùng cháy cảm xúc!
            </p>
            <div className="flex gap-4">
               {/* Placeholders for social icons */}
               <div className="h-9 w-9 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 hover:bg-flame-50 hover:text-flame-600 transition-colors cursor-pointer">f</div>
               <div className="h-9 w-9 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 hover:bg-flame-50 hover:text-flame-600 transition-colors cursor-pointer">i</div>
               <div className="h-9 w-9 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 hover:bg-flame-50 hover:text-flame-600 transition-colors cursor-pointer">y</div>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="mb-6 text-xs font-black uppercase tracking-[0.2em] text-ink">NỘI DUNG</h3>
            <ul className="space-y-4">
              <li><Link to="/movies" className="text-sm font-semibold text-slate-500 hover:text-flame-600 transition-colors">Phim đang chiếu</Link></li>
              <li><Link to="/movies?coming=soon" className="text-sm font-semibold text-slate-500 hover:text-flame-600 transition-colors">Phim sắp chiếu</Link></li>
              <li><Link to="/offers" className="text-sm font-semibold text-slate-500 hover:text-flame-600 transition-colors">Ưu đãi & Thành viên</Link></li>
              <li><Link to="/cinemas" className="text-sm font-semibold text-slate-500 hover:text-flame-600 transition-colors">Hệ thống của rạp</Link></li>
            </ul>
          </div>

          {/* Policies */}
          <div>
             <h3 className="mb-6 text-xs font-black uppercase tracking-[0.2em] text-ink">ĐIỀU KHOẢN</h3>
             <ul className="space-y-4">
               <li><a href="#" className="text-sm font-semibold text-slate-500 hover:text-flame-600 transition-colors">Quy định chung</a></li>
               <li><a href="#" className="text-sm font-semibold text-slate-500 hover:text-flame-600 transition-colors">Chính sách bảo mật</a></li>
               <li><a href="#" className="text-sm font-semibold text-slate-500 hover:text-flame-600 transition-colors">Hình thức thanh toán</a></li>
               <li><a href="#" className="text-sm font-semibold text-slate-500 hover:text-flame-600 transition-colors">Câu hỏi thường gặp</a></li>
             </ul>
          </div>

          {/* Contact & Apps */}
          <div>
            <h3 className="mb-6 text-xs font-black uppercase tracking-[0.2em] text-ink">HỖ TRỢ & ỨNG DỤNG</h3>
            <div className="mb-8 space-y-4">
               <div className="flex items-center gap-3">
                 <div className="rounded-xl bg-flame-50 p-2 text-flame-600 font-bold text-xs">Hotline</div>
                 <p className="text-sm font-black text-ink tracking-widest">1900 6688</p>
               </div>
               <p className="text-sm font-semibold text-slate-500">Email: support@flamecinema.vn</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
               <div className="h-10 rounded-xl bg-slate-900 flex items-center justify-center text-[10px] text-white font-bold cursor-pointer hover:bg-slate-800 transition-all border border-slate-700">App Store</div>
               <div className="h-10 rounded-xl bg-slate-900 flex items-center justify-center text-[10px] text-white font-bold cursor-pointer hover:bg-slate-800 transition-all border border-slate-700">Google Play</div>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-50 pt-8 text-center">
          <p className="text-xs font-semibold text-slate-400">
            &copy; {new Date().getFullYear()} CÔNG TY CỔ PHẦN GIẢI TRÍ FLAME CINEMA. Mọi quyền được bảo lưu.
          </p>
        </div>
      </div>
    </footer>
  );
}
