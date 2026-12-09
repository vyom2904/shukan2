export default function EmptyState({ icon: Icon, title, description, children, tone = 'neutral' }) {
  const tones = {
    neutral: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
    warning: 'bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300',
    danger: 'bg-rose-100 text-rose-600 dark:bg-rose-900/40 dark:text-rose-300',
  };

  return (
    <div className="card flex flex-col items-center px-5 py-9 text-center">
      {Icon ? (
        <span className={`grid h-16 w-16 place-items-center rounded-full ${tones[tone] || tones.neutral}`}>
          <Icon className="h-8 w-8" />
        </span>
      ) : null}
      <h2 className="mt-4 text-lg font-semibold">{title}</h2>
      {description ? (
        <p className="mt-1 max-w-sm text-sm leading-relaxed text-slate-600 dark:text-slate-300">{description}</p>
      ) : null}
      {children}
    </div>
  );
}
