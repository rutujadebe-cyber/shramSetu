import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Field from '../components/Field';
import Alert from '../components/Alert';
import { dashboardPath } from '../utils/format';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ phone: '', password: '' });
  const [error, setError] = useState('');
  const [fields, setFields] = useState({});
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setFields({});
    try {
      const user = await login(form);
      navigate(location.state?.from || dashboardPath(user.role), { replace: true });
    } catch (err) {
      setError(err.message);
      setFields(err.fields || {});
    } finally {
      setLoading(false);
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="mx-auto max-w-md">
      <form onSubmit={onSubmit} className="card space-y-4" noValidate>
        <h1 className="text-2xl font-bold">Welcome back</h1>
        <Alert>{error}</Alert>
        <Field label="Mobile number" inputMode="numeric" maxLength={10} value={form.phone} onChange={set('phone')} error={fields.phone} autoComplete="tel" />
        <Field label="Password" type="password" value={form.password} onChange={set('password')} error={fields.password} autoComplete="current-password" />
        <button className="btn-primary w-full" disabled={loading}>{loading ? 'Logging in…' : 'Login'}</button>
        <p className="text-center text-sm text-slate-600">
          New here? <Link to="/register" className="font-medium text-brand-600">Create an account</Link>
        </p>
      </form>
    </div>
  );
}
