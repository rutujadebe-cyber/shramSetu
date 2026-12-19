import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboardPath } from '../utils/format';

const linkClass = ({ isActive }) =>
  `rounded-md px-3 py-2 text-sm font-medium ${isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:text-slate-900'}`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const onLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
        <Link to="/" className="mr-4 text-xl font-bold text-brand-700">🛠️ ShramSetu</Link>
        <NavLink to="/jobs" className={linkClass}>Find Jobs</NavLink>
        {user && user.role !== 'worker' && <NavLink to="/workers" className={linkClass}>Find Workers</NavLink>}
        {user?.role === 'employer' && <NavLink to="/jobs/new" className={linkClass}>Post a Job</NavLink>}

        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <>
              <NavLink to={dashboardPath(user.role)} className={linkClass}>Dashboard</NavLink>
              <NavLink to="/profile" className={linkClass}>{user.name.split(' ')[0]}</NavLink>
              <button type="button" onClick={onLogout} className="btn-secondary">Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-secondary">Login</Link>
              <Link to="/register" className="btn-primary">Register</Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
