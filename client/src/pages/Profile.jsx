import { useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import Field from '../components/Field';
import Alert from '../components/Alert';
import SkillPicker from '../components/SkillPicker';
import { capitalize } from '../utils/format';

export default function Profile() {
  const { user, setUser } = useAuth();
  const wp = user.workerProfile || {};
  const [form, setForm] = useState({
    name: user.name, city: user.city, pincode: user.pincode || '', organization: user.organization || '',
    skills: wp.skills || [], experienceYears: wp.experienceYears ?? 0, dailyWage: wp.dailyWage ?? '', bio: wp.bio || '',
  });
  const [msg, setMsg] = useState({ type: 'error', text: '' });
  const [fields, setFields] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const isWorker = user.role === 'worker';

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFields({});
    const { skills, experienceYears, dailyWage, bio, organization, pincode, ...base } = form;
    const body = { ...base, ...(pincode && { pincode }) };
    if (isWorker) body.workerProfile = { skills, experienceYears, dailyWage, bio };
    else if (user.role === 'employer') body.organization = organization;
    try {
      const res = await api.patch('/users/me', body);
      setUser(res.user);
      setMsg({ type: 'success', text: 'Profile saved' });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
      setFields(err.fields || {});
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="card mx-auto max-w-2xl space-y-4" noValidate>
      <div>
        <h1 className="text-2xl font-bold">My profile</h1>
        <p className="text-sm text-slate-500">{capitalize(user.role)} · 📞 {user.phone}</p>
      </div>
      <Alert type={msg.type}>{msg.text}</Alert>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" value={form.name} onChange={set('name')} error={fields.name} />
        <Field label="City" value={form.city} onChange={set('city')} error={fields.city} />
        <Field label="Pincode" maxLength={6} value={form.pincode} onChange={set('pincode')} error={fields.pincode} />
        {user.role === 'employer' && <Field label="Company / contractor" value={form.organization} onChange={set('organization')} />}
      </div>
      {isWorker && (
        <>
          <SkillPicker value={form.skills} onChange={(skills) => setForm({ ...form, skills })} error={fields['workerProfile.skills']} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Experience (years)" type="number" min="0" value={form.experienceYears} onChange={set('experienceYears')} error={fields['workerProfile.experienceYears']} />
            <Field label="Daily wage (₹)" type="number" min="100" value={form.dailyWage} onChange={set('dailyWage')} error={fields['workerProfile.dailyWage']} />
          </div>
          <Field as="textarea" rows={3} label="About your work" maxLength={500} value={form.bio} onChange={set('bio')} />
        </>
      )}
      <div className="flex justify-end"><button className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button></div>
    </form>
  );
}
