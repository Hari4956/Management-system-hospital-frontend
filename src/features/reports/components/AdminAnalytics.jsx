import React from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { ArrowDownRight, ArrowUpRight, ArrowRight, Minus } from 'lucide-react';
import { useChartTheme } from '@/hooks/useTheme';
import { formatINR } from '@/utils/currencyFormatter';

/* ------------------------------------------------------------------ *
 * Formatting helpers
 * ------------------------------------------------------------------ */

export const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : Number(v) || 0);

/** ₹1.2Cr / ₹3.4L / ₹15.2K — for axes and tight spaces. Full values go in tooltips. */
export const compactINR = (v) => {
  const n = num(v);
  const abs = Math.abs(n);
  if (abs >= 1e7) return `₹${(n / 1e7).toFixed(abs >= 1e8 ? 0 : 1)}Cr`;
  if (abs >= 1e5) return `₹${(n / 1e5).toFixed(abs >= 1e6 ? 0 : 1)}L`;
  if (abs >= 1e3) return `₹${(n / 1e3).toFixed(abs >= 1e4 ? 0 : 1)}K`;
  return `₹${Math.round(n)}`;
};

/** Respect the OS "reduce motion" setting for chart entry animations. */
const reduceMotion = () =>
  typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false;

const inr0 = (v) => `₹${Math.round(num(v)).toLocaleString('en-IN')}`;
const int = (v) => Math.round(num(v)).toLocaleString('en-IN');

const timeAgo = (iso) => {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return '';
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr${h > 1 ? 's' : ''} ago`;
  const d = Math.round(h / 24);
  return `${d} day${d > 1 ? 's' : ''} ago`;
};

/* ------------------------------------------------------------------ *
 * Building blocks
 * ------------------------------------------------------------------ */

/** Card shell used by every analytics block. */
export const Panel = ({ title, description, action, children, className = '', bodyClassName = '' }) => (
  <section
    className={`rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs flex flex-col ${className}`}
  >
    <header className="flex items-start justify-between gap-3 px-5 pt-4 pb-3">
      <div className="min-w-0">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{title}</h3>
        {description && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{description}</p>}
      </div>
      {action}
    </header>
    <div className={`px-5 pb-5 flex-1 min-h-0 ${bodyClassName}`}>{children}</div>
  </section>
);

export const PanelLink = ({ to, children }) => (
  <Link
    to={to}
    className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-primary-700 dark:text-primary-300 hover:underline"
  >
    {children}
    <ArrowRight className="w-3.5 h-3.5" />
  </Link>
);

const Empty = ({ children = 'No data for this period yet.', className = 'h-full' }) => (
  <div className={`flex items-center justify-center text-xs text-slate-500 dark:text-slate-400 py-8 ${className}`}>{children}</div>
);

/** Change vs previous period. All dashboard KPIs are "higher is better". */
export const DeltaPill = ({ change, hasPrevious }) => {
  if (!hasPrevious) {
    return <span className="text-[11px] text-slate-400 dark:text-slate-500">No earlier period to compare</span>;
  }
  if (change === null || change === undefined) {
    return <span className="text-[11px] text-slate-500 dark:text-slate-400">New this period</span>;
  }
  const up = change > 0;
  const flat = change === 0;
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  const tone = flat
    ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
    : up
      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
      : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300';
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${tone}`}>
        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
        {Math.abs(change).toLocaleString('en-IN', { maximumFractionDigits: 1 })}%
      </span>
      <span className="text-[11px] text-slate-500 dark:text-slate-400">vs previous</span>
    </span>
  );
};

/** KPI tile: label, headline value, change, optional caption. */
export const KpiTile = ({ label, value, icon: Icon, change, hasPrevious, caption, loading }) => (
  <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs p-4 flex flex-col gap-2 min-w-0">
    <div className="flex items-center justify-between gap-2">
      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">{label}</p>
      {Icon && (
        <span className="p-1.5 rounded-lg bg-primary-50 text-primary-700 dark:bg-primary-950/60 dark:text-primary-300" aria-hidden="true">
          <Icon className="w-4 h-4" />
        </span>
      )}
    </div>
    <p className="text-2xl font-extrabold tracking-tight tabular-nums text-slate-900 dark:text-slate-100 truncate">
      {loading ? <span className="inline-block h-7 w-24 rounded-md bg-slate-100 dark:bg-slate-800 animate-pulse" /> : value}
    </p>
    <div className="min-h-[20px]">{!loading && <DeltaPill change={change} hasPrevious={hasPrevious} />}</div>
    {caption && !loading && <p className="text-[11px] text-slate-500 dark:text-slate-400 -mt-1">{caption}</p>}
  </div>
);

