import { useState } from 'react';
import { Card } from '../components/shared/Card.jsx';
import { Button } from '../components/shared/Button.jsx';

const PROMOTIONS_DATA = [
  {
    id: 1,
    title: "Ngày Hội Thành Viên - Thứ 2 Cuối Tháng",
    description: "Giảm ngay 50% giá vé cho tất cả các suất chiếu vào ngày thứ 2 cuối cùng của tháng. Áp dụng cho mọi hạng vé và định dạng phim.",
    image: "https://images.unsplash.com/photo-1485846234645-a62644f84728?q=80&w=800&auto=format&fit=crop",
    category: "MEMBERSHIP",
    expiryDate: "2026-12-31",
    code: "FLAMEMEMBER50",
    color: "bg-flame-600"
  },
  {
    id: 2,
    title: "Combo Bắp Nước Tiết Kiệm",
    description: "Mua 1 Combo 2 nước 1 bắp tặng ngay 1 voucher giảm 20% cho lần đặt vé tiếp theo. Bắp rang bơ vị caramel hoặc phô mai cực đỉnh.",
    image: "https://images.unsplash.com/photo-1513106580091-1d82408b8cd6?q=80&w=800&auto=format&fit=crop",
    category: "FOOD",
    expiryDate: "2026-06-30",
    code: "POPCORNTIME",
    color: "bg-orange-500"
  },
  {
    id: 3,
    title: "Ưu Đãi Học Sinh - Sinh Viên",
    description: "Đồng giá vé 45k cho mọi suất chiếu 2D từ Thứ 2 đến Thứ 6. Chỉ cần mang theo thẻ HS-SV còn hiệu lực khi đến rạp.",
    image: "https://images.unsplash.com/photo-1523240715639-84307bf22161?q=80&w=800&auto=format&fit=crop",
    category: "STUDENT",
    expiryDate: "2026-12-31",
    code: "STUDENTLOVE",
    color: "bg-blue-600"
  },
  {
    id: 4,
    title: "Trải Nghiệm IMAX - Giá Không Đổi",
    description: "Nâng cấp trải nghiệm điện ảnh với màn hình IMAX cực đại vào các suất chiếu sáng (trước 11h) với giá chỉ bằng vé 2D thông thường.",
    image: "https://images.unsplash.com/photo-1478720568477-152d9b164e26?q=80&w=800&auto=format&fit=crop",
    category: "PREMIUM",
    expiryDate: "2026-05-15",
    code: "IMAXUPGRADE",
    color: "bg-indigo-600"
  },
  {
    id: 5,
    title: "Thanh Toán MoMo - Hoàn Tiền 10%",
    description: "Nhập mã MOMOFLAME khi thanh toán qua ví MoMo để được hoàn tiền ngay vào ví. Áp dụng cho đơn hàng từ 150k.",
    image: "https://images.unsplash.com/photo-1556742044-3c52d6e88c62?q=80&w=800&auto=format&fit=crop",
    category: "PAYMENT",
    expiryDate: "2026-08-20",
    code: "MOMOFLAME",
    color: "bg-[#ae2170]"
  },
  {
    id: 6,
    title: "Tiệc Sinh Nhật Tại Rạp",
    description: "Giảm 30% giá thuê phòng chiếu cho tiệc sinh nhật. Tặng kèm gói trang trí tiêu chuẩn và ảnh kỷ niệm cho khách hàng.",
    image: "https://images.unsplash.com/photo-1530103862676-fa8c9d34b68e?q=80&w=800&auto=format&fit=crop",
    category: "EVENT",
    expiryDate: "2026-12-31",
    code: "HAPPYBD",
    color: "bg-pink-500"
  }
];

const CATEGORIES = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'MEMBERSHIP', label: 'Thành viên' },
  { id: 'FOOD', label: 'Ẩm thực' },
  { id: 'STUDENT', label: 'Học sinh - SV' },
  { id: 'PREMIUM', label: 'Đẳng cấp' },
  { id: 'PAYMENT', label: 'Thanh toán' },
];

