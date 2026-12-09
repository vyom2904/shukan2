import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import {
  cacheResults,
  clearRecentSearches,
  readCacheMeta,
  readRecentSearches,
  saveRecentSearch,
  searchOffline,
} from '../lib/offline.js';
import { plateForSearch, timeAgo } from '../lib/format.js';
import { useDebouncedValue, useOnlineStatus } from '../lib/hooks.js';
import SearchBar from '../components/SearchBar.jsx';
import VehicleCard from '../components/VehicleCard.jsx';
import MemberCard from '../components/MemberCard.jsx';
import ReportUnknown from '../components/ReportUnknown.jsx';
import InstallBanner from '../components/InstallBanner.jsx';
import { ErrorState, LoadingList } from '../components/States.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import {
  ChevronDownIcon,
  ClockIcon,
  InfoIcon,
  RefreshIcon,
  SearchIcon,
  SearchXIcon,
  WifiOffIcon,
  XIcon,
} from '../components/Icons.jsx';

const EXAMPLES = [
  { label: 'MH12 AB 4521', hint: 'number plate, full or partial' },
  { label: 'white swift', hint: 'colour and model' },
  { label: 'Rajesh', hint: 'resident name' },
  { label: 'B-204', hint: 'wing and flat' },
];

export default function HomePage() {
  const { token, user } = useAuth();
  const online = useOnlineStatus();
  const [searchParams] = useSearchParams();

  const inputRef = useRef(null);
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query.trim(), 250);

  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [recent, setRecent] = useState(readRecentSearches);
  const [cacheMeta, setCacheMeta] = useState(readCacheMeta);
  const [showHint, setShowHint] = useState(false);

  const search = useCallback(
    async (term, signal) => {
      try {
        const data = await apiRequest(`/search?q=${encodeURIComponent(term)}`, { token, signal });
        setResults({ ...data, offline: false });
        setError('');
        cacheResults(data);
        setCacheMeta(readCacheMeta());
      } catch (err) {
        if (err.name === 'AbortError') return;
        if (err.status === 0 || !navigator.onLine) {
          setResults(searchOffline(term));
          setCacheMeta(readCacheMeta());
          setError('');
        } else {
          setResults(null);
          setError(err.message);
        }
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    if (searchParams.get('focus') === 'search') inputRef.current?.focus();
  }, [searchParams]);

  useEffect(() => {
    if (debounced.length < 2) {
      setResults(null);
      setLoading(false);
      setError('');
      return undefined;
    }

    const controller = new AbortController();
    setLoading(true);
    search(debounced, controller.signal);

    return () => controller.abort();
  }, [debounced, search]);

  function commitSearch(term) {
    const clean = term.trim();
    if (clean.length < 2) return;
    saveRecentSearch(clean);
    setRecent(readRecentSearches());
  }

  function runTerm(term) {
    setQuery(term);
    commitSearch(term);
    inputRef.current?.focus();
  }

  function clearRecent() {
    clearRecentSearches();
    setRecent([]);
  }

  const memberIds = useMemo(() => new Set((results?.members || []).map((member) => member.id)), [results]);
  const vehicleCards = useMemo(
    () => (results?.vehicles || []).filter((vehicle) => !memberIds.has(vehicle.owner?.id)),
    [results, memberIds]
  );
  const hasResults = Boolean(results && (vehicleCards.length > 0 || results.members?.length));
  const showEmpty = Boolean(results && !hasResults && debounced.length >= 2 && !loading && !error);
  const idle = !results && !loading && !error;

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold leading-tight">
            Hi {user?.name?.split(' ')[0] || 'there'} 👋
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">Find the owner of any car in seconds.</p>
        </div>
      </div>

      <div className="sticky top-[calc(3.25rem+env(safe-area-inset-top))] z-20 -mx-4 bg-slate-50/95 px-4 py-2 backdrop-blur-md dark:bg-slate-950/95">
        <SearchBar
          ref={inputRef}
          value={query}
          onChange={setQuery}
          onSubmit={commitSearch}
          loading={loading}
          autoFocus
        />
      </div>

      <InstallBanner />

      {!online ? (
        <div className="flex items-start gap-2 rounded-2xl bg-amber-50 px-3.5 py-3 text-sm text-amber-900 dark:bg-amber-900/25 dark:text-amber-200">
          <WifiOffIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            You are offline. Showing the directory saved on this phone
            {cacheMeta.updatedAt ? ` (updated ${timeAgo(cacheMeta.updatedAt)})` : ''}.
          </p>
        </div>
      ) : null}

      {error && !results ? <ErrorState message={error} onRetry={() => search(debounced)} /> : null}

      {loading && !hasResults ? <LoadingList count={2} /> : null}

      {!loading && hasResults ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              {results.total} match{results.total === 1 ? '' : 'es'} for “{results.query}”
            </p>
            {results.offline ? (
              <span className="chip bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
                Saved copy
              </span>
            ) : null}
          </div>

          {vehicleCards.map((vehicle) => (
            <VehicleCard key={vehicle.id} vehicle={vehicle} onContact={() => commitSearch(results.query)} />
          ))}

          {(results.members || []).map((member) => (
            <MemberCard key={member.id} member={member} />
          ))}
        </div>
      ) : null}

      {showEmpty ? (
        <EmptyState
          icon={SearchXIcon}
          tone="warning"
          title={`No match for “${debounced}”`}
          description="Check the spelling, or try a few characters of the number plate. This vehicle may not be registered — possibly a visitor."
        >
          {online ? (
            <div className="w-full">
              <ReportUnknown vehicleNumber={plateForSearch(debounced)} onReported={() => setRecent(readRecentSearches())} />
            </div>
          ) : (
            <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 dark:bg-amber-900/25 dark:text-amber-200">
              You are offline, so the live directory cannot be checked. Look up this number again once you have signal.
            </p>
          )}
        </EmptyState>
      ) : null}

      {idle ? (
        <div className="space-y-4">
          {recent.length > 0 ? (
            <section>
              <div className="mb-2 flex items-center justify-between px-1">
                <h2 className="section-title flex items-center gap-1.5">
                  <ClockIcon className="h-3.5 w-3.5" />
                  Recent
                </h2>
                <button
                  type="button"
                  onClick={clearRecent}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                >
                  <XIcon className="h-3.5 w-3.5" />
                  Clear all
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recent.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => runTerm(term)}
                    className="chip min-h-[2.5rem] bg-white px-3.5 text-sm text-slate-700 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700 dark:hover:bg-slate-800"
                  >
                    <SearchIcon className="h-3.5 w-3.5 text-slate-400" />
                    {term}
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          <section className="card overflow-hidden">
            <button
              type="button"
              onClick={() => setShowHint((value) => !value)}
              aria-expanded={showHint}
              className="flex min-h-[3.5rem] w-full items-center gap-2 px-4 text-left"
            >
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
                <InfoIcon className="h-4 w-4" />
              </span>
              <span className="flex-1">
                <span className="block text-sm font-semibold">What can I search?</span>
                <span className="block text-xs text-slate-500 dark:text-slate-400">
                  Plate, model, colour, name or flat
                </span>
              </span>
              <ChevronDownIcon
                className={`h-4 w-4 text-slate-400 transition-transform ${showHint ? 'rotate-180' : ''}`}
              />
            </button>

            <AnimatePresence initial={false}>
              {showHint ? (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <ul className="divide-y divide-slate-100 border-t border-slate-100 dark:divide-slate-800 dark:border-slate-800">
                    {EXAMPLES.map((example) => (
                      <li key={example.label}>
                        <button
                          type="button"
                          onClick={() => runTerm(example.label)}
                          className="flex min-h-[3rem] w-full items-center justify-between gap-3 px-4 text-left"
                        >
                          <span className="font-mono text-sm font-semibold text-slate-800 dark:text-slate-100">
                            {example.label}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">{example.hint}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <p className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                    Spaces, dashes and capital letters do not matter.
                  </p>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </section>

          {cacheMeta.vehicles > 0 ? (
            <p className="flex items-center gap-1.5 px-1 text-xs text-slate-500 dark:text-slate-400">
              <RefreshIcon className="h-3.5 w-3.5" />
              {cacheMeta.vehicles} vehicle{cacheMeta.vehicles === 1 ? '' : 's'} saved on this phone for offline use
              {cacheMeta.updatedAt ? ` · ${timeAgo(cacheMeta.updatedAt)}` : ''}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
