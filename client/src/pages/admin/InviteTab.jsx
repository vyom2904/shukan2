import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { apiRequest } from '../../lib/api.js';
import { Alert } from '../../components/Field.jsx';
import { InlineSpinner } from '../../components/States.jsx';
import { CopyIcon, DownloadIcon, WhatsAppIcon } from '../../components/Icons.jsx';

export default function InviteTab({ token }) {
  const [invite, setInvite] = useState(null);
  const [qr, setQr] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    apiRequest('/admin/invite', { token })
      .then(async (data) => {
        if (cancelled) return;
        setInvite(data);
        const dataUrl = await QRCode.toDataURL(data.registerUrl, {
          width: 640,
          margin: 1,
          errorCorrectionLevel: 'M',
          color: { dark: '#0f172a', light: '#ffffff' },
        });
        if (!cancelled) setQr(dataUrl);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function copyLink() {
    if (!invite?.registerUrl) return;
    try {
      await navigator.clipboard.writeText(invite.registerUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not copy automatically — long-press the link to copy it.');
    }
  }

  if (error && !invite) {
    return <Alert tone="error">{error}</Alert>;
  }

  if (!invite) {
    return (
      <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
        <InlineSpinner /> Preparing invite…
      </div>
    );
  }

  const shareText = `Join our society directory on SocietyConnect. Register here and the committee will approve your access: ${invite.registerUrl}`;

  return (
    <div className="space-y-4">
      <section className="card p-4">
        <h2 className="text-lg font-semibold">One link for the WhatsApp group</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Send this to the society group. Residents register themselves and appear in your pending list for approval —
          nobody gets access without you.
        </p>

        <div className="mt-3 flex gap-2">
          <input readOnly value={invite.registerUrl} className="input font-mono text-xs" aria-label="Invite link" />
          <button type="button" className="btn-secondary shrink-0 px-4" onClick={copyLink} aria-label="Copy invite link">
            <CopyIcon className="h-4 w-4" />
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        <a
          href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn mt-3 w-full bg-[#25d366] text-slate-900 hover:bg-[#1fbe5b]"
        >
          <WhatsAppIcon />
          Share on WhatsApp
        </a>
      </section>

      <section className="card p-4 text-center">
        <h2 className="text-lg font-semibold">QR code for the notice board</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Print this and put it in the lift or at the gate.
        </p>

        <div className="mx-auto mt-4 w-full max-w-[16rem] overflow-hidden rounded-xl bg-white p-2 shadow-sm">
          {qr ? (
            <img src={qr} alt="QR code that opens the SocietyConnect registration page" className="w-full" />
          ) : (
            <div className="aspect-square animate-pulse rounded bg-slate-100" />
          )}
        </div>

        {qr ? (
          <a href={qr} download="societyconnect-invite-qr.png" className="btn-secondary mt-4">
            <DownloadIcon />
            Download QR code
          </a>
        ) : null}

        {salientWarning(invite.registerUrl) ? (
          <p className="mt-3 text-xs font-medium text-amber-700 dark:text-amber-300">{salientWarning(invite.registerUrl)}</p>
        ) : null}
      </section>
    </div>
  );
}

/** Reminds the admin to set PUBLIC_APP_URL before printing a localhost link. */
function salientWarning(url) {
  try {
    const { hostname } = new URL(url);
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return 'This link points at localhost. Set PUBLIC_APP_URL on the server (or CLIENT_ORIGINS in production) so the QR code works for residents.';
    }
  } catch {
    return 'This invite link looks invalid.';
  }
  return '';
}