export function PromotionsPage() {
  const [activeCategory, setActiveCategory] = useState('ALL');
  
  const filteredPromotions = activeCategory === 'ALL' 
    ? PROMOTIONS_DATA 
    : PROMOTIONS_DATA.filter(p => p.category === activeCategory);

  const handleCopyCode = (code) => {
    navigator.clipboard.writeText(code);
    alert('Đã sao chép mã khuyến mãi: ' + code);
  };

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-700">
      {/* Hero Section */}
      <section className="relative h-[320px] rounded-[40px] overflow-hidden group">
        <div className="absolute inset-0 bg-slate-900">
           <img 
            src="https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=1400&auto=format&fit=crop" 
            className="w-full h-full object-cover opacity-60 group-hover:scale-105 transition-transform duration-1000" 
            alt="Hero"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/60 to-transparent"></div>
        <div className="absolute inset-0 flex flex-col justify-center px-12 md:px-20 max-w-3xl">
           <span className="text-flame-500 font-black uppercase tracking-[0.3em] text-xs mb-4 animate-in fade-in slide-in-from-left-4 duration-500">Ưu đãi độc quyền</span>
           <h2 className="text-4xl md:text-6xl font-black text-white uppercase leading-tight tracking-tighter mb-6">Săn deal hời <br/> Chơi phim cực chất</h2>
           <p className="text-slate-300 text-lg font-medium leading-relaxed max-w-xl">Hàng ngàn mã giảm giá và chương trình ưu đãi mỗi ngày dành riêng cho fan của Flame Cinema.</p>
        </div>
      </section>

      {/* Categories Filter */}
      <div className="flex items-center gap-3 overflow-x-auto pb-4 no-scrollbar">
        {CATEGORIES.map(cat => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`px-8 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all whitespace-nowrap ${
              activeCategory === cat.id 
                ? 'bg-ink text-white shadow-xl shadow-slate-200' 
                : 'bg-white text-slate-500 border border-slate-100 hover:border-flame-200 hover:text-flame-700'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Grid Promotions */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
        {filteredPromotions.map((promo) => (
          <div key={promo.id} className="group flex flex-col bg-white rounded-[32px] border border-slate-100 shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 overflow-hidden">
            <div className="relative h-56 overflow-hidden">
               <img src={promo.image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt={promo.title} />
               <div className="absolute top-4 left-4">
                  <span className={`px-4 py-1.5 rounded-xl text-[10px] font-black text-white uppercase tracking-wider ${promo.color} shadow-lg shadow-black/10`}>
                    {CATEGORIES.find(c => c.id === promo.category)?.label}
                  </span>
               </div>
               <div className="absolute bottom-0 inset-x-0 h-1/2 bg-gradient-to-t from-black/80 to-transparent"></div>
               <div className="absolute bottom-4 left-4 right-4">
                  <p className="text-white/80 text-[10px] font-bold uppercase tracking-widest">Hạn dùng đến: {new Date(promo.expiryDate).toLocaleDateString('vi-VN')}</p>
               </div>
            </div>

            <div className="p-8 flex-1 flex flex-col space-y-4">
               <h3 className="text-xl font-black text-ink uppercase tracking-tight group-hover:text-flame-700 transition-colors line-clamp-2 min-h-[56px] leading-tight">
                 {promo.title}
               </h3>
               <p className="text-sm text-slate-500 font-medium leading-relaxed flex-1 line-clamp-3 italic">
                 "{promo.description}"
               </p>
               
               <div className="pt-4 flex items-center gap-3">
                  <div className="flex-1 h-12 bg-slate-50 rounded-xl border border-dashed border-slate-300 flex items-center justify-center px-4">
                     <span className="text-sm font-black text-slate-700 font-mono tracking-widest uppercase">{promo.code}</span>
                  </div>
                  <button 
                    onClick={() => handleCopyCode(promo.code)}
                    className="h-12 w-12 rounded-xl bg-slate-900 text-white flex items-center justify-center hover:bg-flame-700 active:scale-95 transition-all shadow-lg shadow-slate-200"
                    title="Sao chép mã"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"></path></svg>
                  </button>
               </div>
               
               <Button className="w-full h-12 rounded-xl uppercase tracking-widest font-black text-[10px]">Xem chi tiết</Button>
            </div>
          </div>
        ))}
      </div>

      {filteredPromotions.length === 0 && (
        <div className="py-20 text-center space-y-4">
           <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center text-slate-300 mx-auto">
              <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"></path></svg>
           </div>
           <div>
              <p className="text-lg font-bold text-ink">Chưa có ưu đãi mới</p>
              <p className="text-slate-400 text-sm italic">Quay lại sau để săn voucher nhé bạn ơi!</p>
           </div>
        </div>
      )}

      {/* Newsletter Section */}
      <section className="bg-ink rounded-[40px] p-10 md:p-16 text-center space-y-8 relative overflow-hidden">
         <div className="absolute top-0 right-0 w-64 h-64 bg-flame-600/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl"></div>
         <div className="absolute bottom-0 left-0 w-64 h-64 bg-ocean/10 rounded-full translate-y-1/2 -translate-x-1/2 blur-3xl"></div>
         
         <div className="relative z-10 space-y-4">
            <h3 className="text-3xl font-black text-white uppercase tracking-tight">Không bỏ lỡ bất kỳ ưu đãi nào?</h3>
            <p className="text-slate-400 max-w-xl mx-auto">Đăng ký nhận tin để là người đầu tiên nhận được các mã voucher độc quyền và lịch chiếu phim sớm nhất.</p>
         </div>
         
         <div className="relative z-10 max-w-lg mx-auto flex gap-3">
            <input type="email" placeholder="Email của bạn..." className="flex-1 h-14 rounded-2xl bg-white/5 border border-white/10 px-6 text-white focus:bg-white/10 outline-none transition-all" />
            <Button className="h-14 px-8 rounded-2xl">Đăng ký</Button>
         </div>
      </section>
    </div>
  );
}
