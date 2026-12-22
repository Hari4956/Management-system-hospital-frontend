import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { useChartTheme } from '@/hooks/useTheme';


export const DashboardCharts = ({ chartsData = {} }) => {
  const ct = useChartTheme();
  const COLORS = ct.series;
  const {
    revenueTrend = [],
    monthlyRevenue = [],
    medicineSales = [],
    doctorConsultations = [],
    patientVisits = [],
    purchaseVsSales = [],
  } = chartsData;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 1. Revenue Trend Line Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-extrabold flex items-center justify-between">
            <span>Weekly Revenue Trend</span>
            <span className="text-[10px] text-emerald-600 font-mono">Line Chart</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={revenueTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke={ct.grid} vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: ct.axis }} stroke={ct.grid} />
              <YAxis tick={{ fontSize: 11, fill: ct.axis }} stroke={ct.grid} />
              <Tooltip {...ct.tooltip} formatter={(value) => [`₹${value}`, 'Revenue']} />
              <Line type="monotone" dataKey="revenue" stroke={ct.success} strokeWidth={3} dot={{ r: 4, fill: ct.success }} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* 2. Monthly Revenue Bar Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-extrabold flex items-center justify-between">
            <span>Monthly Hospital Revenue</span>
            <span className="text-[10px] text-primary-600 font-mono">Bar Chart</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyRevenue}>
              <CartesianGrid strokeDasharray="3 3" stroke={ct.grid} vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: ct.axis }} stroke={ct.grid} />
              <YAxis tick={{ fontSize: 11, fill: ct.axis }} stroke={ct.grid} />
              <Tooltip {...ct.tooltip} formatter={(value) => [`₹${value}`, 'Revenue']} />
              <Bar dataKey="revenue" fill={ct.primary} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* 3. Medicine Sales Distribution Pie Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-extrabold flex items-center justify-between">
            <span>Medicine Sales by Category</span>
            <span className="text-[10px] text-purple-600 font-mono">Pie Chart</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={medicineSales}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={3}
                stroke={ct.tooltip.contentStyle.background}
                strokeWidth={2}
                dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                labelLine={{ stroke: ct.axis }}
              >
                {medicineSales.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip {...ct.tooltip} formatter={(val) => [`${val}%`, 'Share']} />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* 4. Doctor Consultations Performance Bar Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-extrabold flex items-center justify-between">
            <span>Doctor Consultations Productivity</span>
            <span className="text-[10px] text-amber-600 font-mono">Bar Chart</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={doctorConsultations}>
              <CartesianGrid strokeDasharray="3 3" stroke={ct.grid} vertical={false} />
              <XAxis dataKey="doctor" tick={{ fontSize: 11, fill: ct.axis }} stroke={ct.grid} />
              <YAxis tick={{ fontSize: 11, fill: ct.axis }} stroke={ct.grid} />
              <Tooltip {...ct.tooltip} formatter={(value) => [value, 'Consultations']} />
              <Bar dataKey="consultations" fill={ct.accent} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* 5. Patient Visits Area Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-extrabold flex items-center justify-between">
            <span>Patient Visit Growth</span>
            <span className="text-[10px] text-accent-600 font-mono">Area Chart</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={patientVisits}>
              <CartesianGrid strokeDasharray="3 3" stroke={ct.grid} vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: ct.axis }} stroke={ct.grid} />
              <YAxis tick={{ fontSize: 11, fill: ct.axis }} stroke={ct.grid} />
              <Tooltip {...ct.tooltip} formatter={(value) => [value, 'Visits']} />
              <Area type="monotone" dataKey="visits" stroke={ct.primary} fill={ct.primary} fillOpacity={0.18} />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* 6. Purchase vs Sales Comparison Line Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-extrabold flex items-center justify-between">
            <span>Procurement vs Sales Comparison</span>
            <span className="text-[10px] text-rose-600 font-mono">Dual Line Chart</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={purchaseVsSales}>
              <CartesianGrid strokeDasharray="3 3" stroke={ct.grid} vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: ct.axis }} stroke={ct.grid} />
              <YAxis tick={{ fontSize: 11, fill: ct.axis }} stroke={ct.grid} />
              <Tooltip {...ct.tooltip} formatter={(value) => [`₹${value}`, 'Value']} />
              <Legend wrapperStyle={{ fontSize: 12, color: ct.axis }} />
              <Line type="monotone" dataKey="sales" name="Sales Revenue" stroke={ct.success} strokeWidth={3} />
              <Line type="monotone" dataKey="purchases" name="Purchases" stroke={ct.danger} strokeWidth={2} strokeDasharray="5 5" />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
};

export default DashboardCharts;
