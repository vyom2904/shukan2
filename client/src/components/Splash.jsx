import { CarIcon } from './Icons.jsx';

export default function Splash() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-slate-50 dark:bg-slate-950">
      <div className="grid h-16 w-16 place-items-center rounded-2xl bg-brand-600 text-white shadow-lg">
        <CarIcon className="h-8 w-8" />
      </div>
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Loading SocietyConnect…</p>
    </div>
  );
}
