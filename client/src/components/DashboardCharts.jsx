import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatPKR } from '../utils/formatters';

const VIOLET = '#8b6fe0';
const PETAL = '#e58bb8';
const GRID = 'rgba(139, 111, 224, 0.15)';
const AXIS = { fontSize: 12, fill: '#7b6f8f' };

const compact = (value) => (value >= 1000 ? `${Math.round(value / 100) / 10}k` : String(value));

const shortDay = (key) =>
  new Date(`${key}T12:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });

const tooltipStyle = {
  background: 'rgba(255, 255, 255, 0.92)',
  border: 'none',
  borderRadius: 12,
  boxShadow: '0 8px 24px rgba(139, 111, 224, 0.2)',
  fontSize: 13,
};

export function RevenueExpensesChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={GRID} />
        <XAxis
          dataKey="date"
          tickFormatter={shortDay}
          tick={AXIS}
          axisLine={false}
          tickLine={false}
          interval="preserveStartEnd"
          minTickGap={16}
        />
        <YAxis tickFormatter={compact} tick={AXIS} axisLine={false} tickLine={false} />
        <Tooltip
          contentStyle={tooltipStyle}
          cursor={{ fill: 'rgba(139, 111, 224, 0.08)' }}
          labelFormatter={shortDay}
          formatter={(value, name) => [formatPKR(value), name]}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="revenue" name="Sales" fill={VIOLET} radius={[6, 6, 0, 0]} maxBarSize={28} />
        <Bar dataKey="expenses" name="Expenses" fill={PETAL} radius={[6, 6, 0, 0]} maxBarSize={28} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ProductPerformanceChart({ data }) {
  const rows = data.map((p) => ({
    ...p,
    label: p.name.length > 16 ? `${p.name.slice(0, 15)}…` : p.name,
  }));

  return (
    <ResponsiveContainer width="100%" height={Math.max(240, rows.length * 62)}>
      <BarChart data={rows} layout="vertical" margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={GRID} />
        <XAxis type="number" tickFormatter={compact} tick={AXIS} axisLine={false} tickLine={false} />
        <YAxis
          type="category"
          dataKey="label"
          width={110}
          tick={AXIS}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          cursor={{ fill: 'rgba(139, 111, 224, 0.08)' }}
          formatter={(value, name) => [formatPKR(value), name]}
          labelFormatter={(_, payload) => payload?.[0]?.payload?.name ?? ''}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="revenue" name="Sales" fill={VIOLET} radius={[0, 6, 6, 0]} maxBarSize={16} />
        <Bar dataKey="profit" name="Profit" fill={PETAL} radius={[0, 6, 6, 0]} maxBarSize={16} />
      </BarChart>
    </ResponsiveContainer>
  );
}