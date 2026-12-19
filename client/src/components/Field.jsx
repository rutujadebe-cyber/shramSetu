// Label + input + error message. Pass `as="select"` or `as="textarea"` for other controls.
export default function Field({ label, error, as: Tag = 'input', className = '', children, ...props }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      <Tag className={`input ${error ? 'border-red-400' : ''}`} {...props}>{children}</Tag>
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}
