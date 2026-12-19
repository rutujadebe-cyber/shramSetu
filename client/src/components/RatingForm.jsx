import { useState } from 'react';
import api from '../api/client';

// Small inline form to rate the other party after a completed job.
export default function RatingForm({ applicationId, who, onDone }) {
  const [score, setScore] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!score) return setError('Pick 1 to 5 stars');
    setSaving(true);
    setError('');
    try {
      const res = await api.post(`/applications/${applicationId}/rate`, { score, comment });
      onDone?.(res.application);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 p-3">
      <span className="text-sm text-slate-600">Rate {who}:</span>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          aria-label={`${n} star`}
          onClick={() => setScore(n)}
          className={`text-xl ${n <= score ? 'text-amber-500' : 'text-slate-300'}`}
        >★</button>
      ))}
      <input className="input max-w-xs flex-1" placeholder="Comment (optional)" value={comment} maxLength={300} onChange={(e) => setComment(e.target.value)} />
      <button className="btn-primary" disabled={saving}>Submit</button>
      {error && <span className="w-full text-xs text-red-600">{error}</span>}
    </form>
  );
}
