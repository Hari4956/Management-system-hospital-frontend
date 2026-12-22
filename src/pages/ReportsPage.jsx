import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import useAuth from '@/hooks/useAuth';
import reportService from '@/features/reports/services/reportService';
import ReportDateFilter from '@/features/reports/components/ReportDateFilter';
import DashboardCharts from '@/features/reports/components/DashboardCharts';
import ExportModal from '@/features/reports/components/ExportModal';
import { getPresetRange } from '@/features/reports/utils/dateRange';
import { formatINR } from '@/utils/currencyFormatter';
import { getErrorMessage } from '@/utils/apiHelper';

const SUB_REPORTS = {
  revenue: {
    fetch: (p) => reportService.getRevenueReport(p),
    rows: (d) => d?.bills,
    label: (r) => `${r.billNumber || '—'} • ${patientName(r.patientId)}`,
    value: (r) => formatINR(num(r.grandTotal)),
  },
  patients: {
    fetch: (p) => reportService.getPatientReport(p),
    rows: (d) => d?.patients,
    label: (r) => `${r.patientId || '—'} • ${patientName(r)}`,
    value: (r) => r.phone || '—',
  },
  doctors: {
    fetch: (p) => reportService.getDoctorReport(p),
    rows: (d) => d?.doctors,
    label: (r) => `${r.name || r.doctorName || '—'}${r.department || r.specialty ? ` • ${r.department || r.specialty}` : ''}`,
    value: (r) => `${num(r.consultations)} consults • ${formatINR(num(r.revenue))}`,
  },
  medicines: {
    fetch: (p) => reportService.getMedicineReport(p),
    rows: (d) => d?.medicines,
    label: (r) => r.medicineName || r.name || '—',
    value: (r) => (r.quantitySold !== undefined ? `${num(r.quantitySold)} sold` : r.status || '—'),
  },
  inventory: {
    fetch: (p) => reportService.getInventoryReport(p),
    rows: (d) => d?.inventory,
    label: (r) => `${r.medicineId?.medicineName || r.medicineName || '—'} • Batch ${r.batchNumber || '—'}`,
    value: (r) => `${num(r.availableQuantity)} units`,
  },
  purchases: {
    fetch: (p) => reportService.getPurchaseReport(p),
    rows: (d) => d?.purchases,
    label: (r) => `${r.purchaseNumber || '—'} • ${r.supplierId?.supplierName || r.supplierId?.name || '—'}`,
    value: (r) => formatINR(num(r.grandTotal)),
  },
  payments: {
    fetch: (p) => reportService.getPaymentReport(p),
    rows: (d) => d?.payments,
    label: (r) => `${r.paymentNumber || r.billId?.billNumber || '—'} • ${r.paymentMode || r.method || '—'}`,
    value: (r) => formatINR(num(r.amount)),
  },
};

function num(v) {
  return typeof v === 'number' && Number.isFinite(v) ? v : Number(v) || 0;
}

function patientName(p) {
  if (!p || typeof p !== 'object') return '—';
  return p.fullName || `${p.firstName || ''} ${p.lastName || ''}`.trim() || '—';
}

