import { initials } from '../../lib/format.js';

const SIZES = {
  sm: 'h-10 w-10 text-sm',
  md: 'h-14 w-14 text-lg',
  lg: 'h-16 w-16 text-xl',
};

/** Round avatar: the resident's photo, or their initials on the accent colour. */
export default function Avatar({ name = '', photoUrl = '', size = 'md', className = '' }) {
  const sizeClass = SIZES[size] || SIZES.md;

  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt=""
        className={`${sizeClass} shrink-0 rounded-full object-cover ring-2 ring-white dark:ring-slate-900 ${className}`}
        onError={(event) => {
          event.currentTarget.style.display = 'none';
        }}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeClass} grid shrink-0 place-items-center rounded-full bg-brand-100 font-bold text-brand-700 ring-2 ring-white dark:bg-brand-900/50 dark:text-brand-200 dark:ring-slate-900 ${className}`}
    >
      {initials(name) || '?'}
    </span>
  );
}
