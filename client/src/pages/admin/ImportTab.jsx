import { useState } from 'react';
import { apiRequest, downloadCsv } from '../../lib/api.js';
import { Alert } from '../../components/Field.jsx';
import { InlineSpinner } from '../../components/States.jsx';
import { DownloadIcon, UploadIcon } from '../../components/Icons.jsx';

export default function ImportTab({ token }) {
  const [csv, setCsv] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState(null);

  async function handleFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('Please keep the file under 2 MB (about 500 rows).');
      return;
    }
    const text = await file.text();
    setCsv(text);
    setError('');
    event.target.value = '';
  }

  async function runImport(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setSummary(null);
    try {
      const data = await apiRequest('/admin/import', { method: 'POST', token, body: { csv } });
      setSummary(data.summary);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <section className="card p-4">
        <h2 className="text-lg font-semibold">Bulk import</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Upload a CSV (Excel: <em>File → Save as → CSV</em>) with one row per vehicle. A member with two cars appears
          on two rows — they are merged by phone number.
        </p>

        <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
          <p className="font-semibold text-slate-700 dark:text-slate-200">Required columns</p>
          <p className="mt-1 font-mono">name, phone, flatNumber, wing, role</p>
          <p className="mt-1">
            Flats must exist: A/B use `101`–`404` (4 floors × 4 flats), C uses `1`–`5`, D uses `1`–`10`.
          </p>
          <p className="mt-1 font-semibold text-slate-700 dark:text-slate-200">Vehicle columns (optional)</p>
          <p className="mt-1 font-mono">vehicleNumber, vehicleType, make, model, color, parkingSlot</p>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-secondary text-sm"
            onClick={() => downloadCsv('/admin/import/template', 'societyconnect-import-template.csv', token)}
          >
            <DownloadIcon className="h-4 w-4" />
            Download template
          </button>
          <label className="btn-secondary cursor-pointer text-sm">
            <UploadIcon className="h-4 w-4" />
            Choose CSV file
            <input type="file" accept=".csv,text/csv" className="sr-only" onChange={handleFile} />
          </label>
        </div>

        <form onSubmit={runImport} className="mt-3 space-y-3">
          <label className="label" htmlFor="csv-data">
            Or paste CSV data
          </label>
          <textarea
            id="csv-data"
            className="input min-h-[10rem] font-mono text-xs"
            placeholder={'name,phone,flatNumber,wing,role,vehicleNumber\nRamesh Pawar,9820098200,204,B,owner,MH12AB4521'}
            value={csv}
            onChange={(event) => setCsv(event.target.value)}
          />

          {error ? <Alert tone="error">{error}</Alert> : null}

          <button type="submit" className="btn-primary w-full" disabled={busy || !csv.trim()}>
            {busy ? <InlineSpinner /> : <UploadIcon />}
            {busy ? 'Importing…' : 'Import members and vehicles'}
          </button>
        </form>

        {summary ? (
          <div className="mt-3 space-y-2">
            <Alert tone="success">
              Import finished: {summary.membersCreated} new members, {summary.membersUpdated} updated,{' '}
              {summary.vehiclesAdded + summary.vehiclesUpdated} vehicles saved.
            </Alert>
            {summary.errors?.length ? (
              <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-900/25 dark:text-amber-200">
                <p className="font-semibold">{summary.errors.length} rows skipped</p>
                <ul className="mt-1 max-h-40 space-y-1 overflow-y-auto">
                  {summary.errors.map((row) => (
                    <li key={row.line}>
                      Line {row.line}: {row.message}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      <section className="card p-4">
        <h2 className="text-lg font-semibold">Export</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Downloads contain phone numbers. Keep the file private — every export is recorded in the audit log.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => downloadCsv('/admin/export?type=members', 'societyconnect-members.csv', token)}
          >
            <DownloadIcon className="h-4 w-4" />
            Members CSV
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => downloadCsv('/admin/export?type=vehicles', 'societyconnect-vehicles.csv', token)}
          >
            <DownloadIcon className="h-4 w-4" />
            Vehicles CSV
          </button>
        </div>
      </section>
    </div>
  );
}
