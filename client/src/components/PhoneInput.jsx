import { Field } from './Field.jsx';

/**
 * Phone field with a fixed +91 prefix.
 * The value kept in state is always the 10-digit local number, which is what
 * the API expects. Pasted values like "+91 98765 43210" are cleaned for you.
 */
export function cleanPhone(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits.slice(0, 10);
}

export default function PhoneInput({
  id,
  label = 'Phone number',
  value,
  onChange,
  hint,
  error,
  required = false,
  autoComplete = 'tel',
  autoFocus = false,
  className = '',
}) {
  return (
    <Field label={label} htmlFor={id} hint={hint} error={error} className={className}>
      <div
        className={`flex items-stretch overflow-hidden rounded-2xl border bg-white focus-within:border-brand-500 dark:bg-slate-900 ${
          error ? 'border-rose-400' : 'border-slate-200 dark:border-slate-700'
        }`}
      >
        <span className="flex select-none items-center gap-1 border-r border-slate-200 bg-slate-50 px-3 text-base font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
          <span aria-hidden="true">🇮🇳</span>
          +91
        </span>
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          required={required}
          placeholder="98765 43210"
          maxLength={10}
          aria-invalid={Boolean(error)}
          value={value}
          onChange={(event) => onChange(cleanPhone(event.target.value))}
          className="min-h-[3rem] w-full bg-transparent px-4 py-3 text-base tracking-wide text-slate-900 outline-none focus-visible:ring-0 placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-500"
        />
      </div>
    </Field>
  );
}
