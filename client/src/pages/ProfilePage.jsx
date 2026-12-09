import { useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import { apiRequest } from '../lib/api.js';
import { initials, prettyPlate, roleLabel, VEHICLE_TYPES, vehicleTitle } from '../lib/format.js';
import { Alert, Field, TextInput } from '../components/Field.jsx';
import { InlineSpinner } from '../components/States.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { BikeIcon, CarIcon, LogOutIcon, PlusIcon, ScooterIcon, TrashIcon } from '../components/Icons.jsx';

function VehicleIcon({ type }) {
  const className = 'h-5 w-5 text-slate-400';
  if (type === 'bike') return <BikeIcon className={className} />;
  if (type === 'scooter') return <ScooterIcon className={className} />;
  return <CarIcon className={className} />;
}

const emptyVehicle = { vehicleNumber: '', type: 'car', make: '', model: '', color: '', parkingSlot: '' };

export default function ProfilePage() {
  const { user, token, logout, refresh } = useAuth();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
    photoUrl: user?.photoUrl || '',
  });
  const [profileState, setProfileState] = useState({ busy: false, message: '', error: '' });

  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [passwordState, setPasswordState] = useState({ busy: false, message: '', error: '' });

  const [vehicleModal, setVehicleModal] = useState(false);
  const [vehicleForm, setVehicleForm] = useState(emptyVehicle);
  const [vehicleState, setVehicleState] = useState({ busy: false, error: '' });
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const vehicles = user?.vehicles || [];

  async function saveProfile(event) {
    event.preventDefault();
    setProfileState({ busy: true, message: '', error: '' });
    try {
      await apiRequest('/auth/me', { method: 'PATCH', token, body: profile });
      await refresh();
      setProfileState({ busy: false, message: 'Profile saved', error: '' });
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
    } catch (error) {
      setPasswordState({ busy: false, message: '', error: error.message });
    }
  }

  async function addVehicle(event) {
    event.preventDefault();
    setVehicleState({ busy: true, error: '' });
    try {
      await apiRequest('/auth/me/vehicles', { method: 'POST', token, body: vehicleForm });
      await refresh();
      setVehicleForm(emptyVehicle);
      setVehicleModal(false);
      setVehicleState({ busy: false, error: '' });
    } catch (error) {
      setVehicleState({ busy: false, error: error.message });
    }
  }

  async function removeVehicle() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await apiRequest(`/auth/me/vehicles/${deleting.id}`, { method: 'DELETE', token });
      await refresh();
      setDeleting(null);
    } catch (error) {
      setVehicleState({ busy: false, error: error.message });
      setDeleting(null);
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="card flex items-center gap-3 p-4">
        {user?.photoUrl ? (
          <img src={user.photoUrl} alt="" className="h-16 w-16 rounded-full object-cover" />
        ) : (
          <span className="grid h-16 w-16 place-items-center rounded-full bg-brand-100 text-xl font-bold text-brand-700 dark:bg-brand-900/50 dark:text-brand-200">
            {initials(user?.name || '')}
          </span>
        )}
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold">{user?.name}</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Flat {user?.flatLabel} · {roleLabel(user?.role)}
            {user?.isAdmin ? ' · Committee admin' : ''}
          </p>
          <p className="font-mono text-sm text-slate-500 dark:text-slate-400">{user?.phone}</p>
        </div>
      </div>

      <section className="card p-4">
        <h2 className="text-lg font-semibold">My details</h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Your flat and wing can only be changed by the committee.
        </p>

        <form onSubmit={saveProfile} className="mt-3 space-y-3">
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

          {profileState.message ? <Alert tone="success">{profileState.message}</Alert> : null}
          {profileState.error ? <Alert tone="error">{profileState.error}</Alert> : null}

          <button type="submit" className="btn-primary w-full" disabled={profileState.busy}>
            {profileState.busy ? <InlineSpinner /> : null}
            Save details
          </button>
        </form>
      </section>

      <section className="card p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">My vehicles</h2>
          <button type="button" className="btn-secondary min-h-[2.5rem] px-3 text-sm" onClick={() => setVehicleModal(true)}>
            <PlusIcon className="h-4 w-4" />
            Add
          </button>
        </div>

        {vehicles.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            No vehicles yet. Add your car or two-wheeler so neighbours can reach you.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {vehicles.map((vehicle) => (
              <li key={vehicle.id} className="flex items-center gap-3 py-3">
                <VehicleIcon type={vehicle.type} />
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-sm font-bold tracking-wide">{prettyPlate(vehicle.vehicleNumber)}</p>
                  <p className="truncate text-sm text-slate-500 dark:text-slate-400">
                    {vehicleTitle(vehicle)}
                    {vehicle.parkingSlot ? ` · Slot ${vehicle.parkingSlot}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleting(vehicle)}
                  className="grid h-10 w-10 place-items-center rounded-xl text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-900/30"
                  aria-label={`Remove ${vehicle.vehicleNumber}`}
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}

        {vehicleState.error ? (
          <div className="mt-3">
            <Alert tone="error">{vehicleState.error}</Alert>
          </div>
        ) : null}
      </section>

      <section className="card p-4">
        <h2 className="text-lg font-semibold">Change password</h2>
        <form onSubmit={changePassword} className="mt-3 space-y-3">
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

          {passwordState.message ? <Alert tone="success">{passwordState.message}</Alert> : null}
          {passwordState.error ? <Alert tone="error">{passwordState.error}</Alert> : null}

          <button type="submit" className="btn-secondary w-full" disabled={passwordState.busy}>
            {passwordState.busy ? <InlineSpinner /> : null}
            Update password
          </button>
        </form>
      </section>

      <button type="button" onClick={logout} className="btn-ghost w-full text-slate-600">
        <LogOutIcon />
        Sign out
      </button>

      <Modal
        open={vehicleModal}
        title="Add a vehicle"
        description="It becomes searchable by all approved residents."
        onClose={() => setVehicleModal(false)}
      >
        <form onSubmit={addVehicle} className="space-y-3">
          <TextInput
            id="vehicle-number"
            label="Vehicle number"
            required
            placeholder="MH12 AB 4521"
            autoCapitalize="characters"
            value={vehicleForm.vehicleNumber}
            onChange={(event) => setVehicleForm({ ...vehicleForm, vehicleNumber: event.target.value })}
            hint="Spaces and dashes are fine — we store it normalized."
          />

          <div className="grid grid-cols-2 gap-3">
            <Field label="Type" htmlFor="vehicle-type">
              <select
                id="vehicle-type"
                className="input"
                value={vehicleForm.type}
                onChange={(event) => setVehicleForm({ ...vehicleForm, type: event.target.value })}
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
              value={vehicleForm.color}
              onChange={(event) => setVehicleForm({ ...vehicleForm, color: event.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <TextInput
              id="vehicle-make"
              label="Make"
              placeholder="Maruti"
              value={vehicleForm.make}
              onChange={(event) => setVehicleForm({ ...vehicleForm, make: event.target.value })}
            />
            <TextInput
              id="vehicle-model"
              label="Model"
              placeholder="Swift"
              value={vehicleForm.model}
              onChange={(event) => setVehicleForm({ ...vehicleForm, model: event.target.value })}
            />
          </div>

          <TextInput
            id="vehicle-slot"
            label="Parking slot (optional)"
            placeholder="B-12"
            value={vehicleForm.parkingSlot}
            onChange={(event) => setVehicleForm({ ...vehicleForm, parkingSlot: event.target.value })}
          />

          {vehicleState.error ? <Alert tone="error">{vehicleState.error}</Alert> : null}

          <button type="submit" className="btn-primary w-full" disabled={vehicleState.busy}>
            {vehicleState.busy ? <InlineSpinner /> : null}
            Add vehicle
          </button>
        </form>
      </Modal>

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
