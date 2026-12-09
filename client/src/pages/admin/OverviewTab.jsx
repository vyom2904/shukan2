import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api.js';
import { roleLabel, timeAgo } from '../../lib/format.js';
import { Alert } from '../../components/Field.jsx';
import { InlineSpinner } from '../../components/States.jsx';
import { CheckIcon, XIcon } from '../../components/Icons.jsx';

function Stat({ label, value, tone = 'default' }) {
  const tones = {
    default: 'text-slate-900 dark:text-white',
    warning: 'text-amber-600 dark:text-amber-400',
    brand: 'text-brand-600 dark:text-brand-400',
  };
  return (
    <div className="card p-3.5">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${tones[tone]}`}>{value}</p>
    </div>
  );
}

export default function OverviewTab({ token, onNavigate }) {
  const [stats, setStats] = useState(null);
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [acting, setActing] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [statsData, pendingData] = await Promise.all([
        apiRequest('/admin/stats', { token }),
        apiRequest('/members?status=pending&limit=50', { token }),
      ]);
      setStats(statsData);
      setPending(pendingData.members || []);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function decide(member, action) {
    setActing(member.id);
    setNotice('');
    try {
      await apiRequest(`/members/${member.id}/${action}`, { method: 'POST', token });
      setNotice(`${member.name} ${action === 'approve' ? 'approved' : 'rejected'}.`);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setActing('');
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
        <InlineSpinner /> Loading overview…
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error ? <Alert tone="error">{error}</Alert> : null}
      {notice ? <Alert tone="success">{notice}</Alert> : null}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Residents" value={stats?.members ?? '—'} />
        <Stat label="Vehicles" value={stats?.vehicles ?? '—'} tone="brand" />
        <Stat label="Pending" value={stats?.pending ?? '—'} tone="warning" />
        <Stat label="Open reports" value={stats?.openReports ?? '—'} tone="warning" />
      </div>

      <section className="card p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Pending approvals</h2>
          <span className="chip bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
            {pending.length}
          </span>
        </div>

        {pending.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">No requests waiting. All caught up.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {pending.map((member) => (
              <li
                key={member.id}
                className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"
              >
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{member.name}</p>
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      Flat {member.flatLabel} · {roleLabel(member.role)}
                    </p>
                    <p className="font-mono text-sm text-slate-500 dark:text-slate-400">{member.phone}</p>
                    <p className="mt-0.5 text-xs text-slate-400">Requested {timeAgo(member.createdAt)}</p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    className="btn bg-emerald-600 text-white hover:bg-emerald-700"
                    onClick={() => decide(member, 'approve')}
                    disabled={acting === member.id}
                  >
                    {acting === member.id ? <InlineSpinner /> : <CheckIcon />}
                    Approve
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => decide(member, 'reject')}
                    disabled={acting === member.id}
                  >
                    <XIcon />
                    Reject
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="card p-4 text-left" onClick={() => onNavigate('members')}>
          <p className="font-semibold">Add a member</p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Create a resident and their vehicles</p>
        </button>
        <button type="button" className="card p-4 text-left" onClick={() => onNavigate('invite')}>
          <p className="font-semibold">Invite residents</p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Share the join link or QR code</p>
        </button>
        <button type="button" className="card p-4 text-left" onClick={() => onNavigate('import')}>
          <p className="font-semibold">Bulk import</p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Upload a CSV of members and cars</p>
        </button>
        <button type="button" className="card p-4 text-left" onClick={() => onNavigate('reports')}>
          <p className="font-semibold">Visitor reports</p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Unknown vehicles flagged by residents</p>
        </button>
      </div>
    </div>
  );
}
