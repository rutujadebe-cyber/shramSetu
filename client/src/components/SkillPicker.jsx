import { SKILLS, SKILL_ICONS } from '../utils/constants';
import { capitalize } from '../utils/format';

// Toggle chips for choosing up to 5 skills.
export default function SkillPicker({ value, onChange, error }) {
  const toggle = (s) =>
    onChange(value.includes(s) ? value.filter((x) => x !== s) : value.length < 5 ? [...value, s] : value);

  return (
    <div>
      <span className="label">Skills * (up to 5)</span>
      <div className="flex flex-wrap gap-2">
        {SKILLS.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={value.includes(s)}
            onClick={() => toggle(s)}
            className={`rounded-full border px-3 py-1 text-sm ${value.includes(s) ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 bg-white text-slate-700'}`}
          >{SKILL_ICONS[s]} {capitalize(s)}</button>
        ))}
      </div>
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </div>
  );
}
