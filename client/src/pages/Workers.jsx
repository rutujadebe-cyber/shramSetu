import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import FilterBar from '../components/FilterBar';
import Spinner from '../components/Spinner';
import Alert from '../components/Alert';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import Stars from '../components/Stars';
import Pagination from '../components/Pagination';
import useDebounce from '../utils/useDebounce';
import { SKILL_ICONS } from '../utils/constants';
import { capitalize, rupees } from '../utils/format';

export default function Workers() {
  const [filters, setFilters] = useState({ skill: '', city: '', available: '' });
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ key: null });
  const debounced = useDebounce(filters);

  const key = JSON.stringify(Object.fromEntries(Object.entries({ ...debounced, page }).filter(([, v]) => v)));
  const data = result.key === key && !result.error ? result : null;
  const error = result.error;

  const onFilterChange = (next) => {
    setFilters(next);
    setPage(1);
  };

  useEffect(() => {
    let cancelled = false;
    api.get('/users/workers', { params: JSON.parse(key) })
      .then((r) => !cancelled && setResult({ ...r, key }))
      .catch((e) => !cancelled && setResult({ key, error: e.message }));
    return () => { cancelled = true; };
  }, [key]);

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Find skilled workers</h1>
      <FilterBar filters={filters} onChange={onFilterChange} showAvailable />
      <Alert>{error}</Alert>
      {error ? null : !data ? <Spinner /> : data.items.length === 0 ? <EmptyState title="No workers match these filters" /> : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.items.map((w) => (
            <Link key={w._id} to={`/workers/${w._id}`} className="card hover:border-brand-500">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">{w.name}</h3>
                <StatusBadge status={w.workerProfile.available ? 'available' : 'busy'} />
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {w.workerProfile.skills.map((s) => `${SKILL_ICONS[s]} ${capitalize(s)}`).join('  ')}
              </p>
              <p className="mt-1 text-sm text-slate-500">📍 {w.city} · {w.workerProfile.experienceYears} yrs · {rupees(w.workerProfile.dailyWage)}/day</p>
              <div className="mt-2"><Stars value={w.ratingAvg} count={w.ratingCount} /></div>
            </Link>
          ))}
        </div>
      )}
      {data && <Pagination page={page} pages={data.pages} onChange={setPage} />}
    </div>
  );
}
