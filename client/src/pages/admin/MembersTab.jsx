import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api.js';
import { MEMBER_ROLES, roleLabel } from '../../lib/format.js';
import { useDebouncedValue } from '../../lib/hooks.js';
import { Alert, Field, TextInput } from '../../components/Field.jsx';
import FlatPicker from '../../components/FlatPicker.jsx';
import { InlineSpinner } from '../../components/States.jsx';
import Modal from '../../components/Modal.jsx';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import { CheckIcon, EditIcon, PlusIcon, TrashIcon } from '../../components/Icons.jsx';
import Avatar from '../../components/ui/Avatar.jsx';

const STATUSES = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'pending', label: 'Pending approval' },
  { value: 'rejected', label: 'Rejected' },
];

function statusChip(status) {
  if (status === 'pending') return 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200';
  if (status === 'rejected') return 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200';
  return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200';
}

function MemberForm({ token, member, onClose, onSaved }) {
  const isEdit = Boolean(member?.id);
  const [form, setForm] = useState({
    name: member?.name || '',
    phone: member?.phone || '',
    email: member?.email || '',
    flatNumber: member?.flatNumber || '',
    wing: member?.wing || '',
    role: member?.role || 'owner',
    status: member?.status || 'active',
    isAdmin: Boolean(member?.isAdmin),
    isActive: member?.isActive !== false,
    password: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const payload = { ...form };
      if (!payload.password) delete payload.password;
      const data = await apiRequest(isEdit ? `/members/${member.id}` : '/members', {
        method: isEdit ? 'PATCH' : 'POST',
        token,
        body: payload,
      });
      onSaved(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      title={isEdit ? `Edit ${member.name}` : 'Add a member'}
      description={isEdit ? 'Changes are written to the audit log.' : 'The member can sign in immediately with the password you set.'}
      onClose={onClose}
      wide
    >
      <form onSubmit={submit} className="space-y-3">
        <TextInput id="m-name" label="Full name" required value={form.name} onChange={update('name')} />

        <div className="grid grid-cols-2 gap-3">
          <TextInput
            id="m-phone"
            label="Phone"
            type="tel"
            required
            value={form.phone}
            onChange={update('phone')}
          />
          <TextInput
            id="m-email"
            label="Email (optional)"
            type="email"
            value={form.email}
            onChange={update('email')}
          />
        </div>

        <FlatPicker
          idPrefix="m-flat"
          wing={form.wing}
          flatNumber={form.flatNumber}
          onChange={({ wing, flatNumber }) => setForm((current) => ({ ...current, wing, flatNumber }))}
        />

        <div className="grid grid-cols-2 gap-3">
          <Field label="Resident type" htmlFor="m-role">
            <select id="m-role" className="input" value={form.role} onChange={update('role')}>
              {MEMBER_ROLES.map((role) => (
                <option key={role.value} value={role.value}>
                  {role.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Status" htmlFor="m-status">
            <select id="m-status" className="input" value={form.status} onChange={update('status')}>
              <option value="active">Active</option>
              <option value="pending">Pending approval</option>
              <option value="rejected">Rejected</option>
            </select>
          </Field>
        </div>

        <TextInput
          id="m-password"
          label={isEdit ? 'Reset password (optional)' : 'Password (optional)'}
          type="text"
          autoComplete="new-password"
          placeholder={isEdit ? 'Leave blank to keep current password' : 'Leave blank for the society default'}
          hint="At least 8 characters. Share it with the resident in person or on WhatsApp."
          value={form.password}
          onChange={update('password')}
        />

        <div className="flex flex-col gap-2 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="h-5 w-5 rounded border-slate-300"
              checked={form.isAdmin}
              onChange={(event) => setForm({ ...form, isAdmin: event.target.checked })}
            />
            Committee admin (can manage everyone)
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="h-5 w-5 rounded border-slate-300"
              checked={form.isActive}
              onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
            />
            Account active (uncheck to disable sign-in)
          </label>
        </div>

        {error ? <Alert tone="error">{error}</Alert> : null}

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? <InlineSpinner /> : null}
            {isEdit ? 'Save changes' : 'Add member'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function MembersTab({ token }) {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, 300);
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);

  const [members, setMembers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest(
        `/members?status=${status}&q=${encodeURIComponent(debouncedQuery)}&page=${page}&limit=20`,
        { token }
      );
      setMembers(data.members || []);
      setPagination(data.pagination);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, status, debouncedQuery, page]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [debouncedQuery, status]);

  async function approve(member) {
    setBusyId(member.id);
    try {
      await apiRequest(`/members/${member.id}/approve`, { method: 'POST', token });
      setNotice(`${member.name} approved.`);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  }

  async function remove() {
    if (!deleting) return;
    setBusyId(deleting.id);
    try {
      await apiRequest(`/members/${deleting.id}`, { method: 'DELETE', token });
      setNotice(`${deleting.name} removed.`);
      setDeleting(null);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input
          type="search"
          className="input"
          placeholder="Search name, phone or flat"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Search members"
        />
        <button type="button" className="btn-primary shrink-0 px-4" onClick={() => setCreating(true)}>
          <PlusIcon />
          <span className="hidden sm:inline">Add</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUSES.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setStatus(option.value)}
            className={`chip min-h-[2.25rem] px-3 ${
              status === option.value
                ? 'bg-brand-600 text-white'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {error ? <Alert tone="error">{error}</Alert> : null}
      {notice ? <Alert tone="success">{notice}</Alert> : null}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
          <InlineSpinner /> Loading members…
        </div>
      ) : members.length === 0 ? (
        <p className="card p-5 text-center text-sm text-slate-500 dark:text-slate-400">No members match.</p>
      ) : (
        <ul className="space-y-2">
          {members.map((member) => (
            <li key={member.id} className="card p-3.5">
              <div className="flex items-start gap-3">
                <Avatar name={member.name} photoUrl={member.photoUrl} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="font-semibold">{member.name}</p>
                    <span className={`chip ${statusChip(member.status)}`}>{member.status}</span>
                    {member.isAdmin ? (
                      <span className="chip bg-brand-100 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200">
                        admin
                      </span>
                    ) : null}
                    {!member.isActive ? (
                      <span className="chip bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                        disabled
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    Flat {member.flatLabel} · {roleLabel(member.role)}
                  </p>
                  <p className="font-mono text-sm text-slate-500 dark:text-slate-400">{member.phone}</p>
                  <p className="text-xs text-slate-400">
                    {member.vehicleCount || 0} vehicle{member.vehicleCount === 1 ? '' : 's'}
                    {member.email ? ` · ${member.email}` : ''}
                  </p>
                </div>

                <div className="flex shrink-0 gap-1">
                  {member.status === 'pending' ? (
                    <button
                      type="button"
                      onClick={() => approve(member)}
                      className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-300"
                      aria-label={`Approve ${member.name}`}
                      disabled={busyId === member.id}
                    >
                      <CheckIcon className="h-4 w-4" />
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setEditing(member)}
                    className="grid h-10 w-10 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    aria-label={`Edit ${member.name}`}
                  >
                    <EditIcon className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(member)}
                    className="grid h-10 w-10 place-items-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-900/30"
                    aria-label={`Delete ${member.name}`}
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {pagination && pagination.pages > 1 ? (
        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            className="btn-secondary min-h-[2.5rem] px-3 text-sm"
            disabled={page <= 1}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
          >
            Previous
          </button>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Page {pagination.page} of {pagination.pages}
          </p>
          <button
            type="button"
            className="btn-secondary min-h-[2.5rem] px-3 text-sm"
            disabled={page >= pagination.pages}
            onClick={() => setPage((value) => value + 1)}
          >
            Next
          </button>
        </div>
      ) : null}

      {creating ? (
        <MemberForm
          token={token}
          onClose={() => setCreating(false)}
          onSaved={(data) => {
            setCreating(false);
            setNotice(
              data.temporaryPassword
                ? `Member added. Temporary password: ${data.temporaryPassword}`
                : 'Member added.'
            );
            load();
          }}
        />
      ) : null}

      {editing ? (
        <MemberForm
          token={token}
          member={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            setNotice('Member updated.');
            load();
          }}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this member?"
        message={`${deleting?.name || ''} and all their vehicles will be removed from the directory. This cannot be undone.`}
        busy={busyId === deleting?.id}
        onConfirm={remove}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
