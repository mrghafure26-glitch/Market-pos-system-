import React, { useEffect, useState } from 'react';
import { formatDinar, PAYMENT_LABELS } from '../utils/formatters';
import {
  NeoCard,
  NeoButton,
  NeoSelect,
  NeoBadge,
  NeoModal,
  PageHeader,
} from '../components';

export const SalesHistory: React.FC = () => {
  const [sales, setSales] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [cashiers, setCashiers] = useState<Array<{ id: number; name: string }>>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Filters
  const [filters, setFilters] = useState({
    search: '',
    start_date: '',
    end_date: '',
    cashier_id: '',
    payment_method: '',
    status: '',
    min_total: '',
    max_total: '',
  });

  // Selected sale details modal
  const [selectedSaleDetails, setSelectedSaleDetails] = useState<any | null>(null);

  // Refund modal
  const [refundTarget, setRefundTarget] = useState<any | null>(null);
  const [refundReason, setRefundReason] = useState('پەشیمان بووەوە');
  const [isRefunding, setIsRefunding] = useState(false);
  const [refundError, setRefundError] = useState('');

  useEffect(() => {
    loadCashiers();
    loadSales();
  }, []);

  const loadCashiers = async () => {
    try {
      const data = await window.posApi.getCashiers();
      setCashiers(data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const loadSales = async () => {
    try {
      setIsLoading(true);
      const cleanedFilters: Record<string, unknown> = {};
      Object.entries(filters).forEach(([k, v]) => {
        if (v !== '') cleanedFilters[k] = v;
      });

      const [salesData, summaryData] = await Promise.all([
        window.posApi.getAllSales(cleanedFilters),
        window.posApi.getSalesSummary(cleanedFilters),
      ]);

      setSales(salesData || []);
      setSummary(summaryData || {});
    } catch (err) {
      console.error('Failed to load sales history:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFilterChange = (key: string, val: string) => {
    setFilters((prev) => ({ ...prev, [key]: val }));
  };

  const handleApplyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    loadSales();
  };

  const handleResetFilters = () => {
    setFilters({
      search: '',
      start_date: '',
      end_date: '',
      cashier_id: '',
      payment_method: '',
      status: '',
      min_total: '',
      max_total: '',
    });
    setTimeout(loadSales, 0);
  };

  const openDetails = async (saleId: number) => {
    try {
      const details = await window.posApi.getSaleDetails(saleId);
      setSelectedSaleDetails(details);
    } catch (err) {
      console.error(err);
    }
  };

  const handleRefund = async () => {
    if (!refundTarget) return;
    setRefundError('');
    try {
      setIsRefunding(true);
      const res = await window.posApi.refundSale({
        sale_id: refundTarget.id,
        reason: refundReason,
        user_id: 1,
      });

      if (res.success) {
        setRefundTarget(null);
        await loadSales();
      } else {
        setRefundError(res.error || 'نەتوانرا وەسڵ بگەڕێندرێتەوە');
      }
    } catch (err: any) {
      setRefundError(err.message || 'هەڵەیەک ڕوویدا');
    } finally {
      setIsRefunding(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const cleanedFilters: Record<string, unknown> = {};
      Object.entries(filters).forEach(([k, v]) => {
        if (v !== '') cleanedFilters[k] = v;
      });
      const res = await window.posApi.exportSalesCsv(cleanedFilters);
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
        title="مێژووی فرۆشتنەکان"
        subtitle="بینین، فلتەرکردن و وردەکاری هەموو وەسڵە تۆمارکراوەکان"
        icon="📜"
        actions={
          <>
            <NeoButton
              variant="secondary"
              onClick={loadSales}
              disabled={isLoading}
              title="نوێکردنەوە"
              icon="🔄"
            >
              نوێکردنەوە
            </NeoButton>
            <NeoButton
              variant="secondary"
              onClick={handleExportCsv}
              icon="📊"
            >
              هەناردەکردنی CSV
            </NeoButton>
          </>
        }
      />

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <NeoCard className="p-3.5" variant="raised-sm">
          <div className="text-[11px] font-bold text-secondary">کۆی فرۆش</div>
          <div className="text-sm sm:text-base font-black text-primary mt-1 truncate">
            {formatDinar(summary.total_sales)}
          </div>
        </NeoCard>

        <NeoCard className="p-3.5" variant="raised-sm">
          <div className="text-[11px] font-bold text-secondary">ژمارەی وەسڵ</div>
          <div className="text-sm sm:text-base font-black text-text mt-1">
            {summary.total_count || 0}
          </div>
        </NeoCard>

        <NeoCard className="p-3.5" variant="raised-sm">
          <div className="text-[11px] font-bold text-secondary">کاشی (نەقد)</div>
          <div className="text-sm sm:text-base font-black text-success mt-1 truncate tabular-nums">
            {formatDinar(summary.cash_total)}
          </div>
        </NeoCard>

        <NeoCard className="p-3.5" variant="raised-sm">
          <div className="text-[11px] font-bold text-secondary">کارت</div>
          <div className="text-sm sm:text-base font-black text-text mt-1 truncate tabular-nums">
            {formatDinar(summary.card_total)}
          </div>
        </NeoCard>

        <NeoCard className="p-3.5" variant="raised-sm">
          <div className="text-[11px] font-bold text-secondary">گەڕاوەتەوە</div>
          <div className="text-sm sm:text-base font-black text-danger mt-1 truncate tabular-nums">
            {formatDinar(summary.refunded_total)}
          </div>
        </NeoCard>

        <NeoCard className="p-3.5" variant="raised-sm">
          <div className="text-[11px] font-bold text-secondary">ناوەندی وەسڵ</div>
          <div className="text-sm sm:text-base font-black text-warning mt-1 truncate tabular-nums">
            {formatDinar(summary.avg_sale)}
          </div>
        </NeoCard>
      </div>

      {/* Filter Card */}
      <NeoCard className="p-4">
        <form onSubmit={handleApplyFilters} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-bold text-secondary mb-1">کۆدی وەسڵ (#)</label>
              <input
                type="text"
                placeholder="نموونە: 12"
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                className="neo-input text-xs py-1.5"
              />
            </div>

            <div>
              <label className="block font-bold text-secondary mb-1">لە بەرواری</label>
              <input
                type="date"
                value={filters.start_date}
                onChange={(e) => handleFilterChange('start_date', e.target.value)}
                className="neo-input text-xs py-1.5"
              />
            </div>

            <div>
              <label className="block font-bold text-secondary mb-1">تا بەرواری</label>
              <input
                type="date"
                value={filters.end_date}
                onChange={(e) => handleFilterChange('end_date', e.target.value)}
                className="neo-input text-xs py-1.5"
              />
            </div>

            <div>
              <label className="block font-bold text-secondary mb-1">کاشێر</label>
              <select
                value={filters.cashier_id}
                onChange={(e) => handleFilterChange('cashier_id', e.target.value)}
                className="neo-select text-xs py-1.5"
              >
                <option value="">هەموو کاشێرەکان</option>
                {cashiers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-secondary mb-1">شێوازی پارەدان</label>
              <select
                value={filters.payment_method}
                onChange={(e) => handleFilterChange('payment_method', e.target.value)}
                className="neo-select text-xs py-1.5"
              >
                <option value="">هەموو</option>
                <option value="cash">کاش (نەقد)</option>
                <option value="card">کارت</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-secondary mb-1">بارودۆخ</label>
              <select
                value={filters.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                className="neo-select text-xs py-1.5"
              >
                <option value="">هەموو</option>
                <option value="completed">تەواوبوو</option>
                <option value="refunded">گەڕاوەتەوە</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-secondary mb-1">کەمترین نرخ</label>
              <input
                type="number"
                placeholder="Min"
                value={filters.min_total}
                onChange={(e) => handleFilterChange('min_total', e.target.value)}
                className="neo-input text-xs py-1.5 text-left"
              />
            </div>

            <div>
              <label className="block font-bold text-secondary mb-1">زۆرترین نرخ</label>
              <input
                type="number"
                placeholder="Max"
                value={filters.max_total}
                onChange={(e) => handleFilterChange('max_total', e.target.value)}
                className="neo-input text-xs py-1.5 text-left"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
            <NeoButton
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleResetFilters}
            >
              پاککردنەوەی فلتەر
            </NeoButton>
            <NeoButton
              type="submit"
              variant="primary"
              size="sm"
              icon="🔍"
            >
              جێبەجێکردنی فلتەر
            </NeoButton>
          </div>
        </form>
      </NeoCard>

      {/* Sales Table */}
      <div className="neo-table-container">
        <div className="overflow-x-auto">
          <table className="neo-table">
            <thead>
              <tr>
                <th>کۆدی وەسڵ</th>
                <th>بەروار و کات</th>
                <th>کۆی گشتی</th>
                <th>پارەدان</th>
                <th>کاشێر</th>
                <th>ژمارەی بەرهەم</th>
                <th>بارودۆخ</th>
                <th className="text-center">کردارەکان</th>
              </tr>
            </thead>
            <tbody>
              {sales.length > 0 ? (
                sales.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <span className="font-mono font-bold text-primary neo-inset-sm px-2 py-0.5 rounded-md text-xs">
                        #{s.id}
                      </span>
                    </td>
                    <td className="text-xs text-secondary font-mono">{s.date}</td>
                    <td className="font-extrabold text-success text-sm">
                      {formatDinar(s.total)}
                    </td>
                    <td>
                      <span className="text-xs font-bold text-text">
                        {PAYMENT_LABELS[s.payment_method] || s.payment_method}
                      </span>
                    </td>
                    <td className="text-xs text-secondary font-semibold">
                      {s.cashier || 'Admin'}
                    </td>
                    <td className="text-xs font-bold text-text">{s.item_count} دانە</td>
                    <td>
                      {s.status === 'refunded' ? (
                        <NeoBadge variant="danger" size="sm">
                          گەڕاوەتەوە
                        </NeoBadge>
                      ) : (
                        <NeoBadge variant="success" size="sm">
                          تەواوبوو
                        </NeoBadge>
                      )}
                    </td>
                    <td>
                      <div className="flex items-center justify-center gap-2">
                        <NeoButton
                          variant="secondary"
                          size="sm"
                          onClick={() => openDetails(s.id)}
                          className="text-primary hover:text-primary-hover"
                        >
                          👁️ وردەکاری
                        </NeoButton>
                        {s.status !== 'refunded' && (
                          <NeoButton
                            variant="secondary"
                            size="sm"
                            onClick={() => setRefundTarget(s)}
                            className="text-danger hover:text-danger-hover"
                          >
                            ↩️ گەڕاندنەوە
                          </NeoButton>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-muted font-bold text-sm">
                    هیچ وەسڵێک نەدۆزرایەوە بەپێی فلتەرەکان
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sale Details Modal */}
      <NeoModal
        isOpen={Boolean(selectedSaleDetails)}
        onClose={() => setSelectedSaleDetails(null)}
        title={`وردەکاری وەسڵی #${selectedSaleDetails?.id}`}
        icon="🧾"
        maxWidth="lg"
        footer={
          <NeoButton variant="primary" onClick={() => setSelectedSaleDetails(null)}>
            داخستن
          </NeoButton>
        }
      >
        {selectedSaleDetails && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-secondary neo-inset-sm p-3 rounded-xl">
              <span>بەروار: {selectedSaleDetails.date}</span>
              <span>کاشێر: {selectedSaleDetails.cashier || 'Admin'}</span>
            </div>

            <div className="max-h-60 overflow-y-auto neo-table-container">
              <table className="neo-table text-xs">
                <thead>
                  <tr>
                    <th>ناوی بەرهەم</th>
                    <th className="text-center">بڕ</th>
                    <th>نرخ</th>
                    <th>کۆی گشتی</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedSaleDetails.items.map((item: any, i: number) => (
                    <tr key={i}>
                      <td className="font-bold text-text">{item.name}</td>
                      <td className="text-center font-bold">{item.quantity}</td>
                      <td className="text-secondary">{formatDinar(item.unit_price)}</td>
                      <td className="font-extrabold text-success">
                        {formatDinar(item.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-3.5 rounded-2xl neo-inset flex items-center justify-between font-bold text-sm">
              <span className="text-primary font-bold">کۆی گشتی وەسڵ:</span>
              <span className="text-xl font-black text-primary">
                {formatDinar(selectedSaleDetails.total)}
              </span>
            </div>
          </div>
        )}
      </NeoModal>

      {/* Full Refund Confirmation Modal */}
      <NeoModal
        isOpen={Boolean(refundTarget)}
        onClose={() => !isRefunding && setRefundTarget(null)}
        title="گەڕاندنەوەی وەسڵ"
        icon="↩️"
        maxWidth="sm"
        footer={
          <>
            <NeoButton
              variant="secondary"
              onClick={() => setRefundTarget(null)}
              disabled={isRefunding}
            >
              پاشگەزبوونەوە
            </NeoButton>
            <NeoButton
              variant="danger"
              onClick={handleRefund}
              loading={isRefunding}
            >
              بەڵێ، بگەڕێنەوە
            </NeoButton>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-text leading-relaxed font-medium">
            ئایا دڵنیایت لە گەڕاندنەوەی تەواوی وەسڵی #{refundTarget?.id} بە بڕی{' '}
            <span className="font-black text-danger">{formatDinar(refundTarget?.total)}</span>؟
            <br />
            <span className="text-secondary">(هەموو بەرهەمەکانی ناو ئەم وەسڵە دەگەڕێنەوە ناو کۆگا)</span>
          </p>

          {refundError && (
            <div className="p-2.5 text-xs text-danger bg-danger-soft rounded-xl neo-inset-sm border border-danger">
              {refundError}
            </div>
          )}

          <NeoSelect
            label="هۆکاری گەڕاندنەوە"
            value={refundReason}
            onChange={(e) => setRefundReason(e.target.value)}
            options={[
              { value: 'پەشیمان بووەوە', label: 'پەشیمان بووەوە' },
              { value: 'خراپ بووە', label: 'خراپ بووە' },
              { value: 'هەڵە براوە', label: 'هەڵە براوە' },
              { value: 'بەرواری بەسەرچووە', label: 'بەرواری بەسەرچووە' },
              { value: 'هیتر', label: 'هیتر' },
            ]}
          />
        </div>
      </NeoModal>
    </div>
  );
};

export default SalesHistory;
