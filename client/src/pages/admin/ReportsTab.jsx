import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api.js';
import { timeAgo } from '../../lib/format.js';
import { Alert } from '../../components/Field.jsx';
import { InlineSpinner } from '../../components/States.jsx';
import { CheckIcon, RefreshIcon } from '../../components/Icons.jsx';
import PlateBadge from '../../components/ui/PlateBadge.jsx';

export default function ReportsTab({ token }) {
  const [status, setStatus] = useState('open');
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest(`/reports?status=${status}`, { token });
      setReports(data.reports || []);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, status]);

  useEffect(() => {
    load();
  }, [load]);

  async function resolve(report) {
    setBusyId(report.id);
    try {
      await apiRequest(`/reports/${report.id}`, { method: 'PATCH', token, body: { status: 'resolved' } });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-2">
          {['open', 'resolved'].map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setStatus(option)}
              className={`chip min-h-[2.25rem] px-3 capitalize ${
                status === option
                  ? 'bg-brand-600 text-white'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={load}
          className="grid h-10 w-10 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Refresh reports"
        >
          <RefreshIcon className="h-4 w-4" />
        </button>
      </div>

      {error ? <Alert tone="error">{error}</Alert> : null}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
          <InlineSpinner /> Loading reports…
        </div>
      ) : reports.length === 0 ? (
        <p className="card p-5 text-center text-sm text-slate-500 dark:text-slate-400">
          No {status} reports. Unknown vehicles reported by residents appear here.
        </p>
      ) : (
        <ul className="space-y-2">
          {reports.map((report) => (
            <li key={report.id} className="card p-3.5">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <PlateBadge value={report.vehicleNumber} size="sm" />
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    Reported by {report.reporterName} · Flat {report.reporterFlat}
                  </p>
                  {report.note ? (
                    <p className="mt-1 rounded-lg bg-slate-50 px-2 py-1.5 text-sm text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
                      “{report.note}”
                    </p>
                  ) : null}
                  <p className="mt-1 text-xs text-slate-400">{timeAgo(report.createdAt)}</p>
                </div>
                {report.status === 'open' ? (
                  <button
                    type="button"
                    onClick={() => resolve(report)}
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-300"
                    aria-label={`Mark ${report.vehicleNumber} resolved`}
                    disabled={busyId === report.id}
                  >
                    {busyId === report.id ? <InlineSpinner className="h-4 w-4" /> : <CheckIcon className="h-4 w-4" />}
                  </button>
                ) : (
                  <span className="chip bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">
                    resolved
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
