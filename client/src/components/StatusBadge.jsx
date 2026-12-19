const colors = {
  open: 'bg-emerald-100 text-emerald-700',
  filled: 'bg-amber-100 text-amber-700',
  closed: 'bg-slate-200 text-slate-600',
  applied: 'bg-brand-100 text-brand-700',
  selected: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-red-100 text-red-700',
  withdrawn: 'bg-slate-200 text-slate-600',
  completed: 'bg-violet-100 text-violet-700',
  pending: 'bg-amber-100 text-amber-700',
  paid: 'bg-emerald-100 text-emerald-700',
  disputed: 'bg-red-100 text-red-700',
  available: 'bg-emerald-100 text-emerald-700',
  busy: 'bg-slate-200 text-slate-600',
};

export default function StatusBadge({ status, label }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${colors[status] || 'bg-slate-100'}`}>
      {label || status}
    </span>
  );
}
