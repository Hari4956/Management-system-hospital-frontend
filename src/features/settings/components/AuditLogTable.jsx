import React, { useState, useEffect, useRef } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Pagination } from '@/components/ui/Pagination';
import { Search, ShieldCheck } from 'lucide-react';
import settingsService from '../services/settingsService';
import { formatDate } from '@/utils/dateFormatter';
import { getErrorMessage } from '@/utils/apiHelper';

export const AuditLogTable = () => {
  const [logs, setLogs] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 15 });

  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // Reset to page 1 whenever the search term changes
  useEffect(() => {
    setPagination((prev) => (prev.page === 1 ? prev : { ...prev, page: 1 }));
  }, [debouncedSearch]);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    const fetchLogs = async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const params = { page: pagination.page, limit: pagination.limit };
        if (debouncedSearch) params.search = debouncedSearch;
        const response = await settingsService.getAuditLogs(params);
        if (requestId !== requestIdRef.current) return;
        setLogs(Array.isArray(response?.data) ? response.data : []);
        if (response?.meta) {
          setPagination((prev) => ({
            ...prev,
            total: response.meta.total ?? 0,
            totalPages: response.meta.totalPages || 1,
          }));
        }
      } catch (error) {
        if (requestId !== requestIdRef.current) return;
        setLogs([]);
        setLoadError(getErrorMessage(error, 'Failed to load audit logs'));
      } finally {
        if (requestId === requestIdRef.current) setIsLoading(false);
      }
    };
    fetchLogs();
  }, [debouncedSearch, pagination.page, pagination.limit]);

  const getActionColor = (action) => {
    if (!action) return 'default';
    if (action.includes('Created') || action.includes('Completed')) return 'success';
    if (action.includes('Cancelled') || action.includes('Returned')) return 'danger';
    if (action.includes('Changed') || action.includes('Updated')) return 'warning';
    return 'info';
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-extrabold flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-primary-600" />
          Immutable Audit Logs (Read-Only)
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="w-full sm:w-72">
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by action or user name..."
            leftIcon={Search}
          />
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-3 py-2.5">Date & Time</th>
                <th className="px-3 py-2.5">User</th>
                <th className="px-3 py-2.5">Action</th>
                <th className="px-3 py-2.5">Details / Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
              {isLoading && logs.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-3 py-6 text-center text-slate-500">Loading audit logs...</td>
                </tr>
              )}
              {!isLoading && loadError && (
                <tr>
                  <td colSpan={4} className="px-3 py-6 text-center text-rose-600 dark:text-rose-400">{loadError}</td>
                </tr>
              )}
              {!isLoading && !loadError && logs.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-3 py-6 text-center text-slate-500">No audit log entries found.</td>
                </tr>
              )}
              {logs.map((log) => (
                <tr key={log._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                  <td className="px-3 py-2 font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    {formatDate(log.createdAt, 'short')}
                  </td>
                  <td className="px-3 py-2 font-bold text-slate-900 dark:text-slate-100">
                    {log.performedBy?.name || 'System'}
                  </td>
                  <td className="px-3 py-2">
                    <Badge variant={getActionColor(log.action)} dot>{log.action}</Badge>
                  </td>
                  <td className="px-3 py-2 text-slate-500 font-mono text-[10px] max-w-48 truncate">
                    {log.details ? JSON.stringify(log.details).slice(0, 80) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.total}
          itemsPerPage={pagination.limit}
          onPageChange={(page) => setPagination((prev) => ({ ...prev, page }))}
        />
      </CardContent>
    </Card>
  );
};

export default AuditLogTable;
