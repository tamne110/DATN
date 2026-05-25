export function StatCard({ label, value, tone = 'brand', helper }) {
  const tones = {
    brand: 'from-flame-600 to-flame-500 text-white',
    accent: 'from-ocean to-cyan-700 text-white',
    light: 'bg-white text-ink border-2 border-slate-100',
  };

  return (
    <div className={`rounded-3xl bg-gradient-to-br p-5 shadow-glow ${tones[tone]}`}>
      <p className="text-xs uppercase tracking-[0.2em] opacity-70">{label}</p>
      <p className="mt-3 text-3xl font-semibold">{value}</p>
      {helper && <p className="mt-2 text-sm opacity-80">{helper}</p>}
    </div>
  );
}
