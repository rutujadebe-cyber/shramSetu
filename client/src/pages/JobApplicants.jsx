import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/client';
import Spinner from '../components/Spinner';
import Alert from '../components/Alert';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import Stars from '../components/Stars';
import RatingForm from '../components/RatingForm';
import { capitalize, rupees } from '../utils/format';

export default function JobApplicants() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(
    () => api.get(`/jobs/${id}/applications`).then(setData).catch((e) => setError(e.message)),
    [id]
  );
  useEffect(() => { load(); }, [load]);

  const act = async (appId, request) => {
    setBusyId(appId);
    setError('');
    try {
      await request();
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  };

  if (!data) return error ? <Alert>{error}</Alert> : <Spinner />;
  const { job, items } = data;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/employer" className="text-sm text-brand-600">← Back to my jobs</Link>
        <h1 className="mt-2 text-2xl font-bold">{job.title}</h1>
        <p className="text-slate-600">
          {job.selectedCount}/{job.workersNeeded} selected · {rupees(job.wagePerDay)}/day × {job.durationDays} days <StatusBadge status={job.status} />
        </p>
      </div>
      <Alert>{error}</Alert>
      {items.length === 0 ? <EmptyState title="No applications yet">Workers who apply will show up here.</EmptyState> : (
        <div className="space-y-3">
          {items.map((a) => {
            const w = a.worker;
            const busy = busyId === a._id;
            return (
              <div key={a._id} className="card">
                <div className="flex flex-wrap items-start gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Link to={`/workers/${w._id}`} className="font-semibold hover:text-brand-600">{w.name}</Link>
                      <StatusBadge status={a.status} />
                    </div>
                    <p className="text-sm text-slate-500">
                      {w.workerProfile?.skills.map(capitalize).join(', ')} · {w.workerProfile?.experienceYears} yrs · expects {rupees(w.workerProfile?.dailyWage)}/day · {w.city}
                    </p>
                    <Stars value={w.ratingAvg} count={w.ratingCount} />
                    {a.message && <p className="mt-2 text-sm italic text-slate-600">"{a.message}"</p>}
                    {['selected', 'completed'].includes(a.status) && <p className="mt-2 text-sm">📞 {w.phone}</p>}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {a.status === 'applied' && (
                      <>
                        <button type="button" className="btn-success" disabled={busy || job.status !== 'open'} onClick={() => act(a._id, () => api.patch(`/applications/${a._id}/status`, { status: 'selected' }))}>Select</button>
                        <button type="button" className="btn-secondary" disabled={busy} onClick={() => act(a._id, () => api.patch(`/applications/${a._id}/status`, { status: 'rejected' }))}>Reject</button>
                      </>
                    )}
                    {a.status === 'selected' && (
                      <button type="button" className="btn-primary" disabled={busy} onClick={() => act(a._id, () => api.patch(`/applications/${a._id}/complete`))}>Mark work complete</button>
                    )}
                  </div>
                </div>

                {a.status === 'completed' && (
                  <div className="mt-3 border-t border-slate-100 pt-3 text-sm">
                    <p>
                      Wage due {rupees(a.payment?.amountDue)} · worker says: <StatusBadge status={a.payment?.status} label={a.payment?.status === 'pending' ? 'awaiting confirmation' : a.payment?.status} />
                    </p>
                    {a.payment?.status === 'disputed' && a.payment.note && <p className="mt-1 text-red-700">Dispute: {a.payment.note}</p>}
                    {a.ratingByEmployer
                      ? <p className="mt-2 text-slate-500">You rated {a.ratingByEmployer.score}★</p>
                      : <RatingForm applicationId={a._id} who={w.name} onDone={load} />}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
