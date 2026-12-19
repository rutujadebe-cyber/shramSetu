import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import { SKILL_ICONS } from '../utils/constants';
import { capitalize, date, rupees } from '../utils/format';

export default function JobCard({ job }) {
  return (
    <Link to={`/jobs/${job._id}`} className="card flex flex-col gap-2 transition hover:border-brand-500 hover:shadow">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-slate-900">{job.title}</h3>
        <StatusBadge status={job.status} />
      </div>
      <p className="text-sm text-slate-500">
        {SKILL_ICONS[job.skill]} {capitalize(job.skill)} · 📍 {job.city}
      </p>
      <p className="line-clamp-2 text-sm text-slate-600">{job.description}</p>
      <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-2 text-sm">
        <span className="font-semibold text-emerald-700">{rupees(job.wagePerDay)}/day</span>
        <span>{job.durationDays} day{job.durationDays > 1 ? 's' : ''}</span>
        <span>{job.workersNeeded - (job.selectedCount || 0)} of {job.workersNeeded} spots left</span>
        <span className="text-slate-500">Starts {date(job.startDate)}</span>
      </div>
      {job.employer && (
        <p className="text-xs text-slate-500">Posted by {job.employer.organization || job.employer.name}</p>
      )}
    </Link>
  );
}
