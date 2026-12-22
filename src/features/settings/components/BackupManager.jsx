import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { HardDrive, RotateCcw, Plus } from 'lucide-react';
import settingsService from '../services/settingsService';
import { showToast } from '@/utils/toastUtility';
import { formatDate } from '@/utils/dateFormatter';
import { getErrorMessage } from '@/utils/apiHelper';

export const BackupManager = () => {
  const [backups, setBackups] = useState([]);
  const [isCreating, setIsCreating] = useState(false);
  const [restoreTarget, setRestoreTarget] = useState(null);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [isRestoring, setIsRestoring] = useState(false);

  const fetchBackups = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const response = await settingsService.getBackupHistory();
      setBackups(Array.isArray(response?.data) ? response.data : []);
    } catch (error) {
      setBackups([]);
      setLoadError(getErrorMessage(error, 'Failed to load backup history'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBackups();
  }, [fetchBackups]);

  const handleCreateBackup = async () => {
    setIsCreating(true);
    try {
      const response = await settingsService.createBackup();
      if (!response?.success) throw new Error(response?.message || 'Backup failed');
      showToast.success(response.message || 'Manual backup completed successfully');
      fetchBackups();
    } catch (error) {
      showToast.error(getErrorMessage(error, 'Backup failed'));
      fetchBackups();
    } finally {
      setIsCreating(false);
    }
  };

  const handleConfirmRestore = async () => {
    if (!restoreTarget) return;
    setIsRestoring(true);
    try {
      const response = await settingsService.restoreBackup(restoreTarget._id);
      if (!response?.success) throw new Error(response?.message || 'Restore failed');
      showToast.success(response.message || `Restored from "${restoreTarget.backupName}"`);
      setRestoreTarget(null);
      fetchBackups();
    } catch (error) {
      showToast.error(getErrorMessage(error, 'Restore failed'));
    } finally {
      setIsRestoring(false);
    }
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-extrabold flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-primary-600" />
            Backup & Restore Manager
          </CardTitle>
          <Button size="sm" onClick={handleCreateBackup} isLoading={isCreating} leftIcon={Plus}>
            Create Manual Backup
          </Button>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-3 py-2.5">Backup Name</th>
                  <th className="px-3 py-2.5">Size</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Created By</th>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                {isLoading && (
                  <tr>
                    <td colSpan={6} className="px-3 py-6 text-center text-slate-500">Loading backups...</td>
                  </tr>
                )}
                {!isLoading && loadError && (
                  <tr>
                    <td colSpan={6} className="px-3 py-6 text-center text-rose-600 dark:text-rose-400">{loadError}</td>
                  </tr>
                )}
                {!isLoading && !loadError && backups.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-3 py-6 text-center text-slate-500">No backups yet.</td>
                  </tr>
                )}
                {!isLoading && backups.map((bk) => (
                  <tr key={bk._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2 font-mono font-bold text-slate-900 dark:text-slate-100 text-[11px]">{bk.backupName}</td>
                    <td className="px-3 py-2 font-mono text-slate-600">{bk.fileSize || '—'}</td>
                    <td className="px-3 py-2">
                      <Badge variant={bk.status === 'Completed' ? 'success' : 'danger'} dot>{bk.status}</Badge>
                    </td>
                    <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{bk.createdBy?.name || '—'}</td>
                    <td className="px-3 py-2 font-mono text-slate-500">{bk.createdAt ? formatDate(bk.createdAt, 'short') : '—'}</td>
                    <td className="px-3 py-2 text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="p-1 text-amber-600"
                          title="Restore from Backup"
                          isDisabled={bk.status !== 'Completed'}
                          onClick={() => setRestoreTarget(bk)}
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <ConfirmationDialog
        isOpen={!!restoreTarget}
        onClose={() => !isRestoring && setRestoreTarget(null)}
        onConfirm={handleConfirmRestore}
        isLoading={isRestoring}
        title="Confirm Database Restore"
        message={`Are you sure you want to restore from backup "${restoreTarget?.backupName}"? This will overwrite current data with the backup snapshot. This action cannot be undone.`}
        isDanger
        confirmLabel="Restore Backup"
      />
    </>
  );
};

export default BackupManager;
