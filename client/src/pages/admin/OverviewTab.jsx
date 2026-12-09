import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api.js';
import { roleLabel, timeAgo } from '../../lib/format.js';
import { Alert } from '../../components/Field.jsx';
import { InlineSpinner } from '../../components/States.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import Chip from '../../components/ui/Chip.jsx';
import {
  CarIcon,
  CheckIcon,
  ClipboardIcon,
  InboxIcon,
  QrIcon,
  ShieldAlertIcon,
  UsersIcon,
  XIcon,
} from '../../components/Icons.jsx';

function Stat({ label, value, icon: Icon, tone = 'neutral' }) {
  const tones = {
    neutral: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    brand: 'bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300',
    warning: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  };

  return (
    <div className="card p-3.5">
      <span className={`grid h-9 w-9 place-items-center rounded-xl ${tones[tone]}`}>
        <Icon className="h-4 w-4" />
      </span>
      <p className="mt-2 text-2xl font-bold leading-none">{value}</p>
      <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  );
}

const ACTIONS = [
  { id: 'members', label: 'Add a member', hint: 'Create a resident and their vehicles', icon: UsersIcon },
  { id: 'invite', label: 'Invite residents', hint: 'Share the join link or QR code', icon: QrIcon },
  { id: 'import', label: 'Bulk import', hint: 'Upload a CSV of members and cars', icon: ClipboardIcon },
  { id: 'reports', label: 'Visitor reports', hint: 'Unknown vehicles flagged by residents', icon: InboxIcon },
];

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
        <Stat label="Residents" value={stats?.members ?? '—'} icon={UsersIcon} />
        <Stat label="Vehicles" value={stats?.vehicles ?? '—'} icon={CarIcon} tone="brand" />
        <Stat label="Pending" value={stats?.pending ?? '—'} icon={ShieldAlertIcon} tone="warning" />
        <Stat label="Open reports" value={stats?.openReports ?? '—'} icon={InboxIcon} tone="warning" />
      </div>

      <section className="card p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Pending approvals</h2>
          <Chip tone="warning">{pending.length}</Chip>
        </div>

        {pending.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">No requests waiting. All caught up.</p>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {pending.map((member) => (
              <li key={member.id} className="rounded-2xl border border-slate-200 p-3 dark:border-slate-700">
                <div className="flex items-start gap-3">
                  <Avatar name={member.name} photoUrl={member.photoUrl} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{member.name}</p>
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

      <div className="grid gap-3 sm:grid-cols-2">
        {ACTIONS.map((action) => (
          <button
            key={action.id}
            type="button"
            className="card flex items-center gap-3 p-4 text-left transition hover:shadow-lift"
            onClick={() => onNavigate(action.id)}
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
              <action.icon className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block font-semibold">{action.label}</span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">{action.hint}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
