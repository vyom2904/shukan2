import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { cacheResults, readCacheMeta, readRecentSearches, saveRecentSearch, searchOffline } from '../lib/offline.js';
import { plateForSearch, timeAgo } from '../lib/format.js';
import { useDebouncedValue, useOnlineStatus } from '../lib/hooks.js';
import SearchBar from '../components/SearchBar.jsx';
import VehicleCard from '../components/VehicleCard.jsx';
import MemberCard from '../components/MemberCard.jsx';
import ReportUnknown from '../components/ReportUnknown.jsx';
import { EmptyState, ErrorState, LoadingList } from '../components/States.jsx';
import { AlertIcon, RefreshIcon, SearchIcon } from '../components/Icons.jsx';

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

  function runExample(term) {
    setQuery(term);
    commitSearch(term);
    inputRef.current?.focus();
  }

  const memberIds = useMemo(() => new Set((results?.members || []).map((member) => member.id)), [results]);
  const vehicleCards = useMemo(
    () => (results?.vehicles || []).filter((vehicle) => !memberIds.has(vehicle.owner?.id)),
    [results, memberIds]
  );
  const hasResults = Boolean(results && (vehicleCards.length > 0 || results.members?.length));
  const showEmpty = Boolean(results && !hasResults && debounced.length >= 2 && !loading && !error);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Hi {user?.name?.split(' ')[0] || 'there'} 👋</h1>
        <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
          Search a car number to reach its owner in seconds.
        </p>
      </div>

      <SearchBar
        ref={inputRef}
        value={query}
        onChange={setQuery}
        onSubmit={commitSearch}
        loading={loading}
      />

      {!online ? (
        <div className="flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-3 text-sm text-amber-900 dark:bg-amber-900/25 dark:text-amber-200">
          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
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
          <div className="flex items-center justify-between">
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
        <div className="space-y-3">
          <EmptyState
            icon="alert"
            title={`No match for “${debounced}”`}
            description="Check the spelling, or try just a few characters of the number plate. This vehicle may not be registered — possibly a visitor."
          >
            {online ? (
              <ReportUnknown
                vehicleNumber={plateForSearch(debounced)}
                onReported={() => setRecent(readRecentSearches())}
              />
            ) : (
              <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 dark:bg-amber-900/25 dark:text-amber-200">
                You are offline, so the live directory cannot be checked. Look up this number again once you have
                signal.
              </p>
            )}
          </EmptyState>
        </div>
      ) : null}

      {!results && !loading ? (
        <div className="space-y-4">
          {recent.length > 0 ? (
            <section>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="section-title">Recently searched</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {recent.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => runExample(term)}
                    className="chip min-h-[2.25rem] bg-white px-3 text-sm text-slate-700 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700"
                  >
                    <SearchIcon className="h-3.5 w-3.5 text-slate-400" />
                    {term}
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          <section className="card p-4">
            <h2 className="section-title">What you can search</h2>
            <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
              {EXAMPLES.map((example) => (
                <li key={example.label}>
                  <button
                    type="button"
                    onClick={() => runExample(example.label)}
                    className="flex w-full items-center justify-between gap-3 py-2.5 text-left"
                  >
                    <span className="font-mono text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {example.label}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">{example.hint}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Spaces, dashes and capital letters do not matter.
            </p>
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
