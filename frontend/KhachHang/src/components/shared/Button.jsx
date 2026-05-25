export function Button({ children, variant = 'primary', className = '', ...props }) {
  const variants = {
    primary: 'bg-flame-600 text-white hover:bg-flame-700',
    secondary: 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50',
    ghost: 'bg-flame-50 text-flame-700 hover:bg-flame-100',
    dark: 'bg-ink text-white hover:bg-slate-800',
  };

  return <button className={`rounded-2xl px-4 py-2.5 text-sm font-semibold transition ${variants[variant]} ${className}`} {...props}>{children}</button>;
}
