export default function StatCard({ icon: Icon, label, value, hint, negative }) {
  return (
    <div className="neu p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">{label}</p>
        <div className="neu-icon" style={{ width: '2.25rem', height: '2.25rem' }}>
          <Icon size={18} />
        </div>
      </div>
      <p className={`text-2xl font-semibold mt-3 ${negative ? 'text-rose-600' : ''}`}>{value}</p>
      {hint && <p className="text-xs text-muted mt-1">{hint}</p>}
    </div>
  );
}