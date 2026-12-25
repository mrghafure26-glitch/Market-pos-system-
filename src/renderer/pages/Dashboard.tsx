import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { formatDinar } from '../utils/formatters';
import { NeoCard, StatCard, NeoButton, PageHeader } from '../components';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    todayTotal: 0,
    todayCount: 0,
    weekTotal: 0,
    weekCount: 0,
    monthTotal: 0,
    monthCount: 0,
    lowStockCount: 0,
    inventoryValue: 0,
    totalProducts: 0,
  });
  const [chartData, setChartData] = useState<any[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Profit & Margin chart state
  const [profitRange, setProfitRange] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [profitSummary, setProfitSummary] = useState({
    totalRevenue: 0,
    totalCost: 0,
    netProfit: 0,
    marginPercent: 0,
  });
  const [profitSeries, setProfitSeries] = useState<
    Array<{ label: string; revenue: number; cost: number; profit: number; margin: number }>
  >([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  useEffect(() => {
    loadProfitAnalytics(profitRange);
  }, [profitRange]);

  const loadProfitAnalytics = async (range: 'daily' | 'weekly' | 'monthly') => {
    try {
      const api = window.posApi;
      if (!api?.getProfitAnalytics) return;
      const res = await api.getProfitAnalytics(range);
      if (res) {
        setProfitSummary(
          res.summary || { totalRevenue: 0, totalCost: 0, netProfit: 0, marginPercent: 0 }
        );
        setProfitSeries(Array.isArray(res.series) ? res.series : []);
      }
    } catch (err) {
      console.error('Error loading profit analytics:', err);
    }
  };

  const loadDashboardData = async () => {
    try {
      setIsLoading(true);
      const api = window.posApi;
      if (!api) return;

      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

      // Calculate Monday of current week
      const dayOfWeek = now.getDay() === 0 ? 6 : now.getDay() - 1;
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - dayOfWeek);
      const weekStartStr = `${weekStart.getFullYear()}-${pad(weekStart.getMonth() + 1)}-${pad(weekStart.getDate())}`;

      // Start of month
      const monthStartStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`;

      // 7 days ago
      const sevenDaysAgo = new Date(now);
      sevenDaysAgo.setDate(now.getDate() - 6);
      const sevenDaysAgoStr = `${sevenDaysAgo.getFullYear()}-${pad(sevenDaysAgo.getMonth() + 1)}-${pad(sevenDaysAgo.getDate())}`;

      const [todayStats, weekStats, monthStats, productStats, series, top] = await Promise.all([
        api.getSalesStats(todayStr, todayStr),
        api.getSalesStats(weekStartStr, todayStr),
        api.getSalesStats(monthStartStr, todayStr),
        api.getProductsStats(),
        api.getDailySalesByRange(sevenDaysAgoStr, todayStr),
        api.getTopSellingProducts(5, monthStartStr, todayStr),
        loadProfitAnalytics(profitRange),
      ]);

      setStats({
        todayTotal: todayStats?.total_sales || 0,
        todayCount: todayStats?.sale_count || 0,
        weekTotal: weekStats?.total_sales || 0,
        weekCount: weekStats?.sale_count || 0,
        monthTotal: monthStats?.total_sales || 0,
        monthCount: monthStats?.sale_count || 0,
        lowStockCount: productStats?.low_stock_count || 0,
        inventoryValue: productStats?.total_value || 0,
        totalProducts: productStats?.total_count || 0,
      });

      setChartData(
        (series || []).map((s: any) => ({
          date: s.date.slice(5),
          total: s.total,
          count: s.count,
        }))
      );
      setTopProducts(top || []);
    } catch (err) {
      console.error('Error loading dashboard:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="داشبۆردی سەرەکی"
        subtitle="کورتەی دۆخی دارایی، فرۆشتن و بەرهەمەکانی مارکێت"
        icon="📊"
        actions={
          <>
            <NeoButton
              variant="secondary"
              onClick={loadDashboardData}
              disabled={isLoading}
              title="نوێکردنەوەی زانیارییەکان"
              icon="🔄"
            >
              نوێکردنەوە
            </NeoButton>
            <NeoButton
              variant="primary"
              onClick={() => navigate('/sales')}
              icon="🛒"
            >
              فرۆشتنی نوێ (POS)
            </NeoButton>
          </>
        }
      />

      {/* 3x2 KPI Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* Today */}
        <StatCard
          label="فرۆشتنی ئەمڕۆ"
          value={formatDinar(stats.todayTotal)}
          sublabel={
            <>
              ژمارەی وەسڵەکان: <span className="font-black text-white mr-1 tabular-nums">{stats.todayCount}</span>
            </>
          }
          icon="📅"
          accentColor="var(--color-primary)"
        />

        {/* This Week */}
        <StatCard
          label="فرۆشتنی ئەم هەفتەیە"
          value={formatDinar(stats.weekTotal)}
          sublabel={
            <>
              ژمارەی وەسڵەکان: <span className="font-black text-white mr-1 tabular-nums">{stats.weekCount}</span>
            </>
          }
          icon="📆"
          accentColor="#94A3B8"
        />

        {/* This Month */}
        <StatCard
          label="فرۆشتنی ئەم مانگە"
          value={formatDinar(stats.monthTotal)}
          sublabel={
            <>
              ژمارەی وەسڵەکان: <span className="font-black text-white mr-1 tabular-nums">{stats.monthCount}</span>
            </>
          }
          icon="💰"
          accentColor="#22C55E"
        />

        {/* Total Products */}
        <StatCard
          label="کۆی بەرهەمەکان لە کۆگا"
          value={`${stats.totalProducts} بەرهەم`}
          sublabel="تەواوی جۆرە تۆمارکراوەکان"
          icon="📦"
          accentColor="#6366F1"
        />

        {/* Low Stock Alerts */}
        <StatCard
          label="ئاگاداری کەمی کۆگا"
          value={`${stats.lowStockCount} کاڵا`}
          sublabel="کەمتر لە ١٠ دانە ماوەتەوە (کلیک بکە)"
          icon="⚠️"
          accentColor="var(--color-danger)"
          onClick={() => navigate('/products')}
        />

        {/* Inventory Total Value */}
        <StatCard
          label="کۆی بەهای سەرمایەی کۆگا"
          value={formatDinar(stats.inventoryValue)}
          sublabel="بەپێی نرخی فرۆشتنی ئێستا"
          icon="💎"
          accentColor="var(--color-warning)"
        />
      </div>

      {/* Charts & Top Products row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 7-Day Sales Trend (2 cols) */}
        <NeoCard className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-border">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl neo-inset-sm flex items-center justify-center text-primary text-sm font-bold">
                📈
              </span>
              <div>
                <h3 className="text-base font-bold text-text">ڕەوتی فرۆشتنی ٧ ڕۆژی ڕابردوو</h3>
                <span className="text-xs text-secondary font-medium">بەپێی کۆی فرۆش و بەروار</span>
              </div>
            </div>
            <span className="text-xs font-bold text-primary neo-inset-sm px-2.5 py-1 rounded-lg">
              ٧ ڕۆژ
            </span>
          </div>

          <div className="h-64 w-full">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0F172A" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#0F172A" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="date" stroke="#64748B" fontSize={11} tickLine={false} />
                  <YAxis
                    stroke="#64748B"
                    fontSize={11}
                    tickLine={false}
                    tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: '10px',
                      border: '1px solid #E2E8F0',
                      boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
                      fontSize: '12px',
                      direction: 'rtl',
                      fontWeight: 'bold',
                      color: '#0F172A',
                    }}
                    formatter={(val: any) => [formatDinar(val), 'فرۆش']}
                    labelFormatter={(label) => `بەروار: ${label}`}
                  />
                  <Area
                    type="monotone"
                    dataKey="total"
                    stroke="#0F172A"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#salesGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted text-sm font-semibold">
                هیچ داتایەکی فرۆشتن تۆمار نەکراوە
              </div>
            )}
          </div>
        </NeoCard>

        {/* Top Products this month (1 col) */}
        <NeoCard className="p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-border">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl neo-inset-sm flex items-center justify-center text-warning text-sm font-bold">
                🏆
              </span>
              <div>
                <h3 className="text-base font-bold text-text">پڕفرۆشترین بەرهەمەکان</h3>
                <span className="text-xs text-secondary">ئەم مانگە</span>
              </div>
            </div>
            <span className="text-xs font-bold text-success neo-inset-sm px-2.5 py-1 rounded-lg">
              Top 5
            </span>
          </div>

          <div className="flex-1 flex flex-col justify-center">
            {topProducts.length > 0 ? (
              <div className="space-y-2.5">
                {topProducts.map((p, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3 rounded-xl neo-raised-xs border border-[rgba(255,255,255,0.7)]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 h-6 rounded-lg neo-inset-sm text-primary font-black text-xs flex items-center justify-center flex-shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-text truncate">
                          {p.product_name}
                        </div>
                        <div className="text-[11px] font-semibold text-secondary">
                          {p.quantity_sold} دانە فرۆشراوە
                        </div>
                      </div>
                    </div>
                    <div className="font-extrabold text-xs text-success neo-inset-sm px-2 py-1 rounded-md flex-shrink-0">
                      {formatDinar(p.total_revenue)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center text-muted text-sm font-semibold">
                هیچ بەرهەمێک نەفرۆشراوە
              </div>
            )}
          </div>
        </NeoCard>
      </div>

      {/* Profit & Profit Margin (%) Analytics Card */}
      <NeoCard className="p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl neo-inset-sm flex items-center justify-center text-primary text-sm font-bold">
              💹
            </span>
            <div>
              <h3 className="text-base font-bold text-text">قازانج و ڕێژەی قازانج (Profit &amp; Margin %)</h3>
              <span className="text-xs text-secondary font-medium">
                داهات، تێچووی کڕین و قازانجی خاوێن بەپێی کات
              </span>
            </div>
          </div>

          <div className="segmented-control">
            {[
              { id: 'daily', label: 'ڕۆژانە' },
              { id: 'weekly', label: 'هەفتانە' },
              { id: 'monthly', label: 'مانگانە' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setProfitRange(tab.id as 'daily' | 'weekly' | 'monthly')}
                className={`segmented-tab ${
                  profitRange === tab.id ? 'segmented-tab-active' : ''
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Compact Summary KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          <div className="p-3.5 rounded-xl neo-card-inset">
            <div className="text-[11px] font-bold text-secondary">کۆی داهات (Revenue)</div>
            <div className="text-base font-black text-text mt-1 tabular-nums">
              {formatDinar(profitSummary.totalRevenue)}
            </div>
          </div>

          <div className="p-3.5 rounded-xl neo-card-inset">
            <div className="text-[11px] font-bold text-secondary">کۆی تێچوو (Cost)</div>
            <div className="text-base font-black text-secondary mt-1 tabular-nums">
              {formatDinar(profitSummary.totalCost)}
            </div>
          </div>

          <div className="p-3.5 rounded-xl dark-summary-card">
            <div className="text-[11px] font-bold" style={{ color: '#CBD5E1' }}>
              قازانجی خاوێن (Net Profit)
            </div>
            <div className="text-base font-black text-white mt-1 tabular-nums">
              {formatDinar(profitSummary.netProfit)}
            </div>
          </div>

          <div className="p-3.5 rounded-xl dark-summary-card">
            <div className="text-[11px] font-bold" style={{ color: '#CBD5E1' }}>
              ڕێژەی قازانج (Margin %)
            </div>
            <div className="text-base font-black text-white mt-1 tabular-nums" dir="ltr">
              {profitSummary.marginPercent}%
            </div>
          </div>
        </div>

        {/* Responsive Profit & Margin Chart */}
        <div className="h-64 w-full">
          {profitSeries.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={profitSeries} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="label" stroke="#64748B" fontSize={11} tickLine={false} />
                <YAxis
                  yAxisId="profit"
                  stroke="#64748B"
                  fontSize={11}
                  tickLine={false}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <YAxis
                  yAxisId="margin"
                  orientation="right"
                  stroke="#15803D"
                  fontSize={11}
                  tickLine={false}
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
                    fontSize: '12px',
                    direction: 'rtl',
                    fontWeight: 'bold',
                    color: '#0F172A',
                  }}
                  formatter={(value: any, name: string) => {
                    if (name === 'margin') return [`${value}%`, 'ڕێژەی قازانج'];
                    return [formatDinar(value), 'قازانج'];
                  }}
                  labelFormatter={(label) => `ماوە: ${label}`}
                />
                <Bar yAxisId="profit" dataKey="profit" fill="#0F172A" radius={[6, 6, 0, 0]} />
                <Line
                  yAxisId="margin"
                  type="monotone"
                  dataKey="margin"
                  stroke="#15803D"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#15803D' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-muted text-sm font-semibold">
              هیچ داتایەکی فرۆشتن نییە بۆ هەژمارکردنی قازانج
            </div>
          )}
        </div>
      </NeoCard>
    </div>
  );
};

export default Dashboard;
