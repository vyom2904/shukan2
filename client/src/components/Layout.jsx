import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { useTheme } from '../lib/theme.jsx';
import { initials } from '../lib/format.js';
import { CarIcon, MoonIcon, SearchIcon, ShieldIcon, SunIcon, UserIcon } from './Icons.jsx';

function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      className="grid h-11 w-11 place-items-center rounded-xl text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
    >
      {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}

const navItem = ({ isActive }) =>
  `flex flex-1 flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-semibold transition ${
    isActive
      ? 'text-brand-600 dark:text-brand-400'
      : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
  }`;

export default function Layout({ children }) {
  const { user } = useAuth();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 pt-[env(safe-area-inset-top)] backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-2.5">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-600 text-white shadow-sm">
              <CarIcon />
            </span>
            <span className="leading-tight">
              <span className="block text-base font-bold">shukan2</span>
              <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Society directory
              </span>
            </span>
          </Link>

          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
            {user?.isAdmin && (
              <Link
                to="/admin"
                className="grid h-11 w-11 place-items-center rounded-xl text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Admin panel"
                title="Admin panel"
              >
                <ShieldIcon />
              </Link>
            )}
            <Link
              to="/profile"
              className="grid h-11 w-11 place-items-center rounded-full bg-brand-100 text-sm font-bold text-brand-700 dark:bg-brand-900/50 dark:text-brand-200"
              aria-label="My profile"
              title={user?.name || 'My profile'}
            >
              {user?.name ? initials(user.name) : <UserIcon />}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-28 pt-4">{children}</main>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-slate-800 dark:bg-slate-950/95"
        aria-label="Main navigation"
      >
        <div className="mx-auto flex max-w-2xl gap-1 px-3 py-1.5">
          <NavLink to="/" className={navItem} end>
            <SearchIcon />
            Search
          </NavLink>
          <NavLink to="/profile" className={navItem}>
            <UserIcon />
            My profile
          </NavLink>
          {user?.isAdmin && (
            <NavLink to="/admin" className={navItem}>
              <ShieldIcon />
              Admin
            </NavLink>
          )}
        </div>
      </nav>
    </div>
  );
}
