import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api/client';
import Spinner from '../components/Spinner';
import Alert from '../components/Alert';
import StatusBadge from '../components/StatusBadge';
import Stars from '../components/Stars';
import { SKILL_ICONS } from '../utils/constants';
import { capitalize, date, rupees } from '../utils/format';

export default function WorkerProfile() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/users/workers/${id}`).then(setData).catch((e) => setError(e.message));
  }, [id]);

  if (!data) return error ? <Alert>{error}</Alert> : <Spinner />;
  const { worker: w, history } = data;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="card">
        <h1 className="text-2xl font-bold">{w.name}</h1>
        <p className="text-slate-500">📍 {w.city} · member since {date(w.createdAt)}</p>
        <div className="mt-2"><Stars value={w.ratingAvg} count={w.ratingCount} /></div>
        <div className="mt-3"><StatusBadge status={w.workerProfile.available ? 'available' : 'busy'} /></div>
        <dl className="mt-4 space-y-2 text-sm">
          <div><dt className="text-slate-500">Skills</dt><dd>{w.workerProfile.skills.map((s) => `${SKILL_ICONS[s]} ${capitalize(s)}`).join(', ')}</dd></div>
          <div><dt className="text-slate-500">Experience</dt><dd>{w.workerProfile.experienceYears} years</dd></div>
          <div><dt className="text-slate-500">Expected wage</dt><dd>{rupees(w.workerProfile.dailyWage)}/day</dd></div>
        </dl>
        {w.workerProfile.bio && <p className="mt-4 text-sm text-slate-700">{w.workerProfile.bio}</p>}
      </div>

      <div className="card lg:col-span-2">
        <h2 className="font-semibold">Work history on ShramSetu</h2>
        {history.length === 0 ? <p className="mt-3 text-sm text-slate-500">No completed jobs yet.</p> : (
          <ul className="mt-3 divide-y divide-slate-100">
            {history.map((h) => (
              <li key={h._id} className="py-3 text-sm">
                <p className="font-medium">{h.job?.title}</p>
                <p className="text-slate-500">{h.employer?.organization || h.employer?.name} · {date(h.completedAt)}</p>
                {h.ratingByEmployer && <p className="mt-1">{'★'.repeat(h.ratingByEmployer.score)} <span className="text-slate-600">{h.ratingByEmployer.comment}</span></p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
