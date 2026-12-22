import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Pill,
  PackageX,
  AlertTriangle,
  CalendarClock,
  Package,
  ShoppingCart,
  Truck,
  RefreshCw,
  ArrowRight,
  Ban,
  TrendingUp,
  History,
  PackagePlus,
  ClipboardList,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Bar,
  BarChart,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import useAuth from '@/hooks/useAuth';
import usePermission from '@/hooks/usePermission';
import { useChartTheme } from '@/hooks/useTheme';
import reportService from '@/features/reports/services/reportService';
import prescriptionService from '@/features/prescriptions/services/prescriptionService';
import { formatINR } from '@/utils/currencyFormatter';
import { formatRelativeTime } from '@/utils/dateFormatter';
import { getErrorMessage } from '@/utils/apiHelper';

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : Number(v) || 0);
const fmtDay = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

const StatCard = ({ label, value, hint, icon: Icon, tone, to, loading }) => {
  const body = (
    <CardContent className="p-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</p>
        <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
          {loading ? '…' : value}
        </h3>
        {hint && <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">{loading ? '' : hint}</p>}
      </div>
      <div className={`p-2.5 rounded-xl shrink-0 ${tone}`}>
        <Icon className="w-5 h-5" aria-hidden="true" />
      </div>
    </CardContent>
  );
  return (
    <Card className={to ? 'transition-shadow hover:shadow-md' : ''}>
      {to ? (
        <Link to={to} className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2">
          {body}
        </Link>
      ) : (
        body
      )}
    </Card>
  );
};

const SectionCard = ({ title, description, icon: Icon, action, children, className = '' }) => (
  <Card className={className}>
    <CardHeader className="flex flex-row items-start justify-between gap-3">
      <div className="flex items-start gap-2.5 min-w-0">
        {Icon && (
          <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
            <Icon className="w-4 h-4" aria-hidden="true" />
          </div>
        )}
        <div className="min-w-0">
          <CardTitle className="text-base font-extrabold">{title}</CardTitle>
          {description && <CardDescription className="text-xs">{description}</CardDescription>}
        </div>
      </div>
      {action}
    </CardHeader>
    <CardContent>{children}</CardContent>
  </Card>
);

const ViewAll = ({ to, label = 'View all' }) => (
  <Link
    to={to}
    className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline shrink-0"
  >
    {label} <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
  </Link>
);

const Empty = ({ children }) => (
  <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">{children}</p>
);

const expiryBadge = (days) => {
  if (days === null || days === undefined) return <Badge>No date</Badge>;
  if (days <= 0) return <Badge variant="danger">Expired</Badge>;
  if (days <= 7) return <Badge variant="danger">{days}d left</Badge>;
  if (days <= 15) return <Badge variant="warning">{days}d left</Badge>;
  return <Badge variant="info">{days}d left</Badge>;
};

export const PharmacyDashboard = () => {
  const ct = useChartTheme();
  const { user, role } = useAuth();
  const { hasPermission } = usePermission();
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await reportService.getPharmacyDashboard();
      setData(response?.data || {});
    } catch (err) {
      setData(null);
      setError(
        err?.response?.status === 403
          ? 'You do not have access to the pharmacy dashboard.'
          : getErrorMessage(err, 'Failed to load the pharmacy dashboard')
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Prescriptions waiting at the counter (refreshed every 30 s; optional, never blocks the dashboard).
  const canSeeRx = hasPermission('prescriptions.dispense');
  const [rxCounts, setRxCounts] = useState(null);
  useEffect(() => {
    if (!canSeeRx) return undefined;
    let active = true;
    const loadRx = async () => {
      try {
        const response = await prescriptionService.getQueue({ status: 'open', limit: 1 });
        if (active) setRxCounts(response?.meta?.counts || null);
      } catch {
        if (active) setRxCounts(null);
      }
    };
    loadRx();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') loadRx();
    }, 30 * 1000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [canSeeRx]);

  const loading = isLoading && !data;
  const cards = data?.cards || {};
  const salesTrend = Array.isArray(data?.salesTrend) ? data.salesTrend : [];
  const expiryBuckets = Array.isArray(data?.expiryBuckets) ? data.expiryBuckets : [];
  const stockStatus = Array.isArray(data?.stockStatus) ? data.stockStatus : [];
  const reorderList = data?.reorderList || [];
  const expiring = data?.expiringBatches || [];
  const expired = data?.expiredBatches || [];
  const topSelling = data?.topSelling || [];
  const movements = data?.recentMovements || [];
  const purchases = data?.purchases;
  const windowDays = data?.expiryWindowDays || 30;
  const hasSales = salesTrend.some((d) => d.amount > 0 || d.units > 0);
  const totalMeds = stockStatus.reduce((a, s) => a + num(s.count), 0);
  const canAddStock = hasPermission('inventory.create');
  const canPurchase = hasPermission('purchases.create');

  const bucketColor = { expired: ct.danger, d30: ct.warning, d60: ct.purple, d90: ct.accent, later: ct.success };
  const stockColor = { in: 'bg-emerald-500', low: 'bg-amber-500', out: 'bg-rose-500' };

  const stats = [
    {
      label: "Today's medicine sales",
      value: formatINR(num(cards.todaySales)),
      hint: `${num(cards.todayUnits)} units · ${num(cards.todayBills)} bills`,
      icon: ShoppingCart,
      tone: 'bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400',
    },
    {
      label: 'This month',
      value: formatINR(num(cards.monthSales)),
      hint: `${num(cards.monthUnits)} units · ${num(cards.monthBills)} bills`,
      icon: TrendingUp,
      tone: 'bg-primary-50 dark:bg-primary-950 text-primary-600 dark:text-primary-400',
    },
    {
      label: 'Out of stock',
      value: num(cards.outOfStock),
      hint: `${num(cards.lowStock)} more at or below reorder level`,
      icon: PackageX,
      tone: 'bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400',
      to: '/inventory',
    },
    {
      label: `Expiring in ${windowDays} days`,
      value: num(cards.expiringBatches),
      hint: num(cards.expiredBatches)
        ? `${num(cards.expiredBatches)} expired batches still on shelf`
        : 'No expired stock on shelf',
      icon: CalendarClock,
      tone: 'bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400',
      to: '/inventory',
    },
    {
      label: 'Stock value (cost)',
      value: formatINR(num(cards.stockCostValue)),
      hint: `${formatINR(num(cards.stockSaleValue))} at selling price`,
      icon: Package,
      tone: 'bg-accent-50 dark:bg-accent-950 text-accent-600 dark:text-accent-400',
    },
    {
      label: 'Active medicines',
      value: num(cards.activeMedicines),
      hint: 'In the medicine master',
      icon: Pill,
      tone: 'bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400',
      to: '/medicines',
    },
    purchases && {
      label: 'Payable to suppliers',
      value: formatINR(num(purchases.totalPayable)),
      hint: `${num(purchases.unpaidInvoices)} unpaid invoices`,
      icon: Truck,
      tone: 'bg-orange-50 dark:bg-orange-950 text-orange-600 dark:text-orange-400',
      to: '/purchases',
    },
    num(cards.expiredValue) > 0 && {
      label: 'Expired stock value',
      value: formatINR(num(cards.expiredValue)),
      hint: 'Cost of expired units to write off or return',
      icon: Ban,
      tone: 'bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400',
      to: '/inventory',
    },
  ].filter(Boolean);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
              Pharmacy Dashboard
            </h2>
            {role && <Badge variant="info" dot>{role}</Badge>}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {greeting()}{user?.name ? `, ${user.name}` : ''}. Stock, expiry and medicine sales at a glance.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canAddStock && (
            <Link to="/inventory">
              <Button variant="outline" size="sm" leftIcon={PackagePlus}>Stock in</Button>
            </Link>
          )}
          {canPurchase && (
            <Link to="/purchases">
              <Button variant="outline" size="sm" leftIcon={Truck}>New purchase</Button>
            </Link>
          )}
          <Button variant="outline" size="sm" onClick={load} isLoading={isLoading} leftIcon={RefreshCw}>
            Refresh
          </Button>
        </div>
      </div>

      {rxCounts && (
        <Link
          to="/prescriptions"
          className={`flex items-center justify-between gap-3 p-4 rounded-xl border transition-colors ${
            rxCounts.open > 0
              ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-950/70'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60'
          }`}
        >
          <span className="flex items-center gap-3">
            <span className={`p-2 rounded-lg ${rxCounts.open > 0 ? 'bg-amber-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
              <ClipboardList className="w-5 h-5" />
            </span>
            <span>
              <span className="block text-sm font-extrabold text-slate-900 dark:text-slate-100">
                {rxCounts.open > 0
                  ? `${rxCounts.open} prescription${rxCounts.open === 1 ? '' : 's'} waiting to be dispensed`
                  : 'No prescriptions waiting'}
              </span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                {rxCounts.partial ? `${rxCounts.partial} partially dispensed · ` : ''}
                {rxCounts.dispensedToday || 0} dispensed today
              </span>
            </span>
          </span>
          <span className="flex items-center gap-1 text-xs font-bold text-primary-600 dark:text-primary-400">
            Open queue <ArrowRight className="w-4 h-4" />
          </span>
        </Link>
      )}

      {error && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-sm text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3"
        >
          <span>{error}</span>
          <Button size="sm" variant="outline" onClick={load}>Retry</Button>
        </div>
      )}

      {!error && (
        <>
          {/* KPI cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {stats.map((s) => (
              <StatCard key={s.label} {...s} loading={loading} />
            ))}
          </div>

          {/* Sales trend + stock health */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            <SectionCard
              className="xl:col-span-2"
              title="Medicine sales"
              description="Last 14 days, net of returns"
              icon={TrendingUp}
            >
              <div className="h-64">
                {loading ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-500">Loading chart…</div>
                ) : !hasSales ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-500">
                    No medicine sales in the last 14 days.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={salesTrend} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={ct.grid} vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: ct.axis }} stroke={ct.grid} interval="preserveStartEnd" />
                      <YAxis yAxisId="amt" tick={{ fontSize: 11, fill: ct.axis }} stroke={ct.grid} width={56} />
                      <YAxis yAxisId="units" orientation="right" tick={{ fontSize: 11, fill: ct.axis }} stroke={ct.grid} width={36} allowDecimals={false} />
                      <Tooltip
                        {...ct.tooltip}
                        formatter={(value, name) =>
                          name === 'amount' ? [formatINR(num(value)), 'Sales'] : [num(value), 'Units']
                        }
                      />
                      <Bar yAxisId="units" dataKey="units" fill={ct.accent} fillOpacity={0.35} radius={[4, 4, 0, 0]} barSize={14} />
                      <Area yAxisId="amt" type="monotone" dataKey="amount" stroke={ct.primary} fill={ct.primary} fillOpacity={0.16} strokeWidth={2} />
                    </ComposedChart>
                  </ResponsiveContainer>
                )}
              </div>
            </SectionCard>

            <SectionCard title="Stock health" description="Active medicines by usable stock" icon={Package}>
              {loading ? (
                <Empty>Loading…</Empty>
              ) : totalMeds === 0 ? (
                <Empty>No active medicines yet.</Empty>
              ) : (
                <div className="space-y-4">
                  <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" aria-hidden="true">
                    {stockStatus.map((s) =>
                      s.count > 0 ? (
                        <div key={s.key} className={stockColor[s.key]} style={{ width: `${(s.count / totalMeds) * 100}%` }} />
                      ) : null
                    )}
                  </div>
                  <ul className="space-y-2">
                    {stockStatus.map((s) => (
                      <li key={s.key} className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                          <span className={`w-2.5 h-2.5 rounded-full ${stockColor[s.key]}`} aria-hidden="true" />
                          {s.label}
                        </span>
                        <span className="font-bold tabular-nums text-slate-900 dark:text-slate-100">
                          {s.count}
                          <span className="ml-1.5 text-xs font-medium text-slate-500">
                            ({Math.round((s.count / totalMeds) * 100)}%)
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">Batches by expiry</p>
                    <div className="h-32">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={expiryBuckets} margin={{ top: 0, right: 0, left: -24, bottom: 0 }}>
                          <XAxis dataKey="label" tick={{ fontSize: 10, fill: ct.axis }} stroke={ct.grid} interval={0} />
                          <YAxis tick={{ fontSize: 10, fill: ct.axis }} stroke={ct.grid} allowDecimals={false} />
                          <Tooltip
                            {...ct.tooltip}
                            formatter={(value, _n, item) => [
                              `${value} batches · ${num(item?.payload?.units)} units · ${formatINR(num(item?.payload?.value))}`,
                              item?.payload?.label,
                            ]}
                            labelFormatter={() => ''}
                          />
                          <Bar dataKey="batches" radius={[4, 4, 0, 0]}>
                            {expiryBuckets.map((b) => (
                              <Cell key={b.key} fill={bucketColor[b.key] || ct.primary} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              )}
            </SectionCard>
          </div>

          {/* Action lists */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <SectionCard
              title="Reorder now"
              description={
                data?.reorderTotal > reorderList.length
                  ? `Most urgent ${reorderList.length} of ${data.reorderTotal} medicines at or below reorder level`
                  : 'Medicines at or below their reorder level'
              }
              icon={AlertTriangle}
              action={<ViewAll to="/inventory" />}
            >
              {loading ? (
                <Empty>Loading…</Empty>
              ) : reorderList.length === 0 ? (
                <Empty>All medicines are above their reorder level.</Empty>
              ) : (
                <div className="overflow-x-auto -mx-2">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        <th className="px-2 py-1.5 font-semibold">Medicine</th>
                        <th className="px-2 py-1.5 font-semibold text-right">In stock</th>
                        <th className="px-2 py-1.5 font-semibold text-right">Reorder at</th>
                        <th className="px-2 py-1.5 font-semibold text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {reorderList.map((m) => (
                        <tr key={m._id}>
                          <td className="px-2 py-2 font-medium text-slate-800 dark:text-slate-200">{m.name}</td>
                          <td className="px-2 py-2 text-right tabular-nums">{m.stock}</td>
                          <td className="px-2 py-2 text-right tabular-nums text-slate-500">{m.reorderLevel}</td>
                          <td className="px-2 py-2 text-right">
                            {m.stock <= 0 ? <Badge variant="danger">Out</Badge> : <Badge variant="warning">Low</Badge>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </SectionCard>

            <SectionCard
              title={`Expiring within ${windowDays} days`}
              description="Sell first, or return to the supplier"
              icon={CalendarClock}
              action={<ViewAll to="/inventory" />}
            >
              {loading ? (
                <Empty>Loading…</Empty>
              ) : expiring.length === 0 ? (
                <Empty>No batches expire in the next {windowDays} days.</Empty>
              ) : (
                <div className="overflow-x-auto -mx-2">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        <th className="px-2 py-1.5 font-semibold">Medicine / batch</th>
                        <th className="px-2 py-1.5 font-semibold">Expires</th>
                        <th className="px-2 py-1.5 font-semibold text-right">Qty</th>
                        <th className="px-2 py-1.5 font-semibold text-right">Left</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {expiring.map((b) => (
                        <tr key={b._id}>
                          <td className="px-2 py-2">
                            <p className="font-medium text-slate-800 dark:text-slate-200">{b.name}</p>
                            <p className="text-[11px] text-slate-500">
                              Batch {b.batchNumber}{b.rackNumber ? ` · Rack ${b.rackNumber}` : ''}
                            </p>
                          </td>
                          <td className="px-2 py-2 text-slate-600 dark:text-slate-300 whitespace-nowrap">{fmtDay(b.expiryDate)}</td>
                          <td className="px-2 py-2 text-right tabular-nums">{b.quantity}</td>
                          <td className="px-2 py-2 text-right">{expiryBadge(b.daysLeft)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </SectionCard>

            {expired.length > 0 && (
              <SectionCard
                title="Expired stock on shelf"
                description="Remove from dispensing and write off or return"
                icon={Ban}
                action={<ViewAll to="/inventory" />}
              >
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {expired.map((b) => (
                    <li key={b._id} className="py-2 flex items-center justify-between gap-3 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium text-slate-800 dark:text-slate-200 truncate">{b.name}</p>
                        <p className="text-[11px] text-slate-500">
                          Batch {b.batchNumber} · expired {fmtDay(b.expiryDate)}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-semibold tabular-nums">{b.quantity} units</p>
                        <p className="text-[11px] text-rose-600 dark:text-rose-400">{formatINR(num(b.value))}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </SectionCard>
            )}

            <SectionCard title="Top selling medicines" description="Last 30 days, by units sold" icon={TrendingUp} action={<ViewAll to="/medicines" />}>
              {loading ? (
                <Empty>Loading…</Empty>
              ) : topSelling.length === 0 ? (
                <Empty>No medicine sales in the last 30 days.</Empty>
              ) : (
                <ol className="space-y-3">
                  {topSelling.map((m, i) => {
                    const max = topSelling[0].units || 1;
                    return (
                      <li key={m.medicineId} className="text-sm">
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                            <span className="text-slate-400 mr-1.5 tabular-nums">{i + 1}.</span>
                            {m.name}
                          </span>
                          <span className="tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                            {m.units} units · {formatINR(num(m.amount))}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-2">
                          <div className="h-1.5 flex-1 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div className="h-full rounded-full bg-primary-500" style={{ width: `${(m.units / max) * 100}%` }} />
                          </div>
                          <span className={`text-[11px] shrink-0 ${m.stock <= 0 ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-slate-500'}`}>
                            {m.stock <= 0 ? 'Out of stock' : `${m.stock} left`}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </SectionCard>

            {purchases && (
              <SectionCard
                title="Supplier dues"
                description={`${num(purchases.thisMonthCount)} ${num(purchases.thisMonthCount) === 1 ? 'purchase' : 'purchases'} this month worth ${formatINR(num(purchases.thisMonthValue))}`}
                icon={Truck}
                action={<ViewAll to="/purchases" />}
              >
                {purchases.supplierDues.length === 0 ? (
                  <Empty>Nothing owed to suppliers.</Empty>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {purchases.supplierDues.map((s) => (
                      <li key={s.supplierId || s.name} className="py-2 flex items-center justify-between gap-3 text-sm">
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800 dark:text-slate-200 truncate">{s.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {s.invoices} unpaid {s.invoices === 1 ? 'invoice' : 'invoices'} · oldest {fmtDay(s.oldestDate)}
                          </p>
                        </div>
                        <span className="font-semibold tabular-nums shrink-0">{formatINR(num(s.balance))}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </SectionCard>
            )}

            <SectionCard title="Recent stock movements" description="Latest changes to inventory" icon={History}>
              {loading ? (
                <Empty>Loading…</Empty>
              ) : movements.length === 0 ? (
                <Empty>No stock movements recorded yet.</Empty>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {movements.map((mv) => {
                    // Quantities are signed: positive adds stock, negative removes it.
                    const inbound = num(mv.quantity) > 0;
                    return (
                      <li key={mv._id} className="py-2 flex items-center justify-between gap-3 text-sm">
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800 dark:text-slate-200 truncate">{mv.name}</p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {mv.type}{mv.by ? ` · ${mv.by}` : ''} · {formatRelativeTime(mv.at)}
                          </p>
                        </div>
                        <span
                          className={`font-semibold tabular-nums shrink-0 ${
                            inbound ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {inbound ? '+' : '−'}{Math.abs(num(mv.quantity))}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </SectionCard>
          </div>
        </>
      )}
    </div>
  );
};

export default PharmacyDashboard;
