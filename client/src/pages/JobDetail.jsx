import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';
import Alert from '../components/Alert';
import StatusBadge from '../components/StatusBadge';
import Stars from '../components/Stars';
import { SKILL_ICONS } from '../utils/constants';
import { capitalize, date, rupees } from '../utils/format';

export default function JobDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [job, setJob] = useState(null);
  const [myApp, setMyApp] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get(`/jobs/${id}`)
      .then((res) => { setJob(res.job); setMyApp(res.myApplication); })
      .catch((err) => setError(err.message));
  }, [id]);

  const apply = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await api.post(`/jobs/${id}/apply`, { message });
      setMyApp(res.application);
      setNotice('Application sent! You can track it on your dashboard.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (!job) return error ? <Alert>{error}</Alert> : <Spinner />;

  const isOwner = user && job.employer?._id === user._id;
  const total = job.wagePerDay * job.durationDays;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <article className="card lg:col-span-2">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-2xl font-bold">{job.title}</h1>
          <StatusBadge status={job.status} />
        </div>
        <p className="mt-1 text-slate-500">{SKILL_ICONS[job.skill]} {capitalize(job.skill)} · 📍 {job.city}{job.pincode && ` ${job.pincode}`}</p>
        <p className="mt-6 whitespace-pre-line text-slate-700">{job.description}</p>
        {job.address && <p className="mt-4 text-sm text-slate-600">Site: {job.address}</p>}

        <dl className="mt-6 grid grid-cols-2 gap-4 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-4">
          <div><dt className="text-slate-500">Wage</dt><dd className="font-semibold text-emerald-700">{rupees(job.wagePerDay)}/day</dd></div>
          <div><dt className="text-slate-500">Duration</dt><dd className="font-semibold">{job.durationDays} days</dd></div>
          <div><dt className="text-slate-500">Total earning</dt><dd className="font-semibold">{rupees(total)}</dd></div>
          <div><dt className="text-slate-500">Starts</dt><dd className="font-semibold">{date(job.startDate)}</dd></div>
        </dl>
      </article>

      <aside className="space-y-4">
        <div className="card">
          <p className="text-sm text-slate-500">Posted by</p>
          <p className="font-semibold">{job.employer?.organization || job.employer?.name}</p>
          <Stars value={job.employer?.ratingAvg} count={job.employer?.ratingCount} />
          <p className="mt-3 text-sm">{job.workersNeeded - job.selectedCount} of {job.workersNeeded} spots left</p>
        </div>

        <div className="card space-y-3">
          <Alert>{error}</Alert>
          <Alert type="success">{notice}</Alert>
          {!user && <Link to="/login" state={{ from: `/jobs/${id}` }} className="btn-primary w-full">Login to apply</Link>}
          {user?.role === 'worker' && (myApp ? (
            <p className="text-sm">Your application: <StatusBadge status={myApp.status} /></p>
          ) : job.status === 'open' ? (
            <>
              <textarea className="input" rows={3} maxLength={300} placeholder="Short note to the employer (optional)" value={message} onChange={(e) => setMessage(e.target.value)} />
              <button type="button" className="btn-primary w-full" onClick={apply} disabled={busy}>{busy ? 'Applying…' : 'Apply for this job'}</button>
            </>
          ) : <p className="text-sm text-slate-600">This job is not accepting applications.</p>)}
          {isOwner && <Link to={`/jobs/${id}/applicants`} className="btn-primary w-full">View applicants</Link>}
        </div>
      </aside>
    </div>
  );
}
