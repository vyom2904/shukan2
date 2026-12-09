import { AlertIcon, RefreshIcon, SearchIcon } from './Icons.jsx';

export function CardSkeleton() {
  return (
    <div className="card animate-pulse space-y-3 p-4">
      <div className="h-7 w-40 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="h-20 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-12 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-12 rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
    </div>
  );
}

export function LoadingList({ count = 2 }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-live="polite">
      <span className="sr-only">Searching the directory…</span>
      {Array.from({ length: count }).map((_, index) => (
        <CardSkeleton key={index} />
      ))}
    </div>
  );
}

export function EmptyState({ title, description, children, icon = 'search' }) {
  return (
    <div className="card flex flex-col items-center px-5 py-8 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
        {icon === 'alert' ? <AlertIcon className="h-7 w-7" /> : <SearchIcon className="h-7 w-7" />}
      </span>
      <h2 className="mt-3 text-lg font-semibold">{title}</h2>
      {description ? (
        <p className="mt-1 max-w-sm text-sm text-slate-600 dark:text-slate-300">{description}</p>
      ) : null}
      {children}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="card flex flex-col items-center px-5 py-8 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300">
        <AlertIcon className="h-7 w-7" />
      </span>
      <h2 className="mt-3 text-lg font-semibold">Something went wrong</h2>
      <p className="mt-1 max-w-sm text-sm text-slate-600 dark:text-slate-300">{message}</p>
      {onRetry ? (
        <button type="button" onClick={onRetry} className="btn-secondary mt-4">
          <RefreshIcon />
          Try again
        </button>
      ) : null}
    </div>
  );
}

export function InlineSpinner({ className = 'h-5 w-5' }) {
  return (
    <span
      className={`animate-spin rounded-full border-2 border-current border-t-transparent ${className}`}
      aria-hidden="true"
    />
  );
}
