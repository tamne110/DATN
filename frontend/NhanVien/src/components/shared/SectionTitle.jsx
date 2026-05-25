export function SectionTitle({ title, description }) {
  return (
    <div className="mb-5">
      <h3 className="text-2xl font-semibold text-ink">{title}</h3>
      {description && <p className="mt-2 text-sm text-slate-500">{description}</p>}
    </div>
  );
}
