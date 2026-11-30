export default function Alert({ type = 'error', children }) {
  const styles = type === 'success' ? 'text-emerald-700 bg-emerald-50' : 'text-rose-600 bg-rose-50';
  return <div className={`rounded-xl px-4 py-2.5 text-sm ${styles}`}>{children}</div>;
}