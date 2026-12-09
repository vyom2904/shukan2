import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../lib/auth.jsx';
import { useTheme } from '../lib/theme.jsx';
import { roleLabel } from '../lib/format.js';
import { CarIcon, LogOutIcon, MoonIcon, SearchIcon, ShieldIcon, SunIcon, UserIcon } from './Icons.jsx';
import Avatar from './ui/Avatar.jsx';

function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      className="grid h-11 w-11 place-items-center rounded-2xl text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
    >
      {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}

function AccountMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onClick = (event) => {
      if (!boxRef.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={boxRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className="grid h-11 w-11 place-items-center rounded-full"
      >
        <Avatar name={user?.name} photoUrl={user?.photoUrl} size="sm" />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className="absolute right-0 top-14 z-40 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lift dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="px-3 py-2">
              <p className="truncate text-sm font-semibold">{user?.name}</p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                Flat {user?.flatLabel} · {roleLabel(user?.role)}
              </p>
            </div>
            <div className="my-1 h-px bg-slate-100 dark:bg-slate-800" />
            <Link
              to="/profile"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex min-h-[2.75rem] items-center gap-2 rounded-xl px-3 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <UserIcon className="h-4 w-4" />
              My profile
            </Link>
            {user?.isAdmin ? (
              <Link
                to="/admin"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex min-h-[2.75rem] items-center gap-2 rounded-xl px-3 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ShieldIcon className="h-4 w-4" />
                Admin panel
              </Link>
            ) : null}
            <button
              type="button"
              role="menuitem"
              onClick={logout}
              className="flex min-h-[2.75rem] w-full items-center gap-2 rounded-xl px-3 text-sm font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-900/30"
            >
              <LogOutIcon className="h-4 w-4" />
              Sign out
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

const tabClass = ({ isActive }) =>
  `flex flex-1 flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-semibold transition ${
    isActive
      ? 'text-brand-600 dark:text-brand-400'
      : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
  }`;

const sideClass = ({ isActive }) =>
  `flex min-h-[3rem] items-center gap-3 rounded-2xl px-3 text-sm font-semibold transition ${
    isActive
      ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200'
      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
  }`;

export default function Layout({ children }) {
  const { user } = useAuth();
  const location = useLocation();

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/85">
        {/* The status bar band is a touch darker, so the two areas read as separate. */}
        <div
          aria-hidden="true"
          className="bg-slate-100/90 dark:bg-slate-900/90"
          style={{ height: 'env(safe-area-inset-top)' }}
        />
        <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-1.5">
            <Link to="/" className="flex items-center gap-2.5" aria-label="shukan2 home">
              <span className="grid h-10 w-10 place-items-center rounded-2xl bg-brand-600 text-white shadow-sm">
                <CarIcon className="h-5 w-5" />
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
            <AccountMenu />
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-5xl">
        <aside className="sticky top-[4.5rem] hidden h-[calc(100dvh-4.5rem)] w-56 shrink-0 flex-col gap-1 px-3 py-6 md:flex">
          <NavLink to="/" end className={sideClass}>
            <SearchIcon className="h-5 w-5" />
            Search
          </NavLink>
          <NavLink to="/profile" className={sideClass}>
            <UserIcon className="h-5 w-5" />
            My profile
          </NavLink>
          {user?.isAdmin ? (
            <NavLink to="/admin" className={sideClass}>
              <ShieldIcon className="h-5 w-5" />
              Admin
            </NavLink>
          ) : null}
        </aside>

        <main key={location.pathname} className="w-full min-w-0 flex-1 px-4 pb-28 pt-4 md:pb-10">
          {children}
        </main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95 md:hidden"
        aria-label="Main navigation"
      >
        <div className="mx-auto flex max-w-2xl gap-1 px-3 py-1.5">
          <NavLink to="/" className={tabClass} end>
            <SearchIcon />
            Search
          </NavLink>
          <NavLink to="/profile" className={tabClass}>
            <UserIcon />
            My profile
          </NavLink>
          {user?.isAdmin ? (
            <NavLink to="/admin" className={tabClass}>
              <ShieldIcon />
              Admin
            </NavLink>
          ) : null}
        </div>
      </nav>
    </div>
  );
}
