import { forwardRef } from 'react';
import { motion } from 'framer-motion';
import { SearchIcon, XIcon } from './Icons.jsx';

/**
 * The hero search field: big, always visible, plate friendly.
 * Uppercase display, no autocorrect, letters + digits keyboard, clear button.
 */
const SearchBar = forwardRef(function SearchBar(
  { value, onChange, onSubmit, loading = false, autoFocus = false, placeholder = 'Search car number, name or flat' },
  ref
) {
  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit?.(value);
        ref?.current?.blur();
      }}
      className="relative"
    >
      <label htmlFor="directory-search" className="sr-only">
        Search by vehicle number, car, resident name or flat
      </label>

      <motion.div
        initial={false}
        className="flex items-center gap-3 rounded-3xl border-2 border-slate-200 bg-white px-4 shadow-soft transition focus-within:border-brand-500 focus-within:shadow-lift dark:border-slate-700 dark:bg-slate-900"
      >
        <SearchIcon className="h-6 w-6 shrink-0 text-slate-400" />

        <input
          id="directory-search"
          ref={ref}
          type="search"
          inputMode="text"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="characters"
          spellCheck="false"
          autoFocus={autoFocus}
          placeholder={placeholder}
          className="min-h-[3.75rem] w-full bg-transparent py-3 text-lg font-semibold uppercase tracking-wide text-slate-900 outline-none focus-visible:ring-0 placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 [&::-webkit-search-cancel-button]:hidden dark:text-white dark:placeholder:text-slate-500"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />

        {loading ? (
          <span
            className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600"
            aria-hidden="true"
          />
        ) : null}

        {value ? (
          <button
            type="button"
            onClick={() => {
              onChange('');
              ref?.current?.focus();
            }}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
            aria-label="Clear search"
          >
            <XIcon className="h-4 w-4" />
          </button>
        ) : null}
      </motion.div>
    </form>
  );
});

export default SearchBar;
