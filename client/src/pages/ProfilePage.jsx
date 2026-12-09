import { useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import { apiRequest } from '../lib/api.js';
import { prettyPlate, roleLabel, titleCase, VEHICLE_TYPES, vehicleTitle, visiblePhone } from '../lib/format.js';
import { Alert, Field, TextInput } from '../components/Field.jsx';
import { InlineSpinner } from '../components/States.jsx';
import BottomSheet from '../components/ui/BottomSheet.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Chip from '../components/ui/Chip.jsx';
import PlateBadge from '../components/ui/PlateBadge.jsx';
import {
  BikeIcon,
  CarIcon,
  EditIcon,
  KeyIcon,
  LogOutIcon,
  MapPinIcon,
  PlusIcon,
  ScooterIcon,
  TrashIcon,
  UserIcon,
} from '../components/Icons.jsx';

const emptyVehicle = { vehicleNumber: '', type: 'car', make: '', model: '', color: '', parkingSlot: '' };

function TypeIcon({ type, className = 'h-5 w-5' }) {
  if (type === 'bike') return <BikeIcon className={className} />;
  if (type === 'scooter') return <ScooterIcon className={className} />;
  return <CarIcon className={className} />;
}

function VehicleForm({ token, vehicle, onClose, onSaved }) {
  const isEdit = Boolean(vehicle?.id);
  const [form, setForm] = useState(
    isEdit
      ? {
          vehicleNumber: vehicle.vehicleNumber || '',
          type: vehicle.type || 'car',
          make: vehicle.make || '',
          model: vehicle.model || '',
          color: vehicle.color || '',
          parkingSlot: vehicle.parkingSlot || '',
        }
      : emptyVehicle
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await apiRequest(isEdit ? `/auth/me/vehicles/${vehicle.id}` : '/auth/me/vehicles', {
        method: isEdit ? 'PATCH' : 'POST',
        token,
        body: form,
      });
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <BottomSheet
      open
      title={isEdit ? 'Edit vehicle' : 'Add a vehicle'}
      description="It becomes searchable by all approved residents."
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-3">
        <TextInput
          id="vehicle-number"
          label="Vehicle number"
          required
          placeholder="MH12 AB 4521"
          autoCapitalize="characters"
          value={form.vehicleNumber}
          onChange={(event) => setForm({ ...form, vehicleNumber: event.target.value })}
          hint="Spaces and dashes are fine — we store it normalized."
        />

        <div className="grid grid-cols-2 gap-3">
          <Field label="Type" htmlFor="vehicle-type">
            <select
              id="vehicle-type"
              className="input"
              value={form.type}
              onChange={(event) => setForm({ ...form, type: event.target.value })}
            >
              {VEHICLE_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </Field>
          <TextInput
            id="vehicle-color"
            label="Colour"
            placeholder="White"
            value={form.color}
            onChange={(event) => setForm({ ...form, color: event.target.value })}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <TextInput
            id="vehicle-make"
            label="Make"
            placeholder="Maruti"
            value={form.make}
            onChange={(event) => setForm({ ...form, make: event.target.value })}
          />
          <TextInput
            id="vehicle-model"
            label="Model"
            placeholder="Swift"
            value={form.model}
            onChange={(event) => setForm({ ...form, model: event.target.value })}
          />
        </div>

        <TextInput
          id="vehicle-slot"
          label="Parking slot (optional)"
          placeholder="B-12"
          value={form.parkingSlot}
          onChange={(event) => setForm({ ...form, parkingSlot: event.target.value })}
        />

        {error ? <Alert tone="error">{error}</Alert> : null}

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? <InlineSpinner /> : null}
            {isEdit ? 'Save' : 'Add vehicle'}
          </button>
        </div>
      </form>
    </BottomSheet>
  );
}

export default function ProfilePage() {
  const { user, token, logout, refresh } = useAuth();

  const [sheet, setSheet] = useState(''); // 'details' | 'password' | 'vehicle'
  const [editingVehicle, setEditingVehicle] = useState(null);

  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
    photoUrl: user?.photoUrl || '',
  });
  const [profileState, setProfileState] = useState({ busy: false, message: '', error: '' });

  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [passwordState, setPasswordState] = useState({ busy: false, message: '', error: '' });

  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [vehicleError, setVehicleError] = useState('');

  const vehicles = user?.vehicles || [];

  async function saveProfile(event) {
    event.preventDefault();
    setProfileState({ busy: true, message: '', error: '' });
    try {
      await apiRequest('/auth/me', { method: 'PATCH', token, body: profile });
      await refresh();
      setProfileState({ busy: false, message: 'Profile saved', error: '' });
      setSheet('');
    } catch (error) {
      setProfileState({ busy: false, message: '', error: error.message });
    }
  }

  async function changePassword(event) {
    event.preventDefault();
    setPasswordState({ busy: true, message: '', error: '' });
    try {
      await apiRequest('/auth/me', { method: 'PATCH', token, body: passwords });
      setPasswords({ currentPassword: '', newPassword: '' });
      setPasswordState({ busy: false, message: 'Password changed', error: '' });
      setSheet('');
    } catch (error) {
      setPasswordState({ busy: false, message: '', error: error.message });
    }
  }

  async function removeVehicle() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await apiRequest(`/auth/me/vehicles/${deleting.id}`, { method: 'DELETE', token });
      await refresh();
      setDeleting(null);
      setVehicleError('');
    } catch (error) {
      setVehicleError(error.message);
      setDeleting(null);
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <section className="card overflow-hidden">
        <div className="flex items-center gap-4 p-4">
          <Avatar name={user?.name} photoUrl={user?.photoUrl} size="lg" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-bold leading-tight">{user?.name}</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Flat <span className="font-semibold">{user?.flatLabel}</span>
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <Chip tone="brand">{roleLabel(user?.role)}</Chip>
              {user?.isAdmin ? <Chip tone="success">Committee admin</Chip> : null}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 dark:border-slate-800">
          <p className="font-mono text-sm text-slate-500 dark:text-slate-400">{visiblePhone(user?.phone || '')}</p>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setSheet('details')}
              className="inline-flex min-h-[2.5rem] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-brand-700 hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-brand-900/30"
            >
              <UserIcon className="h-4 w-4" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => setSheet('password')}
              className="inline-flex min-h-[2.5rem] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <KeyIcon className="h-4 w-4" />
              Password
            </button>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-lg font-semibold">My vehicles</h2>
          <span className="text-sm text-slate-500 dark:text-slate-400">{vehicles.length}</span>
        </div>

        {vehicles.length === 0 ? (
          <div className="card px-4 py-6 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
              <CarIcon className="h-6 w-6" />
            </span>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
              No vehicles yet. Add your car or two-wheeler so neighbours can reach you.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {vehicles.map((vehicle) => (
              <li key={vehicle.id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <PlateBadge value={vehicle.vehicleNumber} size="sm" />
                    <p className="mt-2 truncate text-base font-semibold">
                      {vehicleTitle(vehicle)}
                      {vehicle.color ? (
                        <span className="font-normal text-slate-500 dark:text-slate-400">
                          {' '}
                          · {titleCase(vehicle.color)}
                        </span>
                      ) : null}
                    </p>
                    {vehicle.parkingSlot ? (
                      <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                        <MapPinIcon className="h-3.5 w-3.5" />
                        Slot {vehicle.parkingSlot}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingVehicle(vehicle);
                        setSheet('vehicle');
                      }}
                      className="grid h-11 w-11 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
                      aria-label={`Edit ${vehicle.vehicleNumber}`}
                    >
                      <EditIcon className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(vehicle)}
                      className="grid h-11 w-11 place-items-center rounded-xl text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-900/30"
                      aria-label={`Remove ${vehicle.vehicleNumber}`}
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

        {vehicleError ? <Alert tone="error">{vehicleError}</Alert> : null}

        <button
          type="button"
          onClick={() => {
            setEditingVehicle(null);
            setSheet('vehicle');
          }}
          className="btn-secondary w-full border-dashed"
        >
          <PlusIcon className="h-5 w-5" />
          Add a vehicle
        </button>
      </section>

      <button type="button" onClick={logout} className="btn-ghost w-full text-rose-600 dark:text-rose-300">
        <LogOutIcon />
        Sign out
      </button>

      <BottomSheet open={sheet === 'details'} title="My details" onClose={() => setSheet('')}>
        <form onSubmit={saveProfile} className="space-y-3">
          <TextInput
            id="profile-name"
            label="Full name"
            required
            value={profile.name}
            onChange={(event) => setProfile({ ...profile, name: event.target.value })}
          />
          <TextInput
            id="profile-email"
            label="Email (optional)"
            type="email"
            value={profile.email}
            onChange={(event) => setProfile({ ...profile, email: event.target.value })}
          />
          <TextInput
            id="profile-photo"
            label="Photo URL (optional)"
            placeholder="https://…"
            value={profile.photoUrl}
            onChange={(event) => setProfile({ ...profile, photoUrl: event.target.value })}
          />
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Your flat and wing can only be changed by the committee.
          </p>

          {profileState.error ? <Alert tone="error">{profileState.error}</Alert> : null}

          <button type="submit" className="btn-primary w-full" disabled={profileState.busy}>
            {profileState.busy ? <InlineSpinner /> : null}
            Save details
          </button>
        </form>
      </BottomSheet>

      <BottomSheet open={sheet === 'password'} title="Change password" onClose={() => setSheet('')}>
        <form onSubmit={changePassword} className="space-y-3">
          <Field label="Current password" htmlFor="current-password">
            <input
              id="current-password"
              type="password"
              autoComplete="current-password"
              required
              className="input"
              value={passwords.currentPassword}
              onChange={(event) => setPasswords({ ...passwords, currentPassword: event.target.value })}
            />
          </Field>
          <Field label="New password" htmlFor="new-password" hint="At least 8 characters">
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              className="input"
              value={passwords.newPassword}
              onChange={(event) => setPasswords({ ...passwords, newPassword: event.target.value })}
            />
          </Field>

          {passwordState.error ? <Alert tone="error">{passwordState.error}</Alert> : null}

          <button type="submit" className="btn-primary w-full" disabled={passwordState.busy}>
            {passwordState.busy ? <InlineSpinner /> : null}
            Update password
          </button>
        </form>
      </BottomSheet>

      {sheet === 'vehicle' ? (
        <VehicleForm
          token={token}
          vehicle={editingVehicle}
          onClose={() => setSheet('')}
          onSaved={async () => {
            await refresh();
            setSheet('');
            setEditingVehicle(null);
          }}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Remove this vehicle?"
        message={`${deleting ? prettyPlate(deleting.vehicleNumber) : ''} will no longer appear in the directory.`}
        confirmLabel="Remove"
        busy={deleteBusy}
        onConfirm={removeVehicle}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
