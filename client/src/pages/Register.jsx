import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Field from '../components/Field';
import Alert from '../components/Alert';
import SkillPicker from '../components/SkillPicker';
import { dashboardPath } from '../utils/format';

const emptyForm = {
  name: '', phone: '', email: '', password: '', city: '', pincode: '', organization: '',
  skills: [], experienceYears: '', dailyWage: '', bio: '',
};

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [role, setRole] = useState(params.get('role') === 'employer' ? 'employer' : 'worker');
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [fields, setFields] = useState({});
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setFields({});

    const { skills, experienceYears, dailyWage, bio, organization, ...base } = form;
    const body = { ...base, role };
    if (role === 'worker') body.workerProfile = { skills, experienceYears, dailyWage, bio };
    else body.organization = organization;

    try {
      const user = await register(body);
      navigate(dashboardPath(user.role), { replace: true });
    } catch (err) {
      setError(err.message);
      setFields(err.fields || {});
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <form onSubmit={onSubmit} className="card space-y-5" noValidate>
        <h1 className="text-2xl font-bold">Create your account</h1>

        <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1" role="tablist">
          {[['worker', '👷 I need work'], ['employer', '🏗️ I want to hire']].map(([r, label]) => (
            <button
              key={r}
              type="button"
              role="tab"
              aria-selected={role === r}
              onClick={() => setRole(r)}
              className={`rounded-md py-2 text-sm font-medium ${role === r ? 'bg-white shadow text-brand-700' : 'text-slate-600'}`}
            >{label}</button>
          ))}
        </div>

        <Alert>{error}</Alert>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name *" value={form.name} onChange={set('name')} error={fields.name} />
          <Field label="Mobile number *" inputMode="numeric" maxLength={10} value={form.phone} onChange={set('phone')} error={fields.phone} />
          <Field label="Email (optional)" type="email" value={form.email} onChange={set('email')} error={fields.email} />
          <Field label="Password *" type="password" value={form.password} onChange={set('password')} error={fields.password} />
          <Field label="City *" value={form.city} onChange={set('city')} error={fields.city} />
          <Field label="Pincode" inputMode="numeric" maxLength={6} value={form.pincode} onChange={set('pincode')} error={fields.pincode} />
        </div>

        {role === 'worker' ? (
          <fieldset className="space-y-4 rounded-lg border border-slate-200 p-4">
            <legend className="px-1 text-sm font-semibold">Your work profile</legend>
            <SkillPicker value={form.skills} onChange={(skills) => setForm({ ...form, skills })} error={fields['workerProfile.skills'] || fields.workerProfile} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Experience (years) *" type="number" min="0" value={form.experienceYears} onChange={set('experienceYears')} error={fields['workerProfile.experienceYears']} />
              <Field label="Expected daily wage (₹) *" type="number" min="100" value={form.dailyWage} onChange={set('dailyWage')} error={fields['workerProfile.dailyWage']} />
            </div>
            <Field as="textarea" rows={2} label="About your work" maxLength={500} value={form.bio} onChange={set('bio')} />
          </fieldset>
        ) : (
          <Field label="Company / contractor name (optional)" value={form.organization} onChange={set('organization')} />
        )}

        <button className="btn-primary w-full" disabled={loading}>{loading ? 'Creating account…' : 'Create account'}</button>
        <p className="text-center text-sm text-slate-600">
          Already registered? <Link to="/login" className="font-medium text-brand-600">Login</Link>
        </p>
      </form>
    </div>
  );
}
