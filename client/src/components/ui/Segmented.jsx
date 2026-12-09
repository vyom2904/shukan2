import { motion } from 'framer-motion';

/** Pill tabs with a sliding highlight. Scrolls sideways on narrow phones. */
export default function Segmented({ items, value, onChange, ariaLabel = 'Sections' }) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 no-scrollbar">
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex w-max gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-slate-900"
      >
        {items.map((item) => {
          const active = item.id === value;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(item.id)}
              className={`relative min-h-[2.75rem] whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition ${
                active
                  ? 'text-brand-700 dark:text-brand-200'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {active ? (
                <motion.span
                  layoutId="segmented-pill"
                  className="absolute inset-0 rounded-xl bg-white shadow-sm dark:bg-slate-800"
                  transition={{ type: 'spring', damping: 28, stiffness: 320 }}
                />
              ) : null}
              <span className="relative z-10 flex items-center gap-1.5">
                {item.icon ? <item.icon className="h-4 w-4" /> : null}
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
