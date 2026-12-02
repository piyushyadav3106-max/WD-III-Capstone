export function Input({ label, error, hint, className = '', id, ...props }) {
  return (
    <div className={className}>
      {label && <label className="label" htmlFor={id}>{label}</label>}
      <input id={id} className={`input ${error ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20' : ''}`} {...props} />
      {error ? <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{error}</p> : hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function Select({ label, error, className = '', id, children, ...props }) {
  return (
    <div className={className}>
      {label && <label className="label" htmlFor={id}>{label}</label>}
      <select id={id} className={`input cursor-pointer ${error ? 'border-rose-500' : ''}`} {...props}>{children}</select>
      {error && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  );
}

export function Textarea({ label, error, className = '', id, ...props }) {
  return (
    <div className={className}>
      {label && <label className="label" htmlFor={id}>{label}</label>}
      <textarea id={id} rows="4" className={`input resize-y ${error ? 'border-rose-500' : ''}`} {...props} />
      {error && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  );
}
