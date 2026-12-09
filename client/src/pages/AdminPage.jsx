import { useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import OverviewTab from './admin/OverviewTab.jsx';
import MembersTab from './admin/MembersTab.jsx';
import VehiclesTab from './admin/VehiclesTab.jsx';
import ImportTab from './admin/ImportTab.jsx';
import ReportsTab from './admin/ReportsTab.jsx';
import AuditTab from './admin/AuditTab.jsx';
import InviteTab from './admin/InviteTab.jsx';
import Segmented from '../components/ui/Segmented.jsx';
import {
  CarIcon,
  ClipboardIcon,
  DashboardIcon,
  InboxIcon,
  QrIcon,
  ShieldAlertIcon,
  UsersIcon,
} from '../components/Icons.jsx';

const TABS = [
  { id: 'overview', label: 'Overview', icon: DashboardIcon },
  { id: 'members', label: 'Members', icon: UsersIcon },
  { id: 'vehicles', label: 'Vehicles', icon: CarIcon },
  { id: 'import', label: 'Import', icon: ClipboardIcon },
  { id: 'reports', label: 'Reports', icon: InboxIcon },
  { id: 'audit', label: 'Audit', icon: ShieldAlertIcon },
  { id: 'invite', label: 'Invite', icon: QrIcon },
];

export default function AdminPage() {
  const { token } = useAuth();
  const [tab, setTab] = useState('overview');

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold leading-tight">Committee admin</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">Manage residents, vehicles and access requests.</p>
      </div>

      <Segmented items={TABS} value={tab} onChange={setTab} ariaLabel="Admin sections" />

      <div role="tabpanel">
        {tab === 'overview' ? <OverviewTab token={token} onNavigate={setTab} /> : null}
        {tab === 'members' ? <MembersTab token={token} /> : null}
        {tab === 'vehicles' ? <VehiclesTab token={token} /> : null}
        {tab === 'import' ? <ImportTab token={token} /> : null}
        {tab === 'reports' ? <ReportsTab token={token} /> : null}
        {tab === 'audit' ? <AuditTab token={token} /> : null}
        {tab === 'invite' ? <InviteTab token={token} /> : null}
      </div>
    </div>
  );
}
