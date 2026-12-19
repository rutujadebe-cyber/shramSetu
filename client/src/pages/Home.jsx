import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { SKILLS, SKILL_ICONS } from '../utils/constants';
import { capitalize, dashboardPath } from '../utils/format';

const steps = [
  ['📝', 'Create a profile', 'Workers list their skills, experience and daily wage. Employers sign up in a minute.'],
  ['🔎', 'Find the right match', 'Search jobs or workers by skill and city. Apply with one tap.'],
  ['✅', 'Select and work', 'Employers pick workers. Contact details are shared only after selection.'],
  ['💰', 'Confirm the wage', 'When the job ends, the worker confirms they were paid in full, or raises a dispute.'],
];

export default function Home() {
  const { user } = useAuth();
  return (
    <div className="space-y-16">
      <section className="grid items-center gap-10 md:grid-cols-2">
        <div>
          <p className="mb-3 inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
            For masons, plumbers, electricians, painters and more
          </p>
          <h1 className="text-4xl font-extrabold leading-tight text-slate-900 md:text-5xl">
            Daily wage work, <span className="text-brand-600">without the middleman.</span>
          </h1>
          <p className="mt-4 text-lg text-slate-600">
            ShramSetu connects skilled workers directly with people who need them, and keeps a record
            of every job so wages are confirmed, not just promised.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {user ? (
              <Link to={dashboardPath(user.role)} className="btn-primary px-6 py-3 text-base">Go to dashboard</Link>
            ) : (
              <>
                <Link to="/register?role=worker" className="btn-primary px-6 py-3 text-base">I'm looking for work</Link>
                <Link to="/register?role=employer" className="btn-secondary px-6 py-3 text-base">I want to hire</Link>
              </>
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 md:grid-cols-2 lg:grid-cols-3">
          {SKILLS.slice(0, 9).map((s) => (
            <Link key={s} to={`/jobs?skill=${s}`} className="card flex flex-col items-center gap-1 py-4 hover:border-brand-500">
              <span className="text-3xl">{SKILL_ICONS[s]}</span>
              <span className="text-sm font-medium">{capitalize(s)}</span>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-6 text-2xl font-bold">How it works</h2>
        <div className="grid gap-4 md:grid-cols-4">
          {steps.map(([icon, title, text]) => (
            <div key={title} className="card">
              <div className="text-3xl">{icon}</div>
              <h3 className="mt-2 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
