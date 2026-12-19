import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import Field from '../components/Field';
import Alert from '../components/Alert';
import { SKILLS, SKILL_ICONS } from '../utils/constants';
import { capitalize, rupees } from '../utils/format';

const today = () => new Date().toISOString().slice(0, 10);

export default function PostJob() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: '', description: '', skill: '', city: '', pincode: '', address: '',
    wagePerDay: '', workersNeeded: 1, durationDays: 1, startDate: today(),
  });
  const [error, setError] = useState('');
  const [fields, setFields] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setFields({});
    try {
      const res = await api.post('/jobs', form);
      navigate(`/jobs/${res.job._id}`);
    } catch (err) {
      setError(err.message);
      setFields(err.fields || {});
    } finally {
      setSaving(false);
    }
  };

  const estimate = Number(form.wagePerDay) * Number(form.durationDays) * Number(form.workersNeeded);

  return (
    <form onSubmit={onSubmit} className="card mx-auto max-w-3xl space-y-4" noValidate>
      <h1 className="text-2xl font-bold">Post a job</h1>
      <Alert>{error}</Alert>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Job title *" className="sm:col-span-2" placeholder="e.g. 2 masons for compound wall" value={form.title} onChange={set('title')} error={fields.title} />
        <Field as="textarea" rows={4} label="Description *" className="sm:col-span-2" placeholder="What work, tools provided, timings…" value={form.description} onChange={set('description')} error={fields.description} />
        <Field as="select" label="Skill needed *" value={form.skill} onChange={set('skill')} error={fields.skill}>
          <option value="">Select a skill</option>
          {SKILLS.map((s) => <option key={s} value={s}>{SKILL_ICONS[s]} {capitalize(s)}</option>)}
        </Field>
        <Field label="Start date *" type="date" min={today()} value={form.startDate} onChange={set('startDate')} error={fields.startDate} />
        <Field label="Wage per day (₹) *" type="number" min="100" value={form.wagePerDay} onChange={set('wagePerDay')} error={fields.wagePerDay} />
        <div className="grid grid-cols-2 gap-4">
          <Field label="Workers needed *" type="number" min="1" value={form.workersNeeded} onChange={set('workersNeeded')} error={fields.workersNeeded} />
          <Field label="Duration (days) *" type="number" min="1" value={form.durationDays} onChange={set('durationDays')} error={fields.durationDays} />
        </div>
        <Field label="City *" value={form.city} onChange={set('city')} error={fields.city} />
        <Field label="Pincode" inputMode="numeric" maxLength={6} value={form.pincode} onChange={set('pincode')} error={fields.pincode} />
        <Field label="Site address" className="sm:col-span-2" value={form.address} onChange={set('address')} error={fields.address} />
      </div>
      {estimate > 0 && (
        <Alert type="info">Estimated total wage bill: <strong>{rupees(estimate)}</strong></Alert>
      )}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
        <button className="btn-primary" disabled={saving}>{saving ? 'Posting…' : 'Post job'}</button>
      </div>
    </form>
  );
}
