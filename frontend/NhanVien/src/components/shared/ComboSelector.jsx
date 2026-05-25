import { currency, resolveUrl } from '../../utils/format.js';
import { useState, useMemo } from 'react';
import { useAsyncData } from '../../hooks/useAsyncData.js';
import { staffApi } from '../../api/staffApi.js';
import { LoadingState } from './LoadingState.jsx';

const CATEGORIES = [
  { id: 'combo', label: 'Combo Tiết Kiệm', icon: '🎁' },
  { id: 'popcorn', label: 'Bắp Rang Bơ', icon: '🍿' },
  { id: 'drink', label: 'Nước Giải Khát', icon: '🥤' },
];

const FLAVORS = ['Truyền thống', 'Phô mai', 'Socola', 'Matcha'];
const DRINK_TYPES = ['Coca Cola', 'Pepsi', 'Sprite'];

export function ComboSelector({ selectedCombos, setSelectedCombos }) {
  const comboState = useAsyncData(() => staffApi.getCombos(), []);
  const [activeTab, setActiveTab] = useState('combo');

  const updateQuantity = (combo, delta, customizations = {}) => {
    const existing = selectedCombos.find(item => item.comboId === combo.id);
    
    if (existing) {
       const newQty = existing.quantity + delta;
       if (newQty <= 0) {
          setSelectedCombos(selectedCombos.filter(item => item.comboId !== combo.id));
       } else {
          setSelectedCombos(selectedCombos.map(item => 
            item.comboId === combo.id ? { ...item, quantity: newQty, ...customizations } : item
          ));
       }
    } else if (delta > 0) {
       const defaultCustom = combo.isCustom ? { 
         flavor: FLAVORS[0], 
         drinkType: DRINK_TYPES[0] 
       } : {};
       setSelectedCombos([...selectedCombos, { 
         comboId: combo.id, 
         name: combo.name, 
         price: combo.price, 
         isCustom: combo.isCustom,
         ...defaultCustom, 
         ...customizations, 
         quantity: 1 
       }]);
    }
  };

  const updateCustomization = (comboId, field, value) => {
    setSelectedCombos(selectedCombos.map(item => 
      item.comboId === comboId ? { ...item, [field]: value } : item
    ));
  };

  const comboOptions = comboState.data || [];
  const filteredOptions = comboOptions.filter(opt => opt.category === activeTab);

  if (comboState.loading) return <LoadingState />;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Category Tabs */}
      <div className="flex p-1 bg-slate-100 rounded-2xl border border-slate-200">
         {CATEGORIES.map(cat => (
           <button
            key={cat.id}
            type="button"
            onClick={() => setActiveTab(cat.id)}
            className={`flex-1 flex flex-col items-center py-2 rounded-xl transition-all ${activeTab === cat.id ? 'bg-staff-500 text-white shadow-lg' : 'text-slate-500 hover:text-slate-900 hover:bg-white/50'}`}
           >
              <span className="text-lg mb-0.5">{cat.icon}</span>
              <span className="text-[9px] font-black uppercase tracking-tight">{cat.label}</span>
           </button>
         ))}
      </div>

      {/* Product List */}
      <div className="grid gap-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
        {filteredOptions.map((item) => {
          const selected = selectedCombos.find(c => c.comboId === item.id);
          return (
            <div key={item.id} className={`p-4 rounded-3xl border-2 transition-all flex flex-col gap-3 ${selected ? 'border-staff-500 bg-staff-500/5' : 'border-slate-100 bg-slate-50 hover:border-slate-200 shadow-sm'}`}>
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                   <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center text-xl shadow-inner border border-slate-100">
                      {CATEGORIES.find(c => c.id === item.category)?.icon || '🎁'}
                   </div>
                   <div className="space-y-0.5 min-w-0">
                      <p className="font-black text-slate-800 uppercase text-xs tracking-tight truncate">{item.name}</p>
                      <p className="text-xs font-bold text-staff-600">{currency(item.price)}</p>
                   </div>
                </div>

                <div className="flex items-center gap-2 bg-slate-100 rounded-xl p-1 border border-slate-200">
                   <button type="button" onClick={() => updateQuantity(item, -1)} className="w-7 h-7 rounded-lg bg-white text-slate-400 flex items-center justify-center hover:bg-slate-200 hover:text-slate-600 transition-colors shadow-sm">–</button>
                   <span className="min-w-5 text-center font-black text-slate-900 text-xs">{selected?.quantity || 0}</span>
                   <button type="button" onClick={() => updateQuantity(item, 1)} className="w-7 h-7 rounded-lg bg-staff-500 text-white flex items-center justify-center hover:bg-staff-600 shadow-lg shadow-staff-500/20 transition-colors">+</button>
                </div>
              </div>

              {/* Customization logic for Combos */}
              {item.isCustom && selected && (
                <div className="pt-3 border-t border-dashed border-slate-200 grid grid-cols-2 gap-3">
                   <div className="space-y-1.5">
                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest pl-1">Vị bắp</p>
                      <select 
                        value={selected.flavor} 
                        onChange={(e) => updateCustomization(item.id, 'flavor', e.target.value)}
                        className="w-full h-8 rounded-lg bg-white border border-slate-200 text-[10px] font-bold px-2 text-slate-900 outline-none focus:border-staff-500 transition-colors"
                      >
                         {FLAVORS.map(f => <option key={f} value={f}>{f}</option>)}
                      </select>
                   </div>
                   <div className="space-y-1.5">
                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest pl-1">Loại nước</p>
                      <select 
                        value={selected.drinkType} 
                        onChange={(e) => updateCustomization(item.id, 'drinkType', e.target.value)}
                        className="w-full h-8 rounded-lg bg-white border border-slate-200 text-[10px] font-bold px-2 text-slate-900 outline-none focus:border-staff-500 transition-colors"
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
        <div className="bg-white rounded-[32px] p-5 text-slate-900 shadow-2xl relative overflow-hidden group border border-slate-200">
           <div className="absolute top-0 right-0 w-24 h-24 bg-slate-900/5 blur-2xl rounded-full translate-x-1/2 -translate-y-1/2 group-hover:scale-150 transition-transform duration-700"></div>
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100 relative z-10">
               <span className="text-xl">🛒</span>
               <div>
                 <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Đã chọn ({selectedCombos.reduce((a,b)=>a+b.quantity,0)})</p>
                 <p className="text-[8px] text-staff-600 font-bold uppercase tracking-tight italic">Tự chọn vị bắp/nước bên trên</p>
               </div>
            </div>
           <div className="mt-4 flex flex-wrap gap-2 relative z-10">
              {selectedCombos.map(c => (
                <div key={c.comboId} className="bg-slate-50 px-3 py-2 rounded-xl border border-slate-100 flex flex-col gap-0.5 min-w-[100px]">
                   <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-black uppercase tracking-tight truncate max-w-[80px] text-slate-900">{c.name}</span>
                      <span className="text-[9px] font-black bg-staff-500 text-white px-1.5 py-0.5 rounded-md">x{c.quantity}</span>
                   </div>
                </div>
              ))}
           </div>
        </div>
      )}
    </div>
  );
}
