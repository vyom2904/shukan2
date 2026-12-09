import { forwardRef } from 'react';
import { SearchIcon, XIcon } from './Icons.jsx';

const SearchBar = forwardRef(function SearchBar(
  { value, onChange, onSubmit, loading = false },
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

      <div className="flex items-center gap-3 rounded-2xl border-2 border-slate-200 bg-white px-4 shadow-card transition focus-within:border-brand-500 dark:border-slate-700 dark:bg-slate-900">
        <SearchIcon className="h-6 w-6 shrink-0 text-slate-400" />
        <input
          id="directory-search"
          ref={ref}
          type="search"
          inputMode="search"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="characters"
          spellCheck="false"
          enterKeyHint="search"
          placeholder="Car number, name, flat…"
          className="min-h-[3.5rem] w-full bg-transparent py-3 text-lg font-medium text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400 [&::-webkit-search-cancel-button]:hidden dark:text-white dark:placeholder:text-slate-500"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        {value ? (
          <button
            type="button"
            onClick={() => {
              onChange('');
              ref?.current?.focus();
            }}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
            aria-label="Clear search"
          >
            <XIcon className="h-4 w-4" />
          </button>
        ) : null}
        {loading ? (
          <span
            className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600"
            aria-hidden="true"
          />
        ) : null}
      </div>
    </form>
  );
});

export default SearchBar;
