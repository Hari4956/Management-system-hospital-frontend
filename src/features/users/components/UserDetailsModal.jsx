import React from 'react';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { History, UserRound } from 'lucide-react';
import { formatDate } from '@/utils/dateFormatter';

export const UserDetailsModal = ({ isOpen, onClose, userData, auditLogs = [] }) => {
  if (!userData) return null;

  const roleName = userData.roleId ? (typeof userData.roleId === 'object' ? userData.roleId.roleName : 'User') : 'User';
  const rolePermissions = userData.roleId && typeof userData.roleId === 'object' ? userData.roleId.permissions : [];

  return (
    <Modal
      icon={UserRound}
      isOpen={isOpen}
      onClose={onClose}
      title={`Employee Profile - ${userData.name}`}
      subtitle={`ID: ${userData.employeeId || 'EMP-1001'}`}
      maxWidth="max-w-2xl"
      footer={
        <Button size="sm" onClick={onClose}>
          Close Details
        </Button>
      }
    >
      <div className="space-y-6">
        {/* Top Info Banner */}
        <div className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
          <div className="w-16 h-16 rounded-full bg-primary-600 text-white font-extrabold text-xl flex items-center justify-center shrink-0 shadow-md">
            {userData.name.substring(0, 2).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">{userData.name}</h3>
              <Badge variant={userData.status === 'Active' ? 'success' : 'danger'} dot>
                {userData.status}
              </Badge>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{userData.email}</p>
            <div className="flex items-center gap-3 mt-2 text-xs font-semibold">
              <span className="text-primary-600 dark:text-primary-400 font-bold">{roleName} Role</span>
              <span className="text-slate-400">•</span>
              <span className="text-slate-600 dark:text-slate-300">{userData.department || 'General'} Department</span>
            </div>
          </div>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400 font-medium">Phone Number</span>
            <p className="font-bold text-slate-800 dark:text-slate-200">{userData.phone || 'N/A'}</p>
          </div>
          <div className="p-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400 font-medium">Last Login Timestamp</span>
            <p className="font-bold text-slate-800 dark:text-slate-200">
              {userData.lastLogin ? formatDate(userData.lastLogin, 'datetime') : 'No logins recorded yet'}
            </p>
          </div>
          <div className="p-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400 font-medium">Account Created</span>
            <p className="font-bold text-slate-800 dark:text-slate-200">{formatDate(userData.createdAt, 'medium')}</p>
          </div>
          <div className="p-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
            <span className="text-slate-400 font-medium">Granted Permission Scope</span>
            <p className="font-bold text-primary-600 dark:text-primary-400">
              {rolePermissions.includes('*') ? 'All Permissions (*)' : `${rolePermissions.length} Active Keys`}
            </p>
          </div>
        </div>

        {/* Audit Log History */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100">
            <History className="w-4 h-4 text-primary-500" />
            <span>Administrative Audit History</span>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 max-h-40 overflow-y-auto space-y-2">
            {auditLogs.length > 0 ? (
              auditLogs.map((log, idx) => (
                <div key={idx} className="flex items-start justify-between text-[11px] pb-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0">
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{log.action}</span>
                    <p className="text-slate-500 dark:text-slate-400">
                      By {log.performedBy?.name || 'System Admin'}
                    </p>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">{formatDate(log.createdAt, 'datetime')}</span>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 text-center py-2">No audit log history recorded yet</p>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default UserDetailsModal;