/**
 * Meter list: one row per item with name, figure and a bar on a shared scale.
 * Used for ranked/part-to-whole data instead of pies.
 */
export const MeterList = ({ rows, valueLabel = (r) => int(r.value), barClass = () => 'bg-[var(--chart-1)]', max }) => {
  const top = max ?? Math.max(1, ...rows.map((r) => num(r.value)));
  return (
    <ul className="space-y-3">
      {rows.map((r) => {
        const pct = top > 0 ? Math.max(num(r.value) > 0 ? 2 : 0, (num(r.value) / top) * 100) : 0;
        return (
          <li key={r.key || r.label} title={r.title || `${r.label}: ${valueLabel(r)}`}>
            <div className="flex items-baseline justify-between gap-3 text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-200 truncate">{r.label}</span>
              <span className="shrink-0 tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {valueLabel(r)}
                {r.sub && <span className="ml-1.5 font-normal text-slate-500 dark:text-slate-400">{r.sub}</span>}
              </span>
            </div>
            <div className="mt-1.5 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div className={`h-full rounded-full ${barClass(r)}`} style={{ width: `${pct}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
};

/* ------------------------------------------------------------------ *
 * Panels
 * ------------------------------------------------------------------ */

export const RevenueTrendPanel = ({ data = [], loading, className }) => {
  const ct = useChartTheme();
  const total = data.reduce((a, d) => a + num(d.revenue), 0);
  const best = data.reduce((b, d) => (num(d.revenue) > num(b?.revenue) ? d : b), null);
  return (
    <Panel
      className={className}
      title="Revenue trend"
      description={
        data.length
          ? `${compactINR(total)} billed over ${data.length} day${data.length > 1 ? 's' : ''}${best && num(best.revenue) > 0 ? ` · best day ${best.day} (${compactINR(best.revenue)})` : ''}`
          : 'Daily net billing revenue'
      }
      action={<PanelLink to="/billing">Billing</PanelLink>}
    >
      <div className="h-64">
        {loading ? (
          <div className="h-full rounded-xl bg-slate-50 dark:bg-slate-800/50 animate-pulse" />
        ) : data.length === 0 || total === 0 ? (
          <Empty>No revenue recorded in this period.</Empty>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={ct.primary} stopOpacity={0.22} />
                  <stop offset="100%" stopColor={ct.primary} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={ct.grid} vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: ct.axis }} tickLine={false} axisLine={{ stroke: ct.grid }} minTickGap={16} />
              <YAxis tick={{ fontSize: 11, fill: ct.axis }} tickLine={false} axisLine={false} width={52} tickFormatter={compactINR} />
              <Tooltip
                {...ct.tooltip}
                cursor={{ stroke: ct.axis, strokeDasharray: '3 3' }}
                formatter={(v) => [formatINR(num(v)), 'Revenue']}
                labelFormatter={(l, p) => (p && p[0] && p[0].payload.date ? `${l} · ${p[0].payload.date}` : l)}
              />
              <Area isAnimationActive={!reduceMotion()} type="monotone" dataKey="revenue" stroke={ct.primary} strokeWidth={2} fill="url(#revFill)" activeDot={{ r: 5, strokeWidth: 2, stroke: ct.tooltip.contentStyle.background }} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </Panel>
  );
};

export const CollectionPanel = ({ collection, loading, className }) => {
  const c = collection || {};
  const rate = c.rate;
  const tone =
    rate === null || rate === undefined ? 'bg-slate-300' : rate >= 90 ? 'bg-emerald-500' : rate >= 70 ? 'bg-amber-500' : 'bg-rose-500';
  const label =
    rate === null || rate === undefined ? 'No bills yet' : rate >= 90 ? 'Healthy' : rate >= 70 ? 'Needs follow-up' : 'At risk';
  return (
    <Panel
      className={className}
      title="Collection efficiency"
      description="Share of billed revenue actually collected"
      action={<PanelLink to="/billing">Dues</PanelLink>}
    >
      {loading ? (
        <div className="h-48 rounded-xl bg-slate-50 dark:bg-slate-800/50 animate-pulse" />
      ) : (
        <div className="flex flex-col gap-4 h-full">
          <div>
            <div className="flex items-end justify-between gap-2">
              <p className="text-4xl font-extrabold tracking-tight tabular-nums text-slate-900 dark:text-slate-100">
                {rate === null || rate === undefined ? '—' : `${Math.round(rate)}%`}
              </p>
              <span className="mb-1 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <span className={`w-2 h-2 rounded-full ${tone}`} aria-hidden="true" />
                {label}
              </span>
            </div>
            <div
              className="mt-3 h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
              role="meter"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={rate ?? 0}
              aria-label="Collection rate"
              title={`Collected ${formatINR(num(c.collected))} of ${formatINR(num(c.billed))}`}
            >
              <div className="h-full rounded-full bg-[var(--chart-1)]" style={{ width: `${Math.min(100, num(rate))}%` }} />
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3">
              <dt className="text-slate-500 dark:text-slate-400">Billed</dt>
              <dd className="mt-0.5 text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">{inr0(c.billed)}</dd>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3">
              <dt className="text-slate-500 dark:text-slate-400">Collected</dt>
              <dd className="mt-0.5 text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">{inr0(c.collected)}</dd>
            </div>
            <div className="col-span-2 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-3 flex items-center justify-between gap-3">
              <div>
                <dt className="text-amber-800 dark:text-amber-300 font-semibold">Outstanding</dt>
                <dd className="text-[11px] text-amber-700/80 dark:text-amber-300/70">
                  {int(c.unpaidBills)} unpaid bill{num(c.unpaidBills) === 1 ? '' : 's'}
                </dd>
              </div>
              <dd className="text-base font-extrabold tabular-nums text-amber-900 dark:text-amber-200">{inr0(c.outstanding)}</dd>
            </div>
          </dl>
        </div>
      )}
    </Panel>
  );
};

/** Monthly sales vs purchases: two series on one ₹ axis, legend + tooltip. */
export const SalesPurchasesPanel = ({ data = [], loading, className }) => {
  const ct = useChartTheme();
  const hasData = data.some((d) => num(d.sales) > 0 || num(d.purchases) > 0);
  const totals = data.reduce((a, d) => ({ s: a.s + num(d.sales), p: a.p + num(d.purchases) }), { s: 0, p: 0 });
  const series = [
    { key: 'sales', label: 'Sales', color: ct.series[0] },
    { key: 'purchases', label: 'Purchases', color: ct.series[1] },
  ];
  return (
    <Panel
      className={className}
      title="Sales vs purchases"
      description={hasData ? `Monthly · sales minus purchases: ${compactINR(totals.s - totals.p)}` : 'Monthly billing against medicine procurement'}
      action={
        <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600 dark:text-slate-300" aria-label="Legend">
          {series.map((s) => (
            <span key={s.key} className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[3px]" style={{ background: s.color }} aria-hidden="true" />
              {s.label}
            </span>
          ))}
        </div>
      }
    >
      <div className="h-64">
        {loading ? (
          <div className="h-full rounded-xl bg-slate-50 dark:bg-slate-800/50 animate-pulse" />
        ) : !hasData ? (
          <Empty>No sales or purchases in this period.</Empty>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={2} barCategoryGap="28%">
              <CartesianGrid stroke={ct.grid} vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: ct.axis }} tickLine={false} axisLine={{ stroke: ct.grid }} />
              <YAxis tick={{ fontSize: 11, fill: ct.axis }} tickLine={false} axisLine={false} width={52} tickFormatter={compactINR} />
              <Tooltip {...ct.tooltip} formatter={(v, name) => [formatINR(num(v)), name === 'sales' ? 'Sales' : 'Purchases']} />
              {series.map((s) => (
                <Bar isAnimationActive={!reduceMotion()} key={s.key} dataKey={s.key} name={s.key} fill={s.color} radius={[4, 4, 0, 0]} maxBarSize={22} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </Panel>
  );
};

const STATUS_STYLE = {
  Completed: 'bg-emerald-500',
  'In Consultation': 'bg-sky-500',
  Waiting: 'bg-slate-400 dark:bg-slate-500',
  'No Show': 'bg-amber-500',
  Cancelled: 'bg-rose-500',
};

export const AppointmentsPanel = ({ statuses = [], visitTypes = [], loading, className }) => {
  const total = statuses.reduce((a, s) => a + num(s.count), 0);
  const visitTotal = visitTypes.reduce((a, v) => a + num(v.count), 0);
  const newCount = num(visitTypes.find((v) => v.type === 'New')?.count);
  const newPct = visitTotal ? Math.round((newCount / visitTotal) * 100) : 0;
  const completed = num(statuses.find((s) => s.status === 'Completed')?.count);
  const noShow = num(statuses.find((s) => s.status === 'No Show')?.count) + num(statuses.find((s) => s.status === 'Cancelled')?.count);

  return (
    <Panel
      className={className}
      title="Appointments"
      description={total ? `${int(total)} booked · ${Math.round((completed / total) * 100)}% completed · ${Math.round((noShow / total) * 100)}% cancelled or no-show` : 'Outcome of appointments in this period'}
      action={<PanelLink to="/appointments">Queue</PanelLink>}
    >
      {loading ? (
        <div className="h-48 rounded-xl bg-slate-50 dark:bg-slate-800/50 animate-pulse" />
      ) : total === 0 ? (
        <Empty>No appointments in this period.</Empty>
      ) : (
        <div className="space-y-5">
          <MeterList
            rows={statuses.map((s) => ({ key: s.status, label: s.status, value: s.count, sub: `${Math.round((num(s.count) / total) * 100)}%` }))}
            max={total}
            barClass={(r) => STATUS_STYLE[r.key] || 'bg-slate-400'}
          />
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-slate-700 dark:text-slate-200">New vs follow-up visits</span>
              <span className="text-slate-500 dark:text-slate-400 tabular-nums">{int(visitTotal)} visits</span>
            </div>
            <div className="flex h-2.5 rounded-full overflow-hidden gap-[2px] bg-white dark:bg-slate-900" title={`New ${newCount} · Follow-up ${visitTotal - newCount}`}>
              <div className="bg-[var(--chart-1)] rounded-l-full" style={{ width: `${newPct}%` }} />
              <div className="bg-[var(--chart-2)] rounded-r-full flex-1" />
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-[3px] bg-[var(--chart-1)]" aria-hidden="true" />
                New <b className="tabular-nums">{newPct}%</b>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-[3px] bg-[var(--chart-2)]" aria-hidden="true" />
                Follow-up <b className="tabular-nums">{visitTotal ? 100 - newPct : 0}%</b>
              </span>
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
};

export const DoctorPerformancePanel = ({ doctors = [], loading, className, onDoctorClick }) => {
  const rows = doctors.filter((d) => num(d.consultations) || num(d.appointments) || num(d.revenue));
  const maxRev = Math.max(1, ...rows.map((d) => num(d.revenue)));
  return (
    <Panel
      className={className}
      title="Doctor performance"
      description="Consultations, completion and revenue per doctor · click a name for full history"
      action={<PanelLink to="/reports">Full report</PanelLink>}
      bodyClassName="px-0"
    >
      {loading ? (
        <div className="mx-5 h-48 rounded-xl bg-slate-50 dark:bg-slate-800/50 animate-pulse" />
      ) : rows.length === 0 ? (
        <Empty>No doctor activity in this period.</Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-[11px] font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                <th className="px-5 py-2 font-semibold">Doctor</th>
                <th className="px-3 py-2 font-semibold text-right">Consults</th>
                <th className="px-3 py-2 font-semibold text-right">Completion</th>
                <th className="px-5 py-2 font-semibold min-w-[180px]">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 6).map((d) => {
                const completion = num(d.appointments) ? Math.round((num(d.completedAppointments) / num(d.appointments)) * 100) : null;
                return (
                  <tr key={d.doctor} className="border-b last:border-0 border-slate-100 dark:border-slate-800 hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-2.5">
                      {onDoctorClick && d.doctorId ? (
                        <button
                          type="button"
                          onClick={() => onDoctorClick({ _id: d.doctorId, name: d.doctor, specialty: d.specialty })}
                          className="font-semibold text-slate-800 dark:text-slate-100 hover:text-primary-700 dark:hover:text-primary-300 hover:underline text-left cursor-pointer"
                          title={`Open ${d.doctor}'s history`}
                        >
                          {d.doctor}
                        </button>
                      ) : (
                        <p className="font-semibold text-slate-800 dark:text-slate-100">{d.doctor}</p>
                      )}
                      {d.specialty && <p className="text-[11px] text-slate-500 dark:text-slate-400">{d.specialty}</p>}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums font-semibold text-slate-800 dark:text-slate-100">{int(d.consultations)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-slate-700 dark:text-slate-200">
                      {completion === null ? '—' : `${completion}%`}
                      {num(d.noShows) > 0 && <span className="block text-[10px] text-amber-700 dark:text-amber-300">{d.noShows} no-show</span>}
                    </td>
                    <td className="px-5 py-2.5" title={formatINR(num(d.revenue))}>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div className="h-full rounded-full bg-[var(--chart-1)]" style={{ width: `${(num(d.revenue) / maxRev) * 100}%` }} />
                        </div>
                        <span className="w-16 text-right tabular-nums font-semibold text-slate-800 dark:text-slate-100">{compactINR(d.revenue)}</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
};

export const TopMedicinesPanel = ({ medicines = [], loading, className }) => (
  <Panel className={className} title="Top-selling medicines" description="By sales value in this period" action={<PanelLink to="/medicines">Catalogue</PanelLink>}>
    {loading ? (
      <div className="h-48 rounded-xl bg-slate-50 dark:bg-slate-800/50 animate-pulse" />
    ) : medicines.length === 0 ? (
      <Empty>No medicine sales in this period.</Empty>
    ) : (
      <MeterList
        rows={medicines.map((m, i) => ({ key: `${m.name}-${i}`, label: `${i + 1}. ${m.name}`, value: m.amount, sub: `${int(m.quantity)} units` }))}
        valueLabel={(r) => inr0(r.value)}
      />
    )}
  </Panel>
);

export const PaymentMethodsPanel = ({ methods = [], loading, className }) => {
  const total = methods.reduce((a, m) => a + num(m.amount), 0);
  return (
    <Panel className={className} title="Payment methods" description={total ? `${inr0(total)} collected` : 'How patients pay'}>
      {loading ? (
        <div className="h-40 rounded-xl bg-slate-50 dark:bg-slate-800/50 animate-pulse" />
      ) : methods.length === 0 ? (
        <Empty>No payments in this period.</Empty>
      ) : (
        <MeterList
          rows={methods.map((m) => ({ key: m.method, label: m.method, value: m.amount, sub: `${Math.round((num(m.amount) / total) * 100)}% · ${int(m.count)} txn` }))}
          valueLabel={(r) => compactINR(r.value)}
        />
      )}
    </Panel>
  );
};

/** Weekday x hour heatmap of appointments (single-hue sequential scale). */
const HEAT_STEPS = [
  'bg-slate-100 dark:bg-slate-800/70 text-transparent',
  'bg-primary-100 dark:bg-primary-950 text-primary-900 dark:text-primary-200',
  'bg-primary-200 dark:bg-primary-900 text-primary-900 dark:text-primary-100',
  'bg-primary-400 dark:bg-primary-700 text-white',
  'bg-primary-600 dark:bg-primary-500 text-white dark:text-slate-950',
  'bg-primary-800 dark:bg-primary-300 text-white dark:text-slate-950',
];
const hourLabel = (h, long = false) => {
  const ap = h >= 12 ? (long ? ' pm' : 'p') : long ? ' am' : 'a';
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}${ap}`;
};

export const PeakHoursPanel = ({ peakHours, loading, className }) => {
  const hours = peakHours?.hours || [];
  const rows = peakHours?.rows || [];
  const max = Math.max(0, ...rows.flatMap((r) => r.counts));
  let peak = null;
  rows.forEach((r) => r.counts.forEach((c, i) => { if (c > 0 && (!peak || c > peak.c)) peak = { c, day: r.day, h: hours[i] }; }));
  const step = (c) => (c <= 0 || max === 0 ? 0 : Math.min(5, Math.ceil((c / max) * 5)));

  return (
    <Panel
      className={className}
      title="Busiest hours"
      description={peak ? `Busiest slot: ${peak.day} around ${hourLabel(peak.h, true)} (${peak.c} appointment${peak.c > 1 ? 's' : ''})` : 'When patients arrive, by weekday and hour'}
    >
      {loading ? (
        <div className="h-48 rounded-xl bg-slate-50 dark:bg-slate-800/50 animate-pulse" />
      ) : hours.length === 0 || max === 0 ? (
        <Empty>No appointments in this period.</Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="border-separate border-spacing-[3px] text-[10px] mx-auto">
            <thead>
              <tr>
                <th />
                {hours.map((h) => (
                  <th key={h} className="font-medium text-slate-500 dark:text-slate-400 pb-1 min-w-[30px]">{hourLabel(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.day}>
                  <th className="pr-2 text-right font-medium text-slate-500 dark:text-slate-400">{r.day}</th>
                  {r.counts.map((c, i) => (
                    <td
                      key={hours[i]}
                      title={`${r.day} ${hourLabel(hours[i], true)}: ${c} appointment${c === 1 ? '' : 's'}`}
                      className={`h-7 min-w-[30px] rounded-[5px] text-center font-semibold tabular-nums ${HEAT_STEPS[step(c)]}`}
                    >
                      {c > 0 ? c : ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] text-slate-500 dark:text-slate-400" aria-hidden="true">
            Fewer
            {HEAT_STEPS.slice(1).map((s) => (
              <span key={s} className={`w-4 h-3 rounded-[3px] ${s.split(' text-')[0]}`} />
            ))}
            More
          </div>
        </div>
      )}
    </Panel>
  );
};

export const DemographicsPanel = ({ demographics, loading, className }) => {
  const gender = demographics?.gender || [];
  const ages = demographics?.ageBands || [];
  const gTotal = gender.reduce((a, g) => a + num(g.count), 0);
  const aMax = Math.max(1, ...ages.map((a) => num(a.count)));
  const gColor = { Female: 'bg-[var(--chart-1)]', Male: 'bg-[var(--chart-2)]', Other: 'bg-slate-400 dark:bg-slate-500' };
  const shown = gender.filter((g) => num(g.count) > 0);

  return (
    <Panel className={className} title="New patients" description={gTotal ? `${int(gTotal)} registered in this period` : 'Who registered in this period'} action={<PanelLink to="/patients">Patients</PanelLink>}>
      {loading ? (
        <div className="h-48 rounded-xl bg-slate-50 dark:bg-slate-800/50 animate-pulse" />
      ) : gTotal === 0 ? (
        <Empty>No new patients in this period.</Empty>
      ) : (
        <div className="space-y-5">
          <div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">Gender</p>
            <div className="flex h-2.5 rounded-full overflow-hidden gap-[2px]">
              {shown.map((g) => (
                <div key={g.gender} className={gColor[g.gender]} style={{ width: `${(num(g.count) / gTotal) * 100}%` }} title={`${g.gender}: ${g.count}`} />
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300">
              {gender.map((g) => (
                <span key={g.gender} className="inline-flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-[3px] ${gColor[g.gender]}`} aria-hidden="true" />
                  {g.gender} <b className="tabular-nums">{Math.round((num(g.count) / gTotal) * 100)}%</b>
                </span>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">Age group</p>
            <div className="flex items-end gap-2 h-28">
              {ages.map((a) => (
                <div key={a.band} className="flex-1 flex flex-col items-center justify-end h-full gap-1" title={`${a.band} yrs: ${a.count}`}>
                  <span className="text-[10px] font-semibold tabular-nums text-slate-700 dark:text-slate-200">{num(a.count) > 0 ? a.count : ''}</span>
                  <div className="w-full max-w-[34px] rounded-t-[4px] bg-[var(--chart-1)]" style={{ height: `${Math.max(num(a.count) > 0 ? 4 : 0, (num(a.count) / aMax) * 80)}%` }} />
                </div>
              ))}
            </div>
            <div className="mt-1 flex gap-2 border-t border-slate-200 dark:border-slate-700 pt-1">
              {ages.map((a) => (
                <span key={a.band} className="flex-1 text-center text-[10px] text-slate-500 dark:text-slate-400">{a.band}</span>
              ))}
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
};

/** Point-in-time items that need someone's attention. */
export const AttentionPanel = ({ cards = {}, loading, className }) => {
  const items = [
    { label: 'Low stock batches', value: int(cards.lowStockMedicines), urgent: num(cards.lowStockMedicines) > 0, to: '/inventory', tone: 'rose' },
    { label: 'Expiring within 30 days', value: int(cards.expiringMedicines), urgent: num(cards.expiringMedicines) > 0, to: '/inventory', tone: 'amber' },
    { label: 'Pending patient payments', value: inr0(cards.pendingPayments), urgent: num(cards.pendingPayments) > 0, to: '/billing', tone: 'amber' },
    { label: "Today's appointments", value: int(cards.todayAppointments), to: '/appointments' },
    { label: 'Stock value on hand', value: compactINR(cards.currentInventoryValue), to: '/inventory' },
    { label: 'Active suppliers', value: int(cards.totalSuppliers), to: '/suppliers' },
  ];
  const dot = { rose: 'bg-rose-500', amber: 'bg-amber-500' };
  return (
    <Panel className={className} title="Needs attention" description="Right now, regardless of the period" bodyClassName="px-2 pb-3">
      {loading ? (
        <div className="mx-3 h-48 rounded-xl bg-slate-50 dark:bg-slate-800/50 animate-pulse" />
      ) : (
        <ul>
          {items.map((it) => (
            <li key={it.label}>
              <Link to={it.to} className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 group">
                <span className="flex items-center gap-2.5 min-w-0 text-xs text-slate-700 dark:text-slate-200">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${it.urgent ? dot[it.tone] : 'bg-slate-300 dark:bg-slate-600'}`} aria-hidden="true" />
                  <span className="truncate">{it.label}</span>
                  {it.urgent && <span className="sr-only">(needs action)</span>}
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">{it.value}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500 dark:text-slate-600" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
};

export const ActivityPanel = ({ activity = [], loading, className }) => (
  <Panel className={className} title="Recent activity" description="Latest actions across the system" action={<PanelLink to="/settings">Audit log</PanelLink>}>
    {loading ? (
      <div className="h-48 rounded-xl bg-slate-50 dark:bg-slate-800/50 animate-pulse" />
    ) : activity.length === 0 ? (
      <Empty>No activity recorded yet.</Empty>
    ) : (
      <ol className="relative space-y-3.5 before:absolute before:left-[13px] before:top-2 before:bottom-2 before:w-px before:bg-slate-200 dark:before:bg-slate-700">
        {activity.map((a) => (
          <li key={a.id} className="relative flex items-start gap-3">
            <span className="relative z-10 mt-0.5 w-[27px] h-[27px] shrink-0 rounded-full bg-primary-50 dark:bg-primary-950 ring-4 ring-white dark:ring-slate-900 text-primary-700 dark:text-primary-300 text-[10px] font-bold flex items-center justify-center">
              {(a.user || '?').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
            </span>
            <div className="min-w-0 text-xs">
              <p className="text-slate-800 dark:text-slate-100">
                <span className="font-semibold">{a.user}</span> <span className="text-slate-600 dark:text-slate-300">{String(a.action || '').toLowerCase()}</span>
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400" title={new Date(a.at).toLocaleString('en-IN')}>{timeAgo(a.at)}</p>
            </div>
          </li>
        ))}
      </ol>
    )}
  </Panel>
);
