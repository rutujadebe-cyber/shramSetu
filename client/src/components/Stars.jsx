export default function Stars({ value = 0, count }) {
  if (!count) return <span className="text-xs text-slate-400">No ratings yet</span>;
  return (
    <span className="text-sm text-amber-500" title={`${value} out of 5`}>
      {'★'.repeat(Math.round(value))}{'☆'.repeat(5 - Math.round(value))}
      <span className="ml-1 text-xs text-slate-500">{value} ({count})</span>
    </span>
  );
}
