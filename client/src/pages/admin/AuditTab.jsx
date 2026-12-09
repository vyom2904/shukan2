import { useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api.js';
import { timeAgo } from '../../lib/format.js';
import { Alert } from '../../components/Field.jsx';
import { InlineSpinner } from '../../components/States.jsx';

const ACTION_LABELS = {
  'login.success': 'Signed in',
  'login.failed': 'Failed sign-in',
  'register.requested': 'Registration requested',
  'member.created': 'Member added',
  'member.updated': 'Member updated',
  'member.deleted': 'Member deleted',
  'member.approved': 'Member approved',
  'member.rejected': 'Member rejected',
  'vehicle.created': 'Vehicle added',
  'vehicle.updated': 'Vehicle updated',
  'vehicle.deleted': 'Vehicle removed',
  'vehicle.added': 'Own vehicle added',
  'vehicle.removed': 'Own vehicle removed',
  'profile.updated': 'Profile updated',
  'report.created': 'Unknown vehicle reported',
  'report.updated': 'Report updated',
  'data.imported': 'Bulk import',
  'data.exported': 'CSV export',
};

export default function AuditTab({ token }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    apiRequest('/admin/audit?limit=150', { token })
      .then((data) => {
        if (!cancelled) setLogs(data.logs || []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
        <InlineSpinner /> Loading audit log…
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Every admin action, sign-in and export is recorded. This log is append-only from the app.
      </p>

      {error ? <Alert tone="error">{error}</Alert> : null}

      {logs.length === 0 ? (
        <p className="card p-5 text-center text-sm text-slate-500 dark:text-slate-400">Nothing logged yet.</p>
      ) : (
        <ul className="card divide-y divide-slate-100 dark:divide-slate-800">
          {logs.map((log) => (
            <li key={log.id} className="px-3.5 py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">
                    {ACTION_LABELS[log.action] || log.action}
                    <span className="ml-2 font-normal text-slate-500 dark:text-slate-400">{log.actorName}</span>
                  </p>
                  {log.description ? (
                    <p className="truncate text-sm text-slate-600 dark:text-slate-300">{log.description}</p>
                  ) : null}
                  {log.ip ? <p className="text-xs text-slate-400">IP {log.ip}</p> : null}
                </div>
                <span className="shrink-0 text-xs text-slate-400">{timeAgo(log.createdAt)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
