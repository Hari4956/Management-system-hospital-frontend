import React, { useState } from 'react';
import { Building2, Hash, Printer, Receipt, Bell, ShieldCheck, HardDrive, Palette } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import useAuth from '@/hooks/useAuth';
import usePermission from '@/hooks/usePermission';
import HospitalProfileForm from '@/features/settings/components/HospitalProfileForm';
import NumberSeriesPanel from '@/features/settings/components/NumberSeriesPanel';
import PrinterSettingsPanel from '@/features/settings/components/PrinterSettingsPanel';
import TaxSettingsPanel from '@/features/settings/components/TaxSettingsPanel';
import NotificationCenter from '@/features/settings/components/NotificationCenter';
import AuditLogTable from '@/features/settings/components/AuditLogTable';
import BackupManager from '@/features/settings/components/BackupManager';
import ApplicationPreferences from '@/features/settings/components/ApplicationPreferences';

const tabs = [
  { id: 'hospital', label: 'Hospital Profile', icon: Building2 },
  { id: 'numberSeries', label: 'Number Series', icon: Hash },
  { id: 'printer', label: 'Printer Settings', icon: Printer },
  { id: 'tax', label: 'Tax Settings', icon: Receipt },
  { id: 'notifications', label: 'Notification Center', icon: Bell, permission: 'notifications.manage' },
  { id: 'audit', label: 'Audit Logs', icon: ShieldCheck, permission: 'audit.view' },
  { id: 'backup', label: 'Backup & Restore', icon: HardDrive, permission: 'backup.manage' },
  { id: 'application', label: 'Application Settings', icon: Palette },
];

export const SettingsPage = () => {
  const { role } = useAuth();
  const { hasPermission } = usePermission();
  const visibleTabs = tabs.filter((t) => !t.permission || hasPermission(t.permission));
  const [selectedTab, setSelectedTab] = useState('hospital');
  const activeTab = visibleTabs.some((t) => t.id === selectedTab) ? selectedTab : visibleTabs[0]?.id;
  const setActiveTab = setSelectedTab;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
              Administration & System Settings
            </h2>
            <Badge variant="info" dot>{role}</Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage hospital configuration, number sequences, printers, taxes, notifications, audit logs, backups, and application preferences
          </p>
        </div>
      </div>

      {/* Settings Layout: Sidebar Tabs + Content */}
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Sidebar Tab Navigation */}
        <div className="lg:w-56 shrink-0 space-y-1">
          {visibleTabs.map((tab) => {
            const IconComp = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-left transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-primary-600 text-white font-bold shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <IconComp className="w-4 h-4 shrink-0" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Main Content Area */}
        <div className="flex-1 min-w-0">
          {activeTab === 'hospital' && <HospitalProfileForm />}
          {activeTab === 'numberSeries' && <NumberSeriesPanel />}
          {activeTab === 'printer' && <PrinterSettingsPanel />}
          {activeTab === 'tax' && <TaxSettingsPanel />}
          {activeTab === 'notifications' && <NotificationCenter />}
          {activeTab === 'audit' && <AuditLogTable />}
          {activeTab === 'backup' && <BackupManager />}
          {activeTab === 'application' && <ApplicationPreferences />}
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
