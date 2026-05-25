import { useState } from 'react';
import { adminApi } from '../api/adminApi.js';
import { ComboForm } from '../components/forms/ComboForm.jsx';
import { Button } from '../components/shared/Button.jsx';
import { DataTable } from '../components/shared/DataTable.jsx';
import { LoadingState } from '../components/shared/LoadingState.jsx';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { resolveUrl, currency } from '../utils/format.js';

export function CombosPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCombo, setSelectedCombo] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [filters, setFilters] = useState({ category: '', status: '', keyword: '' });
  
  const { data, loading, refresh } = useAsyncData(() => adminApi.getCombos({ ...filters, limit: 100 }), [filters]);
  const combos = data?.items || [];

  const handleAddNew = () => {
    setSelectedCombo(null);
    setIsModalOpen(true);
  };

  const handleEdit = (combo) => {
    setSelectedCombo(combo);
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa sản phẩm này? Nếu đã có giao dịch, sản phẩm sẽ tự động chuyển sang trạng thái "Ngừng kinh doanh".')) return;
    try {
      await adminApi.deleteCombo(id);
      await refresh();
    } catch (err) {
      alert('Lỗi: ' + err.message);
    }
  };

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    try {
      if (selectedCombo) {
        await adminApi.updateCombo(selectedCombo.id, payload);
      } else {
        await adminApi.createCombo(payload);
      }
      setIsModalOpen(false);
      await refresh();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    { key: 'product', label: 'Tên Sản phẩm / Combo', render: (row) => (
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl overflow-hidden bg-slate-100 flex-shrink-0 shadow-sm border border-black/5">
          {row.imageUrl ? (
            <img src={resolveUrl(row.imageUrl)} className="w-full h-full object-cover" alt="" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-2xl">
               {row.category === 'drink' ? '🥤' : row.category === 'popcorn' ? '🍿' : '🎁'}
            </div>
          )}
        </div>
        <div>
          <p className="font-black text-ink uppercase tracking-tight text-sm line-clamp-1">{row.name}</p>
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-bold text-slate-400 font-mono tracking-tighter uppercase">{row.code}</span>
            {row.isCustom && <span className="text-[8px] font-black bg-flame-50 text-flame-600 px-1.5 py-0.5 rounded-md border border-flame-100 uppercase tracking-widest">Tùy chỉnh vị</span>}
          </div>
        </div>
      </div>
    ) },
    { key: 'category', label: 'Phân loại', render: (row) => (
      <div className="bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-100 inline-block">
         <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
           {row.category === 'combo' ? 'Combo tiết kiệm' : row.category === 'popcorn' ? 'Bắp rang bơ' : 'Nước giải khát'}
         </p>
      </div>
    ) },
    { key: 'price', label: 'Giá bán lẻ', render: (row) => (
      <p className="text-sm font-black text-flame-600 uppercase tracking-tighter">{currency(row.price)}</p>
    ) },
    { key: 'stock', label: 'Tồn kho', render: (row) => (
      <div className="flex items-center gap-2">
         <div className={`w-2 h-2 rounded-full ${row.stockQuantity > 50 ? 'bg-emerald-400' : row.stockQuantity > 0 ? 'bg-amber-400' : 'bg-rose-400'}`}></div>
         <p className="text-sm font-bold text-slate-600">{row.stockQuantity || 0}</p>
      </div>
    ) },
    { key: 'status', label: 'Trạng thái', render: (row) => (
      <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${row.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-slate-100 text-slate-500 border border-slate-200'}`}>
        {row.status === 'ACTIVE' ? 'Kinh doanh' : 'Ngừng bán'}
      </span>
    ) },
    { key: 'action', label: 'Quản trị', render: (row) => (
      <div className="flex gap-2">
        <button onClick={() => handleEdit(row)} className="p-2 rounded-xl bg-slate-50 text-slate-400 hover:bg-flame-50 hover:text-flame-600 transition shadow-sm">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
        </button>
        <button onClick={() => handleDelete(row.id)} className="p-2 rounded-xl bg-slate-50 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition shadow-sm">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
        </button>
      </div>
    ) },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-3xl font-black text-ink uppercase tracking-tight">Quản lý Bắp Nước & Combo</h2>
          <p className="text-sm font-medium text-slate-500 italic">Thiết lập các sản phẩm ăn uống, combo khuyến mãi và kiểm soát tồn kho tại rạp.</p>
        </div>
        <Button onClick={handleAddNew} className="!rounded-2xl px-8 font-black uppercase tracking-widest shadow-xl shadow-flame-100 py-4 active:scale-95 transition-transform">
          Thêm sản phẩm mới
        </Button>
      </div>

      {/* Stats Summary mini panels */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
         {[
           { label: 'Tổng sản phẩm', value: combos.length, color: 'text-ink', icon: '📦' },
           { label: 'Combo quà tặng', value: combos.filter(c => c.category === 'combo').length, color: 'text-flame-600', icon: '🎁' },
           { label: 'Hết hàng (Hết sạch)', value: combos.filter(c => c.stockQuantity <= 0).length, color: 'text-rose-500', icon: '⚠️' },
           { label: 'Kinh doanh', value: combos.filter(c => c.status === 'ACTIVE').length, color: 'text-emerald-500', icon: '⚡' },
         ].map((stat, i) => (
           <div key={i} className="panel p-6 bg-white border border-slate-100 flex items-center justify-between shadow-sm rounded-3xl">
              <div>
                 <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest block mb-1">{stat.label}</p>
                 <p className={`text-2xl font-black ${stat.color}`}>{stat.value}</p>
              </div>
              <span className="text-2xl opacity-60">{stat.icon}</span>
           </div>
         ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 p-6 bg-slate-50/50 rounded-[32px] border border-slate-100 backdrop-blur-md">
         <div className="flex-1 min-w-[200px] relative">
            <input 
              type="text" 
              placeholder="Tìm theo tên hoặc mã sản phẩm..." 
              value={filters.keyword}
              onChange={(e) => setFilters(prev => ({ ...prev, keyword: e.target.value }))}
              className="w-full h-12 bg-white rounded-xl border border-slate-200 px-10 text-sm font-bold focus:ring-2 focus:ring-flame-500 outline-none"
            />
            <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
         </div>
         <select 
            value={filters.category} 
            onChange={(e) => setFilters(prev => ({ ...prev, category: e.target.value }))}
            className="h-12 bg-white rounded-xl border border-slate-200 px-4 text-xs font-black uppercase outline-none focus:ring-2 focus:ring-flame-500 cursor-pointer"
         >
            <option value="">Tất cả phân loại</option>
            <option value="combo">Combo Tiết Kiệm</option>
            <option value="popcorn">Bắp Rang Bơ</option>
            <option value="drink">Nước Giải Khát</option>
         </select>
         <select 
            value={filters.status} 
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
            className="h-12 bg-white rounded-xl border border-slate-200 px-4 text-xs font-black uppercase outline-none focus:ring-2 focus:ring-flame-500 cursor-pointer"
         >
            <option value="">Tất cả trạng thái</option>
            <option value="ACTIVE">Đang kinh doanh</option>
            <option value="INACTIVE">Ngừng bán</option>
         </select>
         <button onClick={() => setFilters({ category: '', status: '', keyword: '' })} className="h-12 px-5 text-slate-400 hover:text-flame-600 text-[10px] font-black uppercase tracking-widest transition-colors">Đặt lại bộ lọc</button>
      </div>

      <div>
        {loading ? (
          <LoadingState />
        ) : (
          <div className="panel p-0 overflow-hidden border-none shadow-2xl bg-white/80 backdrop-blur-md rounded-[40px]">
            <DataTable 
              columns={columns} 
              rows={combos} 
              emptyTitle="Danh sách trống" 
              emptyDescription="Bắp đầu thêm bắp nước hoặc combo quà tặng đầu tiên của bạn." 
            />
          </div>
        )}
      </div>

      {/* Modal Form */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
          <div className="panel w-full max-w-2xl max-h-[90vh] overflow-y-auto p-10 rounded-[48px] relative z-10 border-none shadow-[0_40px_100px_rgba(0,0,0,0.3)] animate-in zoom-in-95 duration-300 custom-scrollbar bg-white">
             <div className="flex items-center justify-between mb-10">
                <div>
                   <p className="text-[10px] font-black uppercase tracking-[0.4em] text-flame-600 block mb-1">Thiết lập sản phẩm</p>
                   <h2 className="text-3xl font-black text-ink tracking-tighter uppercase">{selectedCombo ? 'Cập nhật sản phẩm' : 'Thêm sản phẩm mới'}</h2>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition flex items-center justify-center">
                   <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
             </div>
             <ComboForm initialValues={selectedCombo} onSubmit={handleSubmit} submitting={submitting} />
          </div>
        </div>
      )}
    </div>
  );
}
