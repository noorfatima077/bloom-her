import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Package,
  PiggyBank,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import useAuth from '../hooks/useAuth';
import { fetchDashboard } from '../services/dashboardService';
import getErrorMessage from '../utils/getErrorMessage';
import { formatPKR, formatDate } from '../utils/formatters';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';
import Spinner from '../components/spinner';
import Alert from '../components/alert';
import { RevenueExpensesChart, ProductPerformanceChart } from '../components/DashboardCharts';

const RANGES = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This week' },
  { value: 'month', label: 'This month' },
];

const CHART_NOTE = {
  today: 'Last 7 days',
  week: 'This week so far',
  month: 'This month so far',
};

const STEPS = [
  {
    to: '/products',
    icon: Package,
    title: 'Add your products',
    text: 'List what you sell with its cost and selling price, so we can work out your real profit.',
  },
  {
    to: '/orders',
    icon: ShoppingBag,
    title: 'Record a sale',
    text: 'Log an order and your stock updates automatically.',
  },
  {
    to: '/ai-transactions',
    icon: Sparkles,
    title: 'Try the AI shortcut',
    text: 'Type something like "Sold 3 dresses for 4500" and we fill in the form for you.',
  },
];

export default function Dashboard() {
  const { user } = useAuth();
  const firstName = user.name.split(' ')[0];

  const [range, setRange] = useState('month');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError('');

    fetchDashboard(range)
      .then((result) => !ignore && setData(result))
      .catch((err) => !ignore && setError(getErrorMessage(err)))
      .finally(() => !ignore && setLoading(false));

    return () => {
      ignore = true;
    };
  }, [range, reloadKey]);

  const rangeTabs = (
    <div className="neu-inset p-1 flex gap-1" role="tablist" aria-label="Time period">
      {RANGES.map((r) => (
        <button
          key={r.value}
          role="tab"
          aria-selected={range === r.value}
          onClick={() => setRange(r.value)}
          className={`rounded-xl px-3.5 py-1.5 text-sm font-medium transition ${
            range === r.value ? 'btn-soft' : 'text-muted hover:text-violet-600'
          }`}
        >
          {r.label}
        </button>
      ))}
    </div>
  );

  const header = (
    <PageHeader
      title={`Hello, ${firstName}`}
      subtitle={`Here is how ${user.businessName} is doing.`}
      action={rangeTabs}
    />
  );

  if (!data && loading) {
    return (
      <>
        {header}
        <Spinner label="Crunching your numbers..." />
      </>
    );
  }

  if (!data && error) {
    return (
      <>
        {header}
        <div className="space-y-3">
          <Alert>{error}</Alert>
          <button className="btn-soft" onClick={() => setReloadKey((k) => k + 1)}>
            Try again
          </button>
        </div>
      </>
    );
  }

  const { stats, chart, products, lowStock, recent } = data;
  const hasChartData = chart.some((d) => d.revenue > 0 || d.expenses > 0);
  const hasAnyActivity = recent.length > 0;

  return (
    <>
      {header}

      {error && (
        <div className="mb-5">
          <Alert>{error}</Alert>
        </div>
      )}

      <div className={`space-y-6 transition-opacity ${loading ? 'opacity-60' : ''}`}>
        {/* Key numbers */}
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={TrendingUp}
            label="Total sales"
            value={formatPKR(stats.sales)}
            hint="From completed orders"
          />
          <StatCard
            icon={Wallet}
            label="Total expenses"
            value={formatPKR(stats.expenses)}
            hint={`${stats.expenseCount} expense${stats.expenseCount === 1 ? '' : 's'}`}
          />
          <StatCard
            icon={PiggyBank}
            label="Net profit"
            value={formatPKR(stats.netProfit)}
            hint="Sales minus expenses"
            negative={stats.netProfit < 0}
          />
          <StatCard
            icon={ShoppingBag}
            label="Total orders"
            value={stats.orders}
            hint={stats.pendingOrders > 0 ? `${stats.pendingOrders} still pending` : 'Completed orders'}
          />
        </div>

        {/* Getting started guide for new accounts */}
        {!hasAnyActivity && (
          <div className="neu p-6">
            <h3 className="font-semibold">Getting started</h3>
            <p className="text-sm text-muted mt-1">
              Three quick steps. Your charts and numbers will fill in as you add data.
            </p>
            <div className="grid gap-5 mt-6 md:grid-cols-3">
              {STEPS.map(({ to, icon: Icon, title, text }, index) => (
                <Link key={to} to={to} className="neu p-5 block transition hover:-translate-y-0.5">
                  <div className="flex items-center justify-between">
                    <div className="neu-icon">
                      <Icon size={20} />
                    </div>
                    <span className="text-xs font-semibold text-muted">Step {index + 1}</span>
                  </div>
                  <h4 className="font-semibold mt-4">{title}</h4>
                  <p className="text-sm text-muted mt-1">{text}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-violet-600">
                    Start <ArrowRight size={14} />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Charts */}
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="neu p-5">
            <div className="flex items-baseline justify-between mb-3">
              <h3 className="font-semibold">Sales vs expenses</h3>
              <span className="text-xs text-muted">{CHART_NOTE[range]}</span>
            </div>
            {hasChartData ? (
              <RevenueExpensesChart data={chart} />
            ) : (
              <EmptyState
                icon={TrendingUp}
                title="Nothing to chart yet"
                message="Completed sales and expenses in this period will show up here."
              />
            )}
          </div>

          <div className="neu p-5">
            <div className="flex items-baseline justify-between mb-3">
              <h3 className="font-semibold">Product performance</h3>
              <span className="text-xs text-muted">Top products by units sold</span>
            </div>
            {products.length > 0 ? (
              <ProductPerformanceChart data={products} />
            ) : (
              <EmptyState
                icon={Package}
                title="No completed sales in this period"
                message="Once an order is completed, your products will be compared here."
              />
            )}
          </div>
        </div>

        {/* Best sellers + low stock */}
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="neu p-5">
            <h3 className="font-semibold mb-4">Best-selling products</h3>
            {products.length === 0 ? (
              <p className="text-sm text-muted">No completed sales in this period yet.</p>
            ) : (
              <ol className="space-y-3">
                {products.slice(0, 5).map((p, index) => (
                  <li key={p.productId} className="flex items-center gap-3">
                    <span className="neu-icon text-sm font-semibold" style={{ width: '2rem', height: '2rem' }}>
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{p.name}</p>
                      <p className="text-xs text-muted">
                        {p.units} sold · profit {formatPKR(p.profit)}
                      </p>
                    </div>
                    <p className="text-sm font-semibold">{formatPKR(p.revenue)}</p>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="neu p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">Low-stock products</h3>
              {lowStock.count > 0 && (
                <span className="rounded-full px-2.5 py-0.5 text-xs font-medium bg-amber-100 text-amber-700">
                  {lowStock.count} to restock
                </span>
              )}
            </div>
            {lowStock.items.length === 0 ? (
              <p className="text-sm text-muted">Everything is well stocked right now.</p>
            ) : (
              <ul className="space-y-3">
                {lowStock.items.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium truncate">{p.name}</p>
                      <p className="text-xs text-muted">Minimum {p.minStockLevel}</p>
                    </div>
                    {p.stock === 0 ? (
                      <span className="rounded-full px-2.5 py-0.5 text-xs font-medium bg-rose-100 text-rose-700">
                        Out of stock
                      </span>
                    ) : (
                      <span className="rounded-full px-2.5 py-0.5 text-xs font-medium bg-amber-100 text-amber-700">
                        {p.stock} left
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {lowStock.count > 0 && (
              <Link
                to="/products"
                className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-violet-600"
              >
                Manage products <ArrowRight size={14} />
              </Link>
            )}
          </div>
        </div>

        {/* Recent transactions */}
        <div className="neu p-5">
          <h3 className="font-semibold mb-4">Recent transactions</h3>
          {recent.length === 0 ? (
            <p className="text-sm text-muted">Your latest sales and expenses will appear here.</p>
          ) : (
            <ul className="space-y-4">
              {recent.map((item) => {
                const isSale = item.type === 'sale';
                return (
                  <li key={`${item.type}-${item.id}`} className="flex items-center gap-3">
                    <div
                      className={`neu-icon ${isSale ? 'text-emerald-500' : 'text-rose-500'}`}
                      style={{ width: '2.25rem', height: '2.25rem', color: isSale ? '#10b981' : '#f43f5e' }}
                    >
                      {isSale ? <ArrowUpRight size={18} /> : <ArrowDownLeft size={18} />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{item.title}</p>
                      <p className="text-xs text-muted truncate">
                        {item.subtitle} · {formatDate(item.date)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`font-semibold ${isSale ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {isSale ? '+' : '−'}
                        {formatPKR(item.amount)}
                      </p>
                      {isSale && item.status === 'Pending' && (
                        <span className="rounded-full px-2 py-0.5 text-xs font-medium bg-amber-100 text-amber-700">
                          Pending
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
