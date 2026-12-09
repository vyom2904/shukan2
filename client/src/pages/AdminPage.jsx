import { useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import OverviewTab from './admin/OverviewTab.jsx';
import MembersTab from './admin/MembersTab.jsx';
import VehiclesTab from './admin/VehiclesTab.jsx';
import ImportTab from './admin/ImportTab.jsx';
import ReportsTab from './admin/ReportsTab.jsx';
import AuditTab from './admin/AuditTab.jsx';
import InviteTab from './admin/InviteTab.jsx';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'members', label: 'Members' },
  { id: 'vehicles', label: 'Vehicles' },
  { id: 'import', label: 'Import / Export' },
  { id: 'reports', label: 'Reports' },
  { id: 'audit', label: 'Audit log' },
  { id: 'invite', label: 'Invite' },
];

export default function AdminPage() {
  const { token } = useAuth();
  const [tab, setTab] = useState('overview');

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Committee admin</h1>
        <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
          Manage residents, vehicles and access requests.
        </p>
      </div>

      <div className="-mx-4 overflow-x-auto px-4">
        <div className="flex w-max gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                tab === item.id
                  ? 'bg-white text-brand-700 shadow-sm dark:bg-slate-800 dark:text-brand-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
              aria-current={tab === item.id ? 'page' : undefined}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'overview' ? <OverviewTab token={token} onNavigate={setTab} /> : null}
      {tab === 'members' ? <MembersTab token={token} /> : null}
      {tab === 'vehicles' ? <VehiclesTab token={token} /> : null}
      {tab === 'import' ? <ImportTab token={token} /> : null}
      {tab === 'reports' ? <ReportsTab token={token} /> : null}
      {tab === 'audit' ? <AuditTab token={token} /> : null}
      {tab === 'invite' ? <InviteTab token={token} /> : null}
    </div>
  );
}
