import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Hash } from 'lucide-react';

const numberSeries = [
  { module: 'Patient Registration', prefix: 'PAT', example: 'PAT-000001', color: 'text-primary-600' },
  { module: 'Appointment Booking', prefix: 'APT', example: 'APT-000001', color: 'text-purple-600' },
  { module: 'Medicine Catalog', prefix: 'MED', example: 'MED-000001', color: 'text-emerald-600' },
  { module: 'Supplier Management', prefix: 'SUP', example: 'SUP-000001', color: 'text-accent-600' },
  { module: 'Purchase Invoice', prefix: 'PUR', example: 'PUR-000001', color: 'text-amber-600' },
  { module: 'Patient Billing Invoice', prefix: 'INV', example: 'INV-000001', color: 'text-rose-600' },
];

export const NumberSeriesPanel = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-extrabold flex items-center gap-2">
          <Hash className="w-4 h-4 text-primary-600" />
          Number Series Configuration
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-2.5">Module</th>
                <th className="px-4 py-2.5">Prefix</th>
                <th className="px-4 py-2.5">Format Example</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
              {numberSeries.map((ns) => (
                <tr key={ns.prefix} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-2.5 font-bold text-slate-900 dark:text-slate-100">{ns.module}</td>
                  <td className={`px-4 py-2.5 font-mono font-extrabold ${ns.color}`}>{ns.prefix}</td>
                  <td className="px-4 py-2.5 font-mono text-slate-600 dark:text-slate-400">{ns.example}</td>
                  <td className="px-4 py-2.5">
                    <Badge variant="success" dot>Auto Sequence</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-slate-400 mt-2">
          Number sequences are auto-managed by each module's ID generator. Prefixes are read-only.
        </p>
      </CardContent>
    </Card>
  );
};

export default NumberSeriesPanel;
