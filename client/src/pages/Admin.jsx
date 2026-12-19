import { useEffect, useState } from 'react';
import api from '../api/client';
import Spinner from '../components/Spinner';
import Alert from '../components/Alert';
import StatusBadge from '../components/StatusBadge';
import { capitalize, date, rupees } from '../utils/format';

export default function Admin() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [error, setError] = useState('');

  const load = () => Promise.all([api.get('/admin/stats'), api.get('/admin/users'), api.get('/admin/disputes')])
    .then(([s, u, d]) => { setStats(s); setUsers(u.items); setDisputes(d.items); })
    .catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const toggleBlock = async (id) => {
    try {
      await api.patch(`/admin/users/${id}/block`);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  if (!stats) return error ? <Alert>{error}</Alert> : <Spinner />;
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Admin overview</h1>
      <Alert>{error}</Alert>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Workers" value={stats.users.worker || 0} />
        <Tile label="Employers" value={stats.users.employer || 0} />
        <Tile label="Jobs posted" value={sum(stats.jobs)} sub={`${stats.jobs.open || 0} open`} />
        <Tile label="Applications" value={sum(stats.applications)} sub={`${stats.applications.completed || 0} completed`} />
        <Tile label="Wages confirmed paid" value={rupees(stats.payments.paid?.amount)} sub={`${stats.payments.paid?.count || 0} jobs`} />
        <Tile label="Awaiting confirmation" value={rupees(stats.payments.pending?.amount)} sub={`${stats.payments.pending?.count || 0} jobs`} />
        <Tile label="Disputed wages" value={rupees(stats.payments.disputed?.amount)} sub={`${stats.payments.disputed?.count || 0} jobs`} alert={stats.payments.disputed?.count} />
        <Tile label="Top skill in demand" value={capitalize(stats.topSkills[0]?.skill || '-')} sub={stats.topSkills.map((s) => `${s.skill} ${s.count}`).join(' · ')} />
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Wage disputes</h2>
        {disputes.length === 0 ? <p className="text-sm text-slate-500">No open disputes.</p> : (
          <div className="space-y-2">
            {disputes.map((d) => (
              <div key={d._id} className="card text-sm">
                <p className="font-medium">{d.job?.title} · {rupees(d.payment.amountDue)}</p>
                <p className="text-slate-600">Worker {d.worker?.name} ({d.worker?.phone}) vs {d.employer?.organization || d.employer?.name} ({d.employer?.phone})</p>
                {d.payment.note && <p className="mt-1 text-red-700">"{d.payment.note}"</p>}
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Users</h2>
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr><th className="p-3">Name</th><th className="p-3">Role</th><th className="p-3">Phone</th><th className="p-3">City</th><th className="p-3">Joined</th><th className="p-3" /></tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id} className="border-t border-slate-100">
                  <td className="p-3">{u.name} {u.isBlocked && <StatusBadge status="rejected" label="blocked" />}</td>
                  <td className="p-3 capitalize">{u.role}</td>
                  <td className="p-3">{u.phone}</td>
                  <td className="p-3">{u.city}</td>
                  <td className="p-3">{date(u.createdAt)}</td>
                  <td className="p-3 text-right">
                    {u.role !== 'admin' && (
                      <button type="button" className={u.isBlocked ? 'btn-success' : 'btn-secondary text-red-600'} onClick={() => toggleBlock(u._id)}>
                        {u.isBlocked ? 'Unblock' : 'Block'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Tile({ label, value, sub, alert }) {
  return (
    <div className={`card ${alert ? 'border-red-300' : ''}`}>
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`text-2xl font-bold ${alert ? 'text-red-600' : 'text-slate-900'}`}>{value}</p>
      {sub && <p className="mt-1 text-xs capitalize text-slate-500">{sub}</p>}
    </div>
  );
}
