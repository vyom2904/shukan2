import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { DownloadIcon, PhoneDeviceIcon, XIcon } from './Icons.jsx';

const DISMISS_KEY = 'sc_install_dismissed';

function isIos() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
}

function isStandalone() {
  return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

/**
 * Short "add to home screen" prompt.
 * Android/Chrome: uses the browser install event.
 * iPhone/Safari: shows the two taps, because iOS has no install event.
 */
export default function InstallBanner() {
  const [deferred, setDeferred] = useState(null);
  const [mode, setMode] = useState(''); // 'prompt' | 'ios'
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isStandalone() || localStorage.getItem(DISMISS_KEY) === '1') return undefined;

    const onPrompt = (event) => {
      event.preventDefault();
      setDeferred(event);
      setMode('prompt');
    };
    const onInstalled = () => setMode('');

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);

    if (isIos()) setMode('ios');

    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, '1');
    setMode('');
  }

  async function install() {
    if (!deferred) return;
    setBusy(true);
    try {
      deferred.prompt();
      await deferred.userChoice;
    } finally {
      setBusy(false);
      setDeferred(null);
      dismiss();
    }
  }

  return (
    <AnimatePresence>
      {mode ? (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="mb-4 flex items-start gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-3.5 text-brand-900 dark:border-brand-900/60 dark:bg-brand-900/25 dark:text-brand-100"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-600 text-white">
            <PhoneDeviceIcon className="h-5 w-5" />
          </span>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Install Shukan2 on this phone</p>
            <p className="mt-0.5 text-xs leading-relaxed opacity-90">
              {mode === 'ios'
                ? 'Tap Share, then “Add to Home Screen”. It opens full screen, like an app.'
                : 'One tap to add it to your home screen. It opens full screen and keeps the last search offline.'}
            </p>

            {mode === 'prompt' ? (
              <button
                type="button"
                onClick={install}
                disabled={busy}
                className="mt-2 inline-flex min-h-[2.5rem] items-center gap-1.5 rounded-xl bg-brand-600 px-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
              >
                <DownloadIcon className="h-4 w-4" />
                {busy ? 'Opening…' : 'Install app'}
              </button>
            ) : null}
          </div>

          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss install banner"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-brand-800/70 hover:bg-brand-100 dark:text-brand-200/80 dark:hover:bg-brand-900/40"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
