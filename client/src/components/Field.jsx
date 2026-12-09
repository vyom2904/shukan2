export function Field({ label, htmlFor, hint, error, children, className = '' }) {
  return (
    <div className={className}>
      <label className="label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint && !error ? <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p> : null}
      {error ? <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p> : null}
    </div>
  );
}

export function TextInput({ id, label, hint, error, className = '', ...props }) {
  return (
    <Field label={label} htmlFor={id} hint={hint} error={error} className={className}>
      <input id={id} className="input" aria-invalid={Boolean(error)} {...props} />
    </Field>
  );
}

export function SelectInput({ id, label, hint, error, children, className = '', ...props }) {
  return (
    <Field label={label} htmlFor={id} hint={hint} error={error} className={className}>
      <select id={id} className="input" {...props}>
        {children}
      </select>
    </Field>
  );
}

export function Alert({ tone = 'info', children }) {
  const tones = {
    info: 'bg-brand-50 text-brand-800 dark:bg-brand-900/30 dark:text-brand-200',
    success: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200',
    warning: 'bg-amber-50 text-amber-900 dark:bg-amber-900/30 dark:text-amber-200',
    error: 'bg-rose-50 text-rose-800 dark:bg-rose-900/30 dark:text-rose-200',
  };
  return (
    <div role="alert" className={`rounded-xl px-3.5 py-3 text-sm font-medium ${tones[tone]}`}>
      {children}
    </div>
  );
}
