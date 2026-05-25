import { currency } from '../../utils/format.js';
import { useState } from 'react';

const CATEGORIES = [
  { id: 'combo', label: 'Combo Tiết Kiệm', icon: '🎁' },
  { id: 'popcorn', label: 'Bắp Rang Bơ', icon: '🍿' },
  { id: 'drink', label: 'Nước Giải Khát', icon: '🥤' },
];

const FLAVORS = ['Truyền thống', 'Phô mai', 'Socola', 'Matcha'];
const DRINK_TYPES = ['Coca Cola', 'Pepsi', 'Sprite'];



import { useAsyncData } from '../../hooks/useAsyncData.js';
import { customerApi } from '../../api/customerApi.js';

export function ComboPicker({ selectedCombos, setSelectedCombos }) {
  const comboState = useAsyncData(() => customerApi.getCombos(), []);
  const [activeTab, setActiveTab] = useState('combo');

  const updateQuantity = (combo, delta, customizations = {}) => {
    const existing = selectedCombos.find(item => item.comboId === combo.comboId);
    
    if (existing) {
       const newQty = existing.quantity + delta;
       if (newQty <= 0) {
          setSelectedCombos(selectedCombos.filter(item => item.comboId !== combo.comboId));
       } else {
          setSelectedCombos(selectedCombos.map(item => 
            item.comboId === combo.comboId ? { ...item, quantity: newQty, ...customizations } : item
          ));
       }
    } else if (delta > 0) {
       // Mặc định cho combo tùy chỉnh
       const defaultCustom = combo.isCustom ? { 
         flavor: FLAVORS[0], 
         drinkType: DRINK_TYPES[0] 
       } : {};
       setSelectedCombos([...selectedCombos, { ...combo, ...defaultCustom, ...customizations, quantity: 1 }]);
    }
  };

  const updateCustomization = (comboId, field, value) => {
    setSelectedCombos(selectedCombos.map(item => 
      item.comboId === comboId ? { ...item, [field]: value } : item
    ));
  };

  const comboOptions = comboState.data || [];
  const filteredOptions = comboOptions.filter(opt => opt.category === activeTab);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Category Tabs */}
      <div className="flex p-1.5 bg-slate-100 rounded-2xl md:max-w-md mx-auto">
         {CATEGORIES.map(cat => (
           <button
            key={cat.id}
            type="button"
            onClick={() => setActiveTab(cat.id)}
            className={`flex-1 flex flex-col items-center py-3 rounded-xl transition-all ${activeTab === cat.id ? 'bg-white text-flame-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
           >
              <span className="text-xl mb-1">{cat.icon}</span>
              <span className="text-[10px] font-black uppercase tracking-widest">{cat.label}</span>
           </button>
         ))}
      </div>

      {/* Product List */}
      <div className="grid md:grid-cols-2 gap-6">
        {filteredOptions.map((item) => {
          const selected = selectedCombos.find(c => c.comboId === item.comboId);
          return (
            <div key={item.comboId} className={`p-6 rounded-[40px] border-2 transition-all flex flex-col gap-4 ${selected ? 'border-flame-500 bg-flame-50/20' : 'border-slate-50 bg-white shadow-sm'}`}>
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                   <p className="font-black text-ink uppercase text-sm tracking-tight">{item.name}</p>
                   <p className="text-xs font-bold text-flame-600">{currency(item.price)}</p>
                   {item.desc && <p className="text-[10px] text-slate-400 font-bold italic tracking-tight">{item.desc}</p>}
                </div>

                <div className="flex items-center gap-3 bg-white rounded-2xl p-1.5 border border-slate-100 shadow-sm">
                   <button type="button" onClick={() => updateQuantity(item, -1)} className="w-8 h-8 rounded-xl bg-slate-50 text-slate-400 flex items-center justify-center hover:bg-slate-100 transition-colors">–</button>
                   <span className="min-w-6 text-center font-black text-ink text-sm">{selected?.quantity || 0}</span>
                   <button type="button" onClick={() => updateQuantity(item, 1)} className="w-8 h-8 rounded-xl bg-flame-500 text-white flex items-center justify-center hover:bg-flame-600 shadow-lg shadow-flame-100 transition-colors">+</button>
                </div>
              </div>

              {/* Customization logic for Combos */}
              {item.isCustom && selected && (
                <div className="pt-4 border-t border-dashed border-slate-200 grid grid-cols-2 gap-3">
                   <div className="space-y-2">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Vị bắp</p>
                      <select 
                        value={selected.flavor} 
                        onChange={(e) => updateCustomization(item.comboId, 'flavor', e.target.value)}
                        className="w-full h-10 rounded-xl bg-white border border-slate-100 text-[11px] font-bold px-3 focus:ring-2 focus:ring-flame-500 outline-none"
                      >
                         {FLAVORS.map(f => <option key={f} value={f}>{f}</option>)}
                      </select>
                   </div>
                   <div className="space-y-2">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Loại nước</p>
                      <select 
                        value={selected.drinkType} 
                        onChange={(e) => updateCustomization(item.comboId, 'drinkType', e.target.value)}
                        className="w-full h-10 rounded-xl bg-white border border-slate-100 text-[11px] font-bold px-3 focus:ring-2 focus:ring-flame-500 outline-none"
                      >
                         {DRINK_TYPES.map(d => <option key={d} value={d}>{d}</option>)}
                      </select>
                   </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Selected Sumary Mini */}
      {selectedCombos.length > 0 && (
        <div className="bg-slate-900 rounded-[40px] p-8 text-white space-y-6 shadow-2xl relative overflow-hidden">
           <div className="absolute top-0 right-0 w-32 h-32 bg-flame-600/20 blur-3xl rounded-full"></div>
           <div className="flex items-center gap-3 pb-4 border-b border-white/10 relative z-10">
              <span className="text-2xl">🛒</span>
              <div>
                <p className="text-xs font-black uppercase tracking-widest">Danh sách món ăn</p>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight italic">Tự chọn hương vị và loại nước bên trên</p>
              </div>
           </div>
           <div className="flex flex-wrap gap-4 relative z-10">
              {selectedCombos.map(c => (
                <div key={c.comboId} className="bg-white/10 px-4 py-3 rounded-2xl border border-white/10 flex flex-col gap-1 min-w-[140px]">
                   <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-black uppercase tracking-tight line-clamp-1">{c.name}</span>
                      <span className="text-[10px] font-black bg-flame-600 px-2 py-0.5 rounded-lg">x{c.quantity}</span>
                   </div>
                   {c.isCustom && (
                     <p className="text-[9px] text-flame-400 font-black uppercase tracking-widest leading-none">
                       {c.flavor} • {c.drinkType}
                     </p>
                   )}
                </div>
              ))}
           </div>
        </div>
      )}
    </div>
  );
}

