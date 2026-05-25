const fs = require('fs');

try {
  let api = fs.readFileSync('frontend/KhachHang/src/api/customerApi.js', 'utf8');
  api = api.replace(/getMovieById:\s*\(movieId\)\s*=>\s*request\(`\/customer\/movies\/\$\{movieId\}`\),/, `getMovieById: (movieId) => request(\`/customer/movies/\${movieId}\`),
  getCombos: () => request('/customer/combos'),`);
  fs.writeFileSync('frontend/KhachHang/src/api/customerApi.js', api);
  console.log('Patched customerApi.js');

  let comboPicker = fs.readFileSync('frontend/KhachHang/src/components/booking/ComboPicker.jsx', 'utf8');
  
  // Remove comboOptions hardcoded array completely
  comboPicker = comboPicker.replace(/export const comboOptions = \[[\s\S]*?\];/m, '');
  
  comboPicker = comboPicker.replace(/export function ComboPicker\(\{ selectedCombos, setSelectedCombos \}\) \{/, `import { useAsyncData } from '../../hooks/useAsyncData.js';
import { customerApi } from '../../api/customerApi.js';

export function ComboPicker({ selectedCombos, setSelectedCombos }) {
  const comboState = useAsyncData(() => customerApi.getCombos(), []);`);
  
  comboPicker = comboPicker.replace(/const filteredOptions = comboOptions\.filter/, `const comboOptions = comboState.data || [];
  const filteredOptions = comboOptions.filter`);
  fs.writeFileSync('frontend/KhachHang/src/components/booking/ComboPicker.jsx', comboPicker);
  console.log('Patched ComboPicker.jsx');

  let booking = fs.readFileSync('frontend/KhachHang/src/pages/BookingPage.jsx', 'utf8');
  booking = booking.replace(/const isSelected = offset === 0;\s*\/\/\s*Mocking selection logic/, `const isSelected = offset === selectedDateOffset; `);
  
  booking = booking.replace(/const \[selectedScheduleId, setSelectedScheduleId\] = useState\(searchParams.get\('scheduleId'\) \|\| ''\);/, `const [selectedScheduleId, setSelectedScheduleId] = useState(searchParams.get('scheduleId') || '');
  const [selectedDateOffset, setSelectedDateOffset] = useState(0);`);
  
  booking = booking.replace(/return customerApi\.getSchedules\(\{ movieId: selectedMovieId, cinemaId: selectedCinemaId \}\);/, `
        const dateObj = new Date();
        dateObj.setDate(dateObj.getDate() + selectedDateOffset);
        const yyyy = dateObj.getFullYear();
        const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
        const dd = String(dateObj.getDate()).padStart(2, '0');
        return customerApi.getSchedules({ movieId: selectedMovieId, cinemaId: selectedCinemaId, date: \`\${yyyy}-\${mm}-\${dd}\` });`);
  
  // Add onClick to offset map
  booking = booking.replace(/<button\s*key=\{offset\}\s*className={`flex-none/, `<button
                          key={offset}
                          onClick={() => { setSelectedDateOffset(offset); setSelectedScheduleId(''); }}
                          className={\`flex-none`);
                          
  booking = booking.replace(/,\n\s*\[selectedMovieId, selectedCinemaId, selectedScheduleId\]/, `,
    [selectedMovieId, selectedCinemaId, selectedScheduleId, selectedDateOffset]`);
  fs.writeFileSync('frontend/KhachHang/src/pages/BookingPage.jsx', booking);
  console.log('Patched BookingPage.jsx');
  
} catch(err) {
  console.error(err);
}
