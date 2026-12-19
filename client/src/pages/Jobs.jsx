import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/client';
import FilterBar from '../components/FilterBar';
import JobCard from '../components/JobCard';
import Spinner from '../components/Spinner';
import Alert from '../components/Alert';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import useDebounce from '../utils/useDebounce';

export default function Jobs() {
  const [params, setParams] = useSearchParams();
  const [filters, setFilters] = useState({ skill: params.get('skill') || '', city: '', q: '' });
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ key: null, items: [], pages: 0, total: 0, error: '' });
  const debounced = useDebounce(filters);

  const query = Object.fromEntries(Object.entries({ ...debounced, page }).filter(([, v]) => v));
  const key = JSON.stringify(query);
  const loading = result.key !== key;
  const data = result;
  const error = result.error;

  // New filters always start from page 1.
  const onFilterChange = (next) => {
    setFilters(next);
    setPage(1);
  };

  useEffect(() => {
    let cancelled = false;
    const params = JSON.parse(key);
    api.get('/jobs', { params })
      .then((res) => !cancelled && setResult({ ...res, key, error: '' }))
      .catch((err) => !cancelled && setResult({ key, items: [], pages: 0, total: 0, error: err.message }));
    setParams(params.skill ? { skill: params.skill } : {}, { replace: true });
    return () => { cancelled = true; };
  }, [key, setParams]);

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold">Open jobs</h1>
      <p className="mb-6 text-slate-600">{data.total} job{data.total === 1 ? '' : 's'} looking for workers</p>
      <FilterBar filters={filters} onChange={onFilterChange} showSearch />
      <Alert>{error}</Alert>
      {loading ? <Spinner /> : data.items.length === 0 ? (
        <EmptyState title="No jobs match these filters">Try another skill or city.</EmptyState>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.items.map((job) => <JobCard key={job._id} job={job} />)}
        </div>
      )}
      <Pagination page={page} pages={data.pages} onChange={setPage} />
    </div>
  );
}
