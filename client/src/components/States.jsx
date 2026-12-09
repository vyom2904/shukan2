import { AlertIcon, RefreshIcon, SearchIcon } from './Icons.jsx';
import { ResultSkeleton } from './ui/Skeleton.jsx';
import EmptyStateCard from './ui/EmptyState.jsx';

export function CardSkeleton() {
  return <ResultSkeleton />;
}

export function LoadingList({ count = 2 }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-live="polite">
      <span className="sr-only">Searching the directory…</span>
      {Array.from({ length: count }).map((_, index) => (
        <ResultSkeleton key={index} />
      ))}
    </div>
  );
}

export function EmptyState({ title, description, children, icon = 'search' }) {
  return (
    <EmptyStateCard
      icon={icon === 'alert' ? AlertIcon : SearchIcon}
      title={title}
      description={description}
      tone={icon === 'alert' ? 'warning' : 'neutral'}
    >
      {children}
    </EmptyStateCard>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <EmptyStateCard icon={AlertIcon} title="Something went wrong" description={message} tone="warning">
      {onRetry ? (
        <button type="button" onClick={onRetry} className="btn-secondary mt-4">
          <RefreshIcon />
          Try again
        </button>
      ) : null}
    </EmptyStateCard>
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
