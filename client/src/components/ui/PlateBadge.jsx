import { prettyPlate } from '../../lib/format.js';

/**
 * Number plate in the Indian plate style: white plate, dark border,
 * state code and digits spaced out. Big enough to read at arm's length.
 */
export default function PlateBadge({ value = '', size = 'md', className = '' }) {
  const text = prettyPlate(value);
  const sizes = {
    sm: 'px-2.5 py-1 text-sm tracking-[0.14em]',
    md: 'px-3.5 py-2 text-xl tracking-[0.16em]',
    lg: 'px-4 py-2.5 text-2xl tracking-[0.16em]',
  };

  return (
    <span
      className={`inline-flex items-center rounded-lg border-2 border-slate-900 bg-white font-mono font-bold text-slate-900 shadow-plate dark:border-slate-300 dark:bg-slate-100 dark:text-slate-900 ${
        sizes[size] || sizes.md
      } ${className}`}
    >
      {text || '—'}
    </span>
  );
}