export const ReportsPage = () => {
  const { role } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [activePreset, setActivePreset] = useState('thisMonth');
  const [analyticsData, setAnalyticsData] = useState(null);
  const [analyticsError, setAnalyticsError] = useState(null);
  const [subReportData, setSubReportData] = useState([]);
  const [subReportError, setSubReportError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubLoading, setIsSubLoading] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const requestIdRef = useRef(0);

  const dateRange = useMemo(() => getPresetRange(activePreset), [activePreset]);

  // Fetch Dashboard Analytics
  // Ignore responses from an earlier preset (fast switching must not show stale figures).
  const dashboardReqRef = useRef(0);
  const fetchDashboard = useCallback(async () => {
    const reqId = ++dashboardReqRef.current;
    setIsLoading(true);
    setAnalyticsError(null);
    try {
      const response = await reportService.getDashboardAnalytics(dateRange);
      if (reqId !== dashboardReqRef.current) return;
      setAnalyticsData(response?.data || {});
    } catch (error) {
      if (reqId !== dashboardReqRef.current) return;
      setAnalyticsData(null);
      setAnalyticsError(getErrorMessage(error, 'Failed to load analytics'));
    } finally {
      if (reqId === dashboardReqRef.current) setIsLoading(false);
    }
  }, [dateRange]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  // Sub-Report Loader (ignores stale responses)
  useEffect(() => {
    const config = SUB_REPORTS[activeTab];
    if (!config) return;
    const requestId = ++requestIdRef.current;
    const fetchSubReport = async () => {
      setIsSubLoading(true);
      setSubReportError(null);
      try {
        const res = await config.fetch(dateRange);
        if (requestId !== requestIdRef.current) return;
        const d = res?.data;
        const rows = Array.isArray(d) ? d : config.rows(d);
        setSubReportData(Array.isArray(rows) ? rows : []);
      } catch (error) {
        if (requestId !== requestIdRef.current) return;
        setSubReportData([]);
        setSubReportError(getErrorMessage(error, 'Failed to load report'));
      } finally {
        if (requestId === requestIdRef.current) setIsSubLoading(false);
      }
    };
    fetchSubReport();
  }, [activeTab, dateRange]);

  const cards = analyticsData?.cards || {};
  const activeConfig = SUB_REPORTS[activeTab];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
              Executive Reports & Analytics
            </h2>
            <Badge variant="info" dot>{role} Portal</Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Real-time cross-module hospital analytics, financial trends, doctor performance, and inventory valuation
          </p>
        </div>
      </div>

      {/* Date Filter & Export Bar */}
      <ReportDateFilter
        activePreset={activePreset}
        onSelectPreset={setActivePreset}
        onExportClick={() => setIsExportOpen(true)}
        rangeLabel={`${dateRange.startDate} to ${dateRange.endDate}`}
      />

      {analyticsError && (
        <div className="p-3 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2">
          <span>{analyticsError}</span>
          <Button size="sm" variant="outline" onClick={fetchDashboard}>Retry</Button>
        </div>
      )}
      {isLoading && !analyticsData && <p className="text-xs text-slate-500">Loading analytics...</p>}

      {/* 8 Executive Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        <Card className="border-l-2 border-l-primary-500">
          <CardContent className="p-3">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Total Patients</p>
            <h4 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">{num(cards.totalPatients)}</h4>
          </CardContent>
        </Card>

        <Card className="border-l-2 border-l-purple-500">
          <CardContent className="p-3">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Total Doctors</p>
            <h4 className="text-lg font-extrabold text-purple-600 dark:text-purple-400 mt-0.5">{num(cards.totalDoctors)}</h4>
          </CardContent>
        </Card>

        <Card className="border-l-2 border-l-emerald-500">
          <CardContent className="p-3">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Total Medicines</p>
            <h4 className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">{num(cards.totalMedicines)}</h4>
          </CardContent>
        </Card>

        <Card className="border-l-2 border-l-accent-500">
          <CardContent className="p-3">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Total Suppliers</p>
            <h4 className="text-lg font-extrabold text-accent-600 dark:text-accent-400 mt-0.5">{num(cards.totalSuppliers)}</h4>
          </CardContent>
        </Card>

        <Card className="border-l-2 border-l-emerald-600">
          <CardContent className="p-3">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Today Revenue</p>
            <h4 className="text-lg font-extrabold text-emerald-700 dark:text-emerald-300 mt-0.5">{formatINR(num(cards.todayRevenue))}</h4>
          </CardContent>
        </Card>

        <Card className="border-l-2 border-l-primary-600">
          <CardContent className="p-3">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Total Revenue</p>
            <h4 className="text-lg font-extrabold text-primary-600 dark:text-primary-400 mt-0.5">{formatINR(num(cards.totalRevenue))}</h4>
          </CardContent>
        </Card>

        <Card className="border-l-2 border-l-amber-500">
          <CardContent className="p-3">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Today Purchases</p>
            <h4 className="text-lg font-extrabold text-amber-600 dark:text-amber-400 mt-0.5">{formatINR(num(cards.todayPurchasesValue))}</h4>
          </CardContent>
        </Card>

        <Card className="border-l-2 border-l-rose-500">
          <CardContent className="p-3">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Stock Valuation</p>
            <h4 className="text-lg font-extrabold text-rose-600 dark:text-rose-400 mt-0.5">{formatINR(num(cards.currentInventoryValue))}</h4>
          </CardContent>
        </Card>
      </div>

      {/* Sub-Reports Navigation Tab Bar */}
      <div className="flex items-center gap-1 border-b border-slate-200 dark:border-slate-800 overflow-x-auto text-xs font-semibold pb-1">
        {[
          { id: 'overview', label: 'Executive Dashboard (Charts)' },
          { id: 'revenue', label: 'Revenue Reports' },
          { id: 'patients', label: 'Patient Analytics' },
          { id: 'doctors', label: 'Doctor Performance' },
          { id: 'medicines', label: 'Medicine Sales' },
          { id: 'inventory', label: 'Inventory Valuation' },
          { id: 'purchases', label: 'Purchase Reports' },
          { id: 'payments', label: 'Payment Collections' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-primary-600 text-white font-bold shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Executive Dashboard (Charts) */}
      {activeTab === 'overview' && (
        <DashboardCharts chartsData={analyticsData?.charts || {}} />
      )}

      {/* TAB 2 to 8: Sub-Reports Data Tables */}
      {activeTab !== 'overview' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-extrabold uppercase tracking-wider text-slate-900 dark:text-slate-100">
              {activeTab.toUpperCase()} ANALYTICS DATASET
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Filtered read-only hospital record dataset for {activeTab} auditing.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="p-4 text-xs font-mono text-slate-600 dark:text-slate-300">
              {isSubLoading ? (
                <div className="p-8 text-center text-slate-400 font-sans">Loading report...</div>
              ) : subReportError ? (
                <div className="p-8 text-center text-rose-600 dark:text-rose-400 font-sans">{subReportError}</div>
              ) : subReportData.length > 0 && activeConfig ? (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border rounded-xl overflow-hidden">
                  {subReportData.map((item, idx) => (
                    <div key={item._id || idx} className="p-3 flex justify-between items-center gap-3 bg-white dark:bg-slate-900">
                      <span className="truncate">{activeConfig.label(item)}</span>
                      <span className="font-bold text-emerald-600 shrink-0">{activeConfig.value(item)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-slate-400 font-sans">
                  No records for the selected report and date range.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Export Modal */}
      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        activeReportType={activeTab === 'overview' ? 'revenue' : activeTab}
        startDate={dateRange.startDate}
        endDate={dateRange.endDate}
      />
    </div>
  );
};

export default ReportsPage;
