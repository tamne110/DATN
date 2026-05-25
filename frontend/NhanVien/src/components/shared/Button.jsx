export function Button({ children, variant = 'primary', className = '', ...props }) {
  const variants = {
    primary: 'bg-staff-600 text-white hover:bg-staff-700',
    secondary: 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50',
    danger: 'bg-rose-600 text-white hover:bg-rose-700',
    ghost: 'bg-staff-50 text-staff-700 hover:bg-staff-100',
  };

  return <button className={`rounded-2xl px-4 py-2.5 text-sm font-semibold transition ${variants[variant]} ${className}`} {...props}>{children}</button>;
}
