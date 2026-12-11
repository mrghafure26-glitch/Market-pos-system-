import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { formatDinar } from '../utils/formatters';
import {
  NeoCard,
  NeoButton,
  StatCard,
  PageHeader,
} from '../components';

const COLORS = ['#6759E8', '#2563EB', '#16865C', '#D88B16', '#EC4899', '#6366F1'];

export const Reports: React.FC = () => {
  const [rangePreset, setRangePreset] = useState<'today' | 'week' | 'month' | '3month' | 'custom'>('month');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [salesStats, setSalesStats] = useState<any>({});
  const [returnsStats, setReturnsStats] = useState<any>({});
  const [dailySeries, setDailySeries] = useState<any[]>([]);
  const [categoryStats, setCategoryStats] = useState<any[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    applyPreset('month');
  }, []);

  const applyPreset = (preset: 'today' | 'week' | 'month' | '3month' | 'custom') => {
    setRangePreset(preset);
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

    let start = todayStr;
    const end = todayStr;

    if (preset === 'today') {
      start = todayStr;
    } else if (preset === 'week') {
      const dayOfWeek = now.getDay() === 0 ? 6 : now.getDay() - 1;
      const d = new Date(now);
      d.setDate(now.getDate() - dayOfWeek);
      start = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    } else if (preset === 'month') {
      start = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`;
    } else if (preset === '3month') {
      const d = new Date(now);
      d.setMonth(now.getMonth() - 2);
      start = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-01`;
    }

    if (preset !== 'custom') {
      setStartDate(start);
      setEndDate(end);
      loadReport(start, end);
    }
  };

  const loadReport = async (start: string, end: string) => {
    try {
      setIsLoading(true);
      const api = window.posApi;
      const [sales, returns, series, cats, top] = await Promise.all([
        api.getSalesStats(start, end),
        api.getReturnsStats(start, end),
        api.getDailySalesByRange(start, end),
        api.getSalesByCategory(start, end),
        api.getTopSellingProducts(5, start, end),
      ]);

      setSalesStats(sales || {});
      setReturnsStats(returns || {});
      setDailySeries(
        (series || []).map((s: any) => ({
          date: s.date.slice(5),
          total: s.total,
          count: s.count,
        }))
      );
      setCategoryStats(cats || []);
      setTopProducts(top || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (startDate && endDate) {
      loadReport(startDate, endDate);
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await window.posApi.exportSalesCsv({ start_date: startDate, end_date: endDate });
      if (res.success) {
        alert(`بە سەرکەوتوویی هەناردە کرا! (${res.count} وەسڵ)\nلە: ${res.path}`);
      } else {
        alert(res.error || 'نەتوانرا هەناردە بکرێت');
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="ڕاپۆرتە گشتییەکان و ئامار"
        subtitle="شیکاری و ئاماری فرۆشتن بەپێی بەروار، جۆر و بەرهەمەکان"
        icon="📈"
        actions={
          <NeoButton
            variant="secondary"
            onClick={handleExportCsv}
            icon="📊"
          >
            هەناردەکردنی ئەم ماوەیە (CSV)
          </NeoButton>
        }
      />

      {/* Date Range Selector Bar */}
      <NeoCard className="p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3.5">
          <div className="flex items-center gap-2 flex-wrap">
            {[
              { id: 'today', label: 'ئەمڕۆ' },
              { id: 'week', label: 'ئەم هەفتەیە' },
              { id: 'month', label: 'ئەم مانگە' },
              { id: '3month', label: '٣ مانگی ڕابردوو' },
              { id: 'custom', label: 'دیاریکراو' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => applyPreset(item.id as any)}
                className={`py-1.5 px-3.5 rounded-xl text-xs font-bold transition-all ${
                  rangePreset === item.id
                    ? 'neo-inset text-primary border border-primary shadow-[inset_2px_2px_4px_#C5CCD6,inset_-2px_-2px_4px_#FFFFFF]'
                    : 'neo-raised-xs text-secondary hover:text-text hover:bg-surface-hover'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {rangePreset === 'custom' && (
            <form onSubmit={handleCustomSubmit} className="flex items-center gap-2.5 text-xs flex-wrap">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="neo-input text-xs py-1.5"
              />
              <span className="font-bold text-secondary">تا</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="neo-input text-xs py-1.5"
              />
              <NeoButton type="submit" variant="primary" size="sm" loading={isLoading}>
                پیشاندان
              </NeoButton>
            </form>
          )}
        </div>
      </NeoCard>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
        <StatCard
          label="کۆی داهاتی ئەم ماوەیە"
          value={formatDinar(salesStats.total_sales)}
          sublabel={`وەسڵەکان: ${salesStats.sale_count || 0} دانە`}
          icon="💰"
          accentColor="var(--color-primary)"
        />

        <StatCard
          label="کاشی (نەقد)"
          value={formatDinar(salesStats.cash_sales)}
          sublabel="لە کڕیاران وەرگیراوە"
          icon="💵"
          accentColor="var(--color-success)"
        />

        <StatCard
          label="کارت"
          value={formatDinar(salesStats.card_sales)}
          sublabel="بە کارت دراوە"
          icon="💳"
          accentColor="#2563EB"
        />

        <StatCard
          label="کۆی پارەی گەڕاوە"
          value={formatDinar(returnsStats.total_amount)}
          sublabel={`${returnsStats.total_items || 0} دانە کاڵا`}
          icon="💸"
          accentColor="var(--color-danger)"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Sales Bar Chart */}
        <NeoCard className="p-5">
          <div className="flex items-center gap-2.5 mb-4 pb-2 border-b border-border">
            <span className="w-8 h-8 rounded-xl neo-inset-sm flex items-center justify-center text-primary text-sm font-bold">
              📊
            </span>
            <h3 className="font-bold text-sm text-text">فرۆشتنی ڕۆژانە لەم ماوەیەدا</h3>
          </div>

          <div className="h-64 w-full">
            {dailySeries.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailySeries}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#D5DBE5" />
                  <XAxis dataKey="date" stroke="#8E9BAE" fontSize={11} tickLine={false} />
                  <YAxis
                    stroke="#8E9BAE"
                    fontSize={11}
                    tickLine={false}
                    tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#E9EDF4',
                      borderRadius: '12px',
                      border: '1px solid #D5DBE5',
                      boxShadow: '4px 4px 10px #C5CCD6, -4px -4px 10px #FFFFFF',
                      fontSize: '12px',
                      direction: 'rtl',
                      fontWeight: 'bold',
                      color: '#263247',
                    }}
                    formatter={(val: any) => [formatDinar(val), 'فرۆش']}
                    labelFormatter={(label) => `بەروار: ${label}`}
                  />
                  <Bar dataKey="total" fill="#6759E8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted text-xs font-semibold">
                هیچ داتایەکی فرۆشتن نییە
              </div>
            )}
          </div>
        </NeoCard>

        {/* Categories Breakdown */}
        <NeoCard className="p-5">
          <div className="flex items-center gap-2.5 mb-4 pb-2 border-b border-border">
            <span className="w-8 h-8 rounded-xl neo-inset-sm flex items-center justify-center text-warning text-sm font-bold">
              🥧
            </span>
            <h3 className="font-bold text-sm text-text">فرۆشتن بەپێی جۆری بەرهەم</h3>
          </div>

          <div className="space-y-3.5">
            {categoryStats.length > 0 ? (
              categoryStats.map((c, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-text">{c.category}</span>
                    <span className="text-secondary font-mono">
                      {formatDinar(c.total)} ({c.percentage}%)
                    </span>
                  </div>
                  <div className="w-full h-3 neo-inset-sm rounded-full overflow-hidden p-0.5">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${c.percentage}%`,
                        backgroundColor: COLORS[i % COLORS.length],
                        boxShadow: `0 2px 6px ${COLORS[i % COLORS.length]}55`,
                      }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <div className="h-48 flex items-center justify-center text-muted text-xs font-semibold">
                هیچ فرۆشێک تۆمار نەکراوە
              </div>
            )}
          </div>
        </NeoCard>
      </div>

      {/* Top products table */}
      <div className="neo-table-container">
        <div className="p-4 bg-surface border-b border-border font-bold text-sm text-text flex items-center gap-2">
          <span>🏆</span>
          <span>پڕفرۆشترین بەرهەمەکان لەم ماوەیەدا</span>
        </div>
        <div className="overflow-x-auto">
          <table className="neo-table">
            <thead>
              <tr>
                <th className="w-16">پلە</th>
                <th>ناوی بەرهەم</th>
                <th className="text-center">بڕی فرۆشراو</th>
                <th>کۆی داهات</th>
              </tr>
            </thead>
            <tbody>
              {topProducts.length > 0 ? (
                topProducts.map((p, idx) => (
                  <tr key={idx}>
                    <td>
                      <span className="w-6 h-6 rounded-lg neo-inset-sm text-primary font-black text-xs flex items-center justify-center">
                        #{idx + 1}
                      </span>
                    </td>
                    <td className="font-bold text-text">{p.product_name}</td>
                    <td className="text-center font-bold text-text">{p.quantity_sold} دانە</td>
                    <td className="font-extrabold text-success">
                      {formatDinar(p.total_revenue)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-muted font-bold text-sm">
                    هیچ فرۆشێک نەدۆزرایەوە
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Reports;
