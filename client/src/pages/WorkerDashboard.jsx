import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';
import Alert from '../components/Alert';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import Stars from '../components/Stars';
import RatingForm from '../components/RatingForm';
import { date, rupees } from '../utils/format';

export default function WorkerDashboard() {
  const { user, setUser } = useAuth();
  const [apps, setApps] = useState(null);
  const [error, setError] = useState('');
  const [disputeFor, setDisputeFor] = useState(null);
  const [note, setNote] = useState('');

  const load = () => api.get('/applications/mine').then((r) => setApps(r.items)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const run = async (request) => {
    setError('');
    try {
      await request();
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  const toggleAvailable = () => run(async () => {
    const res = await api.patch('/users/me', { workerProfile: { available: !user.workerProfile.available } });
    setUser(res.user);
  });

  const confirmPayment = (id, status) => run(async () => {
    await api.patch(`/applications/${id}/payment`, { status, note: status === 'disputed' ? note : undefined });
    setDisputeFor(null);
    setNote('');
  });

  if (!apps) return error ? <Alert>{error}</Alert> : <Spinner />;

  const available = user.workerProfile?.available;
  const earned = apps.filter((a) => a.payment?.status === 'paid').reduce((n, a) => n + a.payment.amountDue, 0);

  return (
    <div className="space-y-6">
      <div className="card flex flex-wrap items-center gap-4">
        <div className="flex-1">
          <h1 className="text-2xl font-bold">Namaste, {user.name.split(' ')[0]} 👋</h1>
          <Stars value={user.ratingAvg} count={user.ratingCount} />
          <p className="mt-1 text-sm text-slate-600">Confirmed earnings on ShramSetu: <strong>{rupees(earned)}</strong></p>
        </div>
        <button type="button" onClick={toggleAvailable} className={available ? 'btn-success' : 'btn-secondary'}>
          {available ? '● Available for work' : '○ Not available'}
        </button>
        <Link to="/jobs" className="btn-primary">Find jobs</Link>
      </div>

      <Alert>{error}</Alert>
      <h2 className="text-lg font-semibold">My applications</h2>
      {apps.length === 0 ? (
        <EmptyState title="No applications yet"><Link to="/jobs" className="text-brand-600">Browse open jobs</Link></EmptyState>
      ) : (
        <div className="space-y-3">
          {apps.map((a) => (
            <div key={a._id} className="card">
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Link to={`/jobs/${a.job?._id}`} className="font-semibold hover:text-brand-600">{a.job?.title || 'Job removed'}</Link>
                    <StatusBadge status={a.status} />
                  </div>
                  <p className="text-sm text-slate-500">
                    {a.employer?.organization || a.employer?.name} · {a.job?.city} · {rupees(a.job?.wagePerDay)}/day · starts {date(a.job?.startDate)}
                  </p>
                  {a.employer?.phone && <p className="mt-1 text-sm">📞 Contact employer: {a.employer.phone}</p>}
                </div>
                {a.status === 'applied' && (
                  <button type="button" className="btn-secondary" onClick={() => run(() => api.patch(`/applications/${a._id}/withdraw`))}>Withdraw</button>
                )}
              </div>

              {a.status === 'completed' && (
                <div className="mt-3 border-t border-slate-100 pt-3 text-sm">
                  <p>Wage due: <strong>{rupees(a.payment?.amountDue)}</strong> · <StatusBadge status={a.payment?.status} /></p>
                  {a.payment?.status === 'pending' && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      <span className="self-center text-slate-600">Did you receive your full wage?</span>
                      <button type="button" className="btn-success" onClick={() => confirmPayment(a._id, 'paid')}>Yes, I was paid</button>
                      <button type="button" className="btn-danger" onClick={() => setDisputeFor(a._id)}>No, raise dispute</button>
                    </div>
                  )}
                  {disputeFor === a._id && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      <input className="input flex-1" maxLength={300} placeholder="What happened? e.g. paid only ₹1200 of ₹2400" value={note} onChange={(e) => setNote(e.target.value)} />
                      <button type="button" className="btn-danger" onClick={() => confirmPayment(a._id, 'disputed')}>Submit dispute</button>
                    </div>
                  )}
                  {a.payment?.status !== 'pending' && (a.ratingByWorker
                    ? <p className="mt-2 text-slate-500">You rated this employer {a.ratingByWorker.score}★</p>
                    : <RatingForm applicationId={a._id} who="the employer" onDone={load} />)}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
