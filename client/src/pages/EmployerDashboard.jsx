import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import Spinner from '../components/Spinner';
import Alert from '../components/Alert';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import { capitalize, date, rupees } from '../utils/format';

export default function EmployerDashboard() {
  const [jobs, setJobs] = useState(null);
  const [error, setError] = useState('');

  const load = () => api.get('/jobs/mine').then((r) => setJobs(r.items)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const closeJob = async (id) => {
    if (!window.confirm('Close this job? Pending applicants will be marked rejected.')) return;
    try {
      await api.patch(`/jobs/${id}/close`);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  if (!jobs) return error ? <Alert>{error}</Alert> : <Spinner />;

  const open = jobs.filter((j) => j.status === 'open').length;
  const pending = jobs.reduce((n, j) => n + (j.applicationCounts.applied || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">My job posts</h1>
        <Link to="/jobs/new" className="btn-primary">+ Post a job</Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Total jobs" value={jobs.length} />
        <Stat label="Open jobs" value={open} />
        <Stat label="Applications to review" value={pending} />
      </div>
      <Alert>{error}</Alert>
      {jobs.length === 0 ? (
        <EmptyState title="You haven't posted any jobs yet"><Link className="text-brand-600" to="/jobs/new">Post your first job</Link></EmptyState>
      ) : (
        <div className="space-y-3">
          {jobs.map((j) => (
            <div key={j._id} className="card flex flex-wrap items-center gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Link to={`/jobs/${j._id}`} className="font-semibold hover:text-brand-600">{j.title}</Link>
                  <StatusBadge status={j.status} />
                </div>
                <p className="text-sm text-slate-500">
                  {capitalize(j.skill)} · {j.city} · {rupees(j.wagePerDay)}/day · starts {date(j.startDate)}
                </p>
                <p className="mt-1 text-sm">
                  {j.selectedCount}/{j.workersNeeded} selected · {j.applicationCounts.applied || 0} new · {j.applicationCounts.completed || 0} completed
                </p>
              </div>
              <Link to={`/jobs/${j._id}/applicants`} className="btn-primary">Applicants</Link>
              {j.status !== 'closed' && <button type="button" className="btn-secondary" onClick={() => closeJob(j._id)}>Close</button>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="card">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="text-3xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
