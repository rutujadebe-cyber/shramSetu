import { SKILLS, SKILL_ICONS } from '../utils/constants';
import { capitalize } from '../utils/format';

// Shared search filters for the jobs and workers lists.
export default function FilterBar({ filters, onChange, showSearch, showAvailable }) {
  const set = (key) => (e) => onChange({ ...filters, [key]: e.target.value });
  return (
    <div className="card mb-6 grid gap-3 sm:grid-cols-4">
      {showSearch && (
        <input className="input sm:col-span-2" placeholder="Search title or description" value={filters.q || ''} onChange={set('q')} />
      )}
      <select className="input" value={filters.skill || ''} onChange={set('skill')} aria-label="Skill">
        <option value="">All skills</option>
        {SKILLS.map((s) => <option key={s} value={s}>{SKILL_ICONS[s]} {capitalize(s)}</option>)}
      </select>
      <input className="input" placeholder="City" value={filters.city || ''} onChange={set('city')} />
      {showAvailable && (
        <select className="input" value={filters.available || ''} onChange={set('available')} aria-label="Availability">
          <option value="">Any availability</option>
          <option value="true">Available now</option>
          <option value="false">Busy</option>
        </select>
      )}
    </div>
  );
}
