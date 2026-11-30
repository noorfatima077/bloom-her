export default function Spinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-muted">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-200 border-t-violet-500" />
      <p className="text-sm">{label}</p>
    </div>
  );
}