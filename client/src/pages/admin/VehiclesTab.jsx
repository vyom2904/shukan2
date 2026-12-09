import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api.js';
import { prettyPlate, VEHICLE_TYPES, vehicleTitle } from '../../lib/format.js';
import { useDebouncedValue } from '../../lib/hooks.js';
import { Alert, Field, TextInput } from '../../components/Field.jsx';
import { InlineSpinner } from '../../components/States.jsx';
import Modal from '../../components/Modal.jsx';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import { EditIcon, PlusIcon, TrashIcon } from '../../components/Icons.jsx';
import PlateBadge from '../../components/ui/PlateBadge.jsx';

function VehicleForm({ token, vehicle, members, onClose, onSaved }) {
  const isEdit = Boolean(vehicle?.id);
  const [form, setForm] = useState({
    vehicleNumber: vehicle?.vehicleNumber || '',
    type: vehicle?.type || 'car',
    make: vehicle?.make || '',
    model: vehicle?.model || '',
    color: vehicle?.color || '',
    parkingSlot: vehicle?.parkingSlot || '',
    owner: vehicle?.ownerId || '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await apiRequest(isEdit ? `/vehicles/${vehicle.id}` : '/vehicles', {
        method: isEdit ? 'PATCH' : 'POST',
        token,
        body: form,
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
      title={isEdit ? 'Edit vehicle' : 'Add a vehicle'}
      onClose={onClose}
      wide
    >
      <form onSubmit={submit} className="space-y-3">
        <TextInput
          id="av-number"
          label="Vehicle number"
          required
          placeholder="MH12 AB 4521"
          value={form.vehicleNumber}
          onChange={update('vehicleNumber')}
        />

        <Field label="Owner" htmlFor="av-owner">
          <select id="av-owner" className="input" required value={form.owner} onChange={update('owner')}>
            <option value="">Select a resident…</option>
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name} · {member.flatLabel}
              </option>
            ))}
          </select>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Type" htmlFor="av-type">
            <select id="av-type" className="input" value={form.type} onChange={update('type')}>
              {VEHICLE_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </Field>
          <TextInput id="av-color" label="Colour" value={form.color} onChange={update('color')} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <TextInput id="av-make" label="Make" value={form.make} onChange={update('make')} />
          <TextInput id="av-model" label="Model" value={form.model} onChange={update('model')} />
        </div>

        <TextInput
          id="av-slot"
          label="Parking slot (optional)"
          value={form.parkingSlot}
          onChange={update('parkingSlot')}
        />

        {error ? <Alert tone="error">{error}</Alert> : null}

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? <InlineSpinner /> : null}
            {isEdit ? 'Save changes' : 'Add vehicle'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function VehiclesTab({ token }) {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, 300);
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);

  const [vehicles, setVehicles] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ q: debouncedQuery, page: String(page), limit: '30' });
      if (type) params.set('type', type);
      const data = await apiRequest(`/vehicles?${params.toString()}`, { token });
      setVehicles(data.vehicles || []);
      setPagination(data.pagination);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, debouncedQuery, type, page]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [debouncedQuery, type]);

  useEffect(() => {
    let cancelled = false;
    apiRequest('/members?status=all&limit=100', { token })
      .then((data) => {
        if (!cancelled) setMembers(data.members || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function remove() {
    if (!deleting) return;
    setBusy(true);
    try {
      await apiRequest(`/vehicles/${deleting.id}`, { method: 'DELETE', token });
      setDeleting(null);
      setNotice('Vehicle removed.');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input
          type="search"
          className="input"
          placeholder="Search plate, model or owner"
          aria-label="Search vehicles"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <button type="button" className="btn-primary shrink-0 px-4" onClick={() => setCreating(true)}>
          <PlusIcon />
          <span className="hidden sm:inline">Add</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setType('')}
          className={`chip min-h-[2.25rem] px-3 ${
            type === '' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          All
        </button>
        {VEHICLE_TYPES.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setType(option.value)}
            className={`chip min-h-[2.25rem] px-3 ${
              type === option.value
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
          <InlineSpinner /> Loading vehicles…
        </div>
      ) : vehicles.length === 0 ? (
        <p className="card p-5 text-center text-sm text-slate-500 dark:text-slate-400">No vehicles match.</p>
      ) : (
        <ul className="space-y-2">
          {vehicles.map((vehicle) => (
            <li key={vehicle.id} className="card flex items-center gap-3 p-3.5">
              <div className="min-w-0 flex-1">
                <PlateBadge value={vehicle.vehicleNumber} size="sm" />
                <p className="truncate text-sm text-slate-600 dark:text-slate-300">
                  {vehicleTitle(vehicle)}
                  {vehicle.color ? ` · ${vehicle.color}` : ''}
                </p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {vehicle.ownerName} · Flat {vehicle.ownerFlat}
                  {vehicle.parkingSlot ? ` · Slot ${vehicle.parkingSlot}` : ''}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={() => setEditing(vehicle)}
                  className="grid h-10 w-10 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label={`Edit ${vehicle.vehicleNumber}`}
                >
                  <EditIcon className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting(vehicle)}
                  className="grid h-10 w-10 place-items-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-900/30"
                  aria-label={`Delete ${vehicle.vehicleNumber}`}
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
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
        <VehicleForm
          token={token}
          members={members}
          onClose={() => setCreating(false)}
          onSaved={() => {
            setCreating(false);
            setNotice('Vehicle added.');
            load();
          }}
        />
      ) : null}

      {editing ? (
        <VehicleForm
          token={token}
          vehicle={editing}
          members={members}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            setNotice('Vehicle updated.');
            load();
          }}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this vehicle?"
        message={`${deleting ? prettyPlate(deleting.vehicleNumber) : ''} will be removed from the directory.`}
        busy={busy}
        onConfirm={remove}
        onClose={() => setDeleting(null)}
      />

      <p className="px-1 text-xs text-slate-500 dark:text-slate-400">
        Plates are stored normalized, so “MH12 4521”, “mh12-4521” and “MH12AB4521” all match the same car.
      </p>
    </div>
  );
}
