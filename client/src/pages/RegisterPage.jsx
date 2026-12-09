import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../lib/auth.jsx';
import { TextInput } from '../components/Field.jsx';
import FlatPicker from '../components/FlatPicker.jsx';
import { ArrowLeftIcon, CarIcon, CheckCircleIcon, ShieldIcon } from '../components/Icons.jsx';
import { InlineSpinner } from '../components/States.jsx';
import { MEMBER_ROLES } from '../lib/format.js';

const emptyForm = {
  name: '',
  phone: '',
  password: '',
  confirmPassword: '',
  flatNumber: '',
  wing: '',
  role: 'owner',
  email: '',
};

export default function RegisterPage() {
  const { register } = useAuth();
  const [searchParams] = useSearchParams();
  const invited = searchParams.get('invite') === 'society';

  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('The two passwords do not match');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    if (!form.wing || !form.flatNumber) {
      setError('Choose your block and flat number');
      return;
    }

    setBusy(true);
    try {
      await register({
        name: form.name,
        phone: form.phone,
        password: form.password,
        flatNumber: form.flatNumber,
        wing: form.wing,
        role: form.role,
        email: form.email,
      });
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="card w-full max-w-md p-6 text-center"
        >
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300">
            <CheckCircleIcon className="h-8 w-8" />
          </span>
          <h1 className="mt-4 text-2xl font-bold">Request sent</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Your registration is waiting for approval by the society committee. Once approved you can sign in with your
            phone number and password.
          </p>
          <p className="mt-3 rounded-2xl bg-slate-100 px-3 py-2 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            This usually takes a few hours. Ask the secretary if it is urgent.
          </p>
          <Link to="/login" className="btn-primary mt-5 w-full">
            Back to sign in
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-slate-50 px-4 pb-10 pt-[calc(1.5rem+env(safe-area-inset-top))] dark:bg-slate-950">
      <div className="mx-auto w-full max-w-md">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-brand-600 text-white">
            <CarIcon className="h-5 w-5" />
          </span>
          <div>
            <p className="text-base font-bold leading-tight">shukan2</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Society directory</p>
          </div>
        </div>

        <Link
          to="/login"
          className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 dark:text-brand-300"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Back to sign in
        </Link>

        <h1 className="mt-3 text-3xl font-bold">Join the directory</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          {invited
            ? 'You opened the society invite link. Fill in your details and the committee will approve you.'
            : 'Register with your society details. The committee verifies every request before the directory unlocks.'}
        </p>

        <form onSubmit={submit} className="card mt-5 space-y-4 p-5">
          <TextInput
            id="reg-name"
            label="Full name"
            required
            autoComplete="name"
            placeholder="As registered with the society"
            value={form.name}
            onChange={update('name')}
          />

          <FlatPicker
            idPrefix="reg-flat"
            wing={form.wing}
            flatNumber={form.flatNumber}
            onChange={({ wing, flatNumber }) => setForm((current) => ({ ...current, wing, flatNumber }))}
          />

          <div>
            <label className="label" htmlFor="reg-role">
              I am
            </label>
            <select id="reg-role" className="input" value={form.role} onChange={update('role')}>
              {MEMBER_ROLES.map((role) => (
                <option key={role.value} value={role.value}>
                  {role.label}
                </option>
              ))}
            </select>
          </div>

          <TextInput
            id="reg-phone"
            label="Phone number"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            placeholder="98765 43210"
            hint="This is the number other residents will call if your car is blocking theirs."
            value={form.phone}
            onChange={update('phone')}
          />

          <TextInput
            id="reg-email"
            label="Email (optional)"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={update('email')}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextInput
              id="reg-password"
              label="Password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              hint="At least 8 characters"
              value={form.password}
              onChange={update('password')}
            />
            <TextInput
              id="reg-confirm"
              label="Confirm password"
              type="password"
              autoComplete="new-password"
              required
              value={form.confirmPassword}
              onChange={update('confirmPassword')}
            />
          </div>

          <div className="rounded-2xl bg-slate-100 p-3 text-xs leading-relaxed text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <p className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
              <ShieldIcon className="h-4 w-4" /> Privacy note
            </p>
            <p className="mt-1">
              Your name, flat, vehicle numbers and phone number are visible only to signed-in residents who have been
              approved by the committee. They are never shown on the public internet, and only committee admins can
              export the directory. You can ask the committee to correct or delete your details at any time.
            </p>
          </div>

          {error ? (
            <div
              role="alert"
              className="rounded-2xl bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-800 dark:bg-rose-900/30 dark:text-rose-200"
            >
              {error}
            </div>
          ) : null}

          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy ? <InlineSpinner /> : null}
            {busy ? 'Sending request…' : 'Request access'}
          </button>
        </form>
      </div>
    </div>
  );
}
