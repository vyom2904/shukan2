import { useState } from 'react';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { plateForSearch, prettyPlate } from '../lib/format.js';
import { Alert } from './Field.jsx';
import { InlineSpinner } from './States.jsx';
import { AlertIcon } from './Icons.jsx';

export default function ReportUnknown({ vehicleNumber, onReported }) {
  const { token } = useAuth();
  const [note, setNote] = useState('');
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');

  const plate = prettyPlate(plateForSearch(vehicleNumber));

  async function submit(event) {
    event.preventDefault();
    setStatus('sending');
    setMessage('');
    try {
      const data = await apiRequest('/reports', {
        method: 'POST',
        token,
        body: {
          vehicleNumber: plateForSearch(vehicleNumber),
          note: note.trim() || `Vehicle ${plate} is not in the directory. It may be a visitor.`,
        },
      });
      setStatus('sent');
      setMessage(data.message || 'Report sent to the committee.');
      onReported?.();
    } catch (error) {
      setStatus('error');
      setMessage(error.message);
    }
  }

  if (status === 'sent') {
    return (
      <div className="mt-4">
        <Alert tone="success">{message}</Alert>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-left dark:border-amber-900/50 dark:bg-amber-900/20">
      <p className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
        <AlertIcon className="h-4 w-4" />
        Report this vehicle to the committee
      </p>
      <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">
        The secretary will see <span className="font-mono font-semibold">{plate || 'this number'}</span> and can add it
        to the visitor register.
      </p>

      <label className="label mt-3 text-amber-900 dark:text-amber-200" htmlFor="report-note">
        Note for the admin (optional)
      </label>
      <textarea
        id="report-note"
        rows={2}
        className="input text-sm"
        placeholder="e.g. Parked in front of B wing gate since 8 am"
        value={note}
        maxLength={500}
        onChange={(event) => setNote(event.target.value)}
      />

      {status === 'error' ? (
        <p className="mt-2 text-xs font-medium text-rose-700 dark:text-rose-300">{message}</p>
      ) : null}

      <button type="submit" className="btn-secondary mt-3 w-full" disabled={status === 'sending'}>
        {status === 'sending' ? <InlineSpinner /> : null}
        {status === 'sending' ? 'Sending…' : 'Report to admin'}
      </button>
    </form>
  );
}
