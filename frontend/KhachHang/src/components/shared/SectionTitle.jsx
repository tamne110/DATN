export function SectionTitle({ title, description }) {
  return (
    <div className="mb-5">
      <h2 className="text-3xl font-semibold text-ink">{title}</h2>
      {description && <p className="mt-2 text-sm text-slate-500">{description}</p>}
    </div>
  );
}
