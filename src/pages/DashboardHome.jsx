import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Receipt, Wallet, UserPlus, CalendarCheck, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import useAuth from '@/hooks/useAuth';
import reportService from '@/features/reports/services/reportService';
import { formatINR } from '@/utils/currencyFormatter';
import { getErrorMessage } from '@/utils/apiHelper';
import {
  num,
  compactINR,
  KpiTile,
  RevenueTrendPanel,
  CollectionPanel,
  SalesPurchasesPanel,
  AppointmentsPanel,
  DoctorPerformancePanel,
  TopMedicinesPanel,
  PaymentMethodsPanel,
  PeakHoursPanel,
  DemographicsPanel,
  AttentionPanel,
  ActivityPanel,
} from '@/features/reports/components/AdminAnalytics';
import DoctorHistoryModal from '@/features/users/components/DoctorHistoryModal';

const PERIODS = [
  { id: 'today', label: 'Today', compare: 'yesterday' },
  { id: 'last7', label: '7 days', compare: 'the 7 days before' },
  { id: 'last30', label: '30 days', compare: 'the 30 days before' },
  { id: 'thisMonth', label: 'This month', compare: 'the same number of days before' },
  { id: 'thisYear', label: 'This year', compare: 'the same number of days before' },
  { id: 'all', label: 'All time', compare: null },
];

const STORAGE_KEY = 'dashboard.period';
const initialPeriod = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (PERIODS.some((p) => p.id === saved)) return saved;
  } catch {
    /* ignore */
  }
  return 'last30';
};

const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '';

export const DashboardHome = () => {
  const { role, user } = useAuth();
  const [period, setPeriod] = useState(initialPeriod);
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updatedAt, setUpdatedAt] = useState(null);
  const requestId = useRef(0);
  const [historyDoctor, setHistoryDoctor] = useState(null);

  const load = useCallback(async (p) => {
    const id = ++requestId.current;
    setIsLoading(true);
    setError(null);
    try {
      const response = await reportService.getDashboardAnalytics(p === 'all' ? {} : { preset: p });
      if (id !== requestId.current) return; // a newer period was picked meanwhile
      setData(response?.data || {});
      setUpdatedAt(new Date());
    } catch (err) {
      if (id !== requestId.current) return;
      setError(
        err?.response?.status === 403
          ? 'You do not have access to dashboard analytics.'
          : getErrorMessage(err, 'Failed to load dashboard analytics')
      );
    } finally {
      if (id === requestId.current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load(period);
    try {
      localStorage.setItem(STORAGE_KEY, period);
    } catch {
      /* ignore */
    }
  }, [period, load]);

  const loading = isLoading && !data;
  const cards = data?.cards || {};
  const charts = data?.charts || {};
  const insights = data?.insights || {};
  const comparison = insights.comparison || {};
  const current = comparison.current || {};
  const change = comparison.change || {};
  const hasPrevious = Boolean(comparison.previous);
  const periodInfo = PERIODS.find((p) => p.id === period);

  const rangeText = data?.range?.startDate
    ? `${fmtDate(data.range.startDate)} – ${fmtDate(data.range.endDate)}`
    : 'All recorded data';

  const kpis = [
    {
      label: 'Revenue',
      value: compactINR(current.revenue),
      title: formatINR(num(current.revenue)),
      icon: Receipt,
      change: change.revenue,
      caption: `${num(current.bills)} bills · avg ${compactINR(current.avgBillValue)}`,
    },
    {
      label: 'Collections',
      value: compactINR(current.collections),
      title: formatINR(num(current.collections)),
      icon: Wallet,
      change: change.collections,
      caption: 'Payments received in the period',
    },
    {
      label: 'New patients',
      value: num(current.newPatients).toLocaleString('en-IN'),
      icon: UserPlus,
      change: change.newPatients,
      caption: 'Registrations in the period',
    },
    {
      label: 'Appointments',
      value: num(current.appointments).toLocaleString('en-IN'),
      icon: CalendarCheck,
      change: change.appointments,
      caption: 'Booked, excluding cancelled',
    },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header + period filter (one row, above everything it controls) */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">Hospital overview</h2>
            {role && <Badge variant="info" dot>{role}</Badge>}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Welcome{user?.name ? `, ${user.name}` : ''}. {rangeText}
            {periodInfo?.compare ? ` · compared with ${periodInfo.compare}` : ''}
            {updatedAt ? ` · updated ${updatedAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div
            className="flex items-center gap-0.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 overflow-x-auto"
            role="tablist"
            aria-label="Dashboard period"
          >
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={period === p.id}
                onClick={() => setPeriod(p.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  period === p.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs ring-1 ring-slate-200 dark:ring-slate-700'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={() => load(period)} isLoading={isLoading} leftIcon={RefreshCw} aria-label="Refresh dashboard">
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-sm text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
          <span>{error}</span>
          <Button size="sm" variant="outline" onClick={() => load(period)}>
            Retry
          </Button>
        </div>
      )}

      {!error && (
        <div className={`space-y-5 transition-opacity ${isLoading && data ? 'opacity-60' : ''}`} aria-busy={isLoading}>
          {/* KPI row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {kpis.map((k) => (
              <div key={k.label} title={k.title}>
                <KpiTile {...k} hasPrevious={hasPrevious} loading={loading} />
              </div>
            ))}
          </div>

          {/* Money */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <RevenueTrendPanel className="lg:col-span-2" data={charts.revenueTrend || []} loading={loading} />
            <CollectionPanel collection={insights.collection} loading={loading} />
          </div>

          {/* Operations */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <SalesPurchasesPanel className="lg:col-span-2" data={charts.purchaseVsSales || []} loading={loading} />
            <AppointmentsPanel statuses={insights.appointmentStatus || []} visitTypes={insights.visitTypes || []} loading={loading} />
          </div>

          {/* People & products */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <DoctorPerformancePanel className="lg:col-span-2" doctors={charts.doctorConsultations || []} loading={loading} onDoctorClick={setHistoryDoctor} />
            <TopMedicinesPanel medicines={insights.topMedicines || []} loading={loading} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <PeakHoursPanel className="lg:col-span-2" peakHours={insights.peakHours} loading={loading} />
            <PaymentMethodsPanel methods={insights.paymentMethods || []} loading={loading} />
          </div>

          <div className={`grid grid-cols-1 md:grid-cols-2 ${insights.recentActivity ? 'xl:grid-cols-3' : ''} gap-5`}>
            <DemographicsPanel demographics={insights.demographics} loading={loading} />
            <AttentionPanel cards={cards} loading={loading} />
            {insights.recentActivity && <ActivityPanel activity={insights.recentActivity} loading={loading} />}
          </div>
        </div>
      )}
      <DoctorHistoryModal isOpen={Boolean(historyDoctor)} onClose={() => setHistoryDoctor(null)} doctor={historyDoctor} />
    </div>
  );
};

export default DashboardHome;
