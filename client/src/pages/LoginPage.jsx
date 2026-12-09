import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { Field } from '../components/Field.jsx';
import { CarIcon } from '../components/Icons.jsx';
import { InlineSpinner } from '../components/States.jsx';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(phone, password);
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-brand-600 via-brand-700 to-slate-950 px-4 pb-10 pt-[calc(3rem+env(safe-area-inset-top))]">
      <div className="mx-auto w-full max-w-md">
        <div className="flex items-center gap-3 text-white">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/15 backdrop-blur">
            <CarIcon className="h-7 w-7" />
          </span>
          <div>
            <p className="text-xl font-bold leading-tight">shukan2</p>
            <p className="text-sm text-white/70">Resident & vehicle directory</p>
          </div>
        </div>

        <div className="mt-8 rounded-2xl bg-white p-5 shadow-xl dark:bg-slate-900">
          <h1 className="text-2xl font-bold">Resident sign in</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            For approved residents of the society. New here?{' '}
            <Link to="/register" className="font-semibold text-brand-700 underline-offset-2 hover:underline dark:text-brand-300">
              Request access
            </Link>
          </p>

          <form onSubmit={submit} className="mt-5 space-y-4">
            <Field label="Phone number" htmlFor="login-phone">
              <input
                id="login-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                placeholder="98765 43210"
                className="input"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
              />
            </Field>

            <Field label="Password" htmlFor="login-password">
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  placeholder="Your password"
                  className="input pr-24"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute inset-y-0 right-1 my-1 rounded-lg px-3 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </Field>

            {error ? (
              <div role="alert" className="rounded-xl bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-800 dark:bg-rose-900/30 dark:text-rose-200">
                {error}
              </div>
            ) : null}

            <button type="submit" className="btn-primary w-full" disabled={busy}>
              {busy ? <InlineSpinner /> : null}
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
            Only approved residents can see contact numbers.
          </p>
        </div>

        {import.meta.env.DEV ? (
          <div className="mt-4 rounded-xl bg-white/10 p-3 text-center text-xs text-white/80 backdrop-blur">
            <p className="font-semibold">Demo accounts from the seed script</p>
            <p className="mt-1">Admin: 9876543210 · Admin@12345</p>
            <p>Resident: 9820011001 · Resident@123</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
