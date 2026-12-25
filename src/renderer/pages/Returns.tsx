import React, { useEffect, useState } from 'react';
import { formatDinar } from '../utils/formatters';
import {
  NeoCard,
  NeoButton,
  StatCard,
  PageHeader,
} from '../components';

const RETURN_REASONS = ['پەشیمان بووەوە', 'خراپ بووە', 'هەڵە براوە', 'بەرواری بەسەرچووە', 'هیتر'];

export const Returns: React.FC = () => {
  // Step 1: Lookup sale
  const [saleIdInput, setSaleIdInput] = useState('');
  const [loadedSale, setLoadedSale] = useState<any | null>(null);
  const [lookupError, setLookupError] = useState('');
  const [isLookingUp, setIsLookingUp] = useState(false);

  // Step 2: Item to return
  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const [returnQty, setReturnQty] = useState('1');
  const [returnReason, setReturnReason] = useState('پەشیمان بووەوە');
  const [returnNote, setReturnNote] = useState('');
  const [processError, setProcessError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Return history & summary
  const [returnsHistory, setReturnsHistory] = useState<any[]>([]);
  const [summary, setSummary] = useState({ total_returns: 0, total_amount: 0, total_items: 0 });

  useEffect(() => {
    loadReturnsHistory();
  }, []);

  const loadReturnsHistory = async () => {
    try {
      const [history, sum] = await Promise.all([
        window.posApi.getAllReturns(),
        window.posApi.getReturnsSummary(),
      ]);
      setReturnsHistory(history || []);
      setSummary(sum || { total_returns: 0, total_amount: 0, total_items: 0 });
    } catch (err) {
      console.error(err);
    }
  };

  const handleLookupSale = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError('');
    setLoadedSale(null);
    setSelectedItem(null);
    const id = parseInt(saleIdInput.trim(), 10);
    if (isNaN(id) || id <= 0) {
      setLookupError('تکایە ژمارەی وەسڵێکی دروست بنووسە');
      return;
    }

    try {
      setIsLookingUp(true);
      const res = await window.posApi.getSaleForReturn(id);
      if (res.success && res.data) {
        setLoadedSale(res.data);
      } else {
        setLookupError(res.error || 'وەسڵ نەدۆزرایەوە');
      }
    } catch (err: any) {
      setLookupError(err.message || 'هەڵە لە گەڕان بەدوای وەسڵدا');
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleProcessReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    setProcessError('');
    if (!loadedSale || !selectedItem) return;

    const qty = parseInt(returnQty, 10);
    if (isNaN(qty) || qty <= 0) {
      setProcessError('تکایە بڕێکی دروست بنووسە');
      return;
    }
    if (qty > selectedItem.remaining_quantity) {
      setProcessError(
        `بڕ ناتوانێت زیاتر بێت لە بڕی ماوە (${selectedItem.remaining_quantity} دانە)`
      );
      return;
    }

    try {
      setIsProcessing(true);
      const res = await window.posApi.processReturn({
        sale_id: loadedSale.id,
        items: [
          {
            sale_item_id: selectedItem.sale_item_id,
            product_id: selectedItem.product_id,
            product_name: selectedItem.product_name,
            quantity: qty,
            unit_price: selectedItem.unit_price,
          },
        ],
        reason: returnReason,
        note: returnNote,
        user_id: 1,
      });

      if (res.success) {
        alert('بە سەرکەوتوویی کاڵاکە گەڕێندرایەوە و کۆگا نوێکرایەوە!');
        setLoadedSale(null);
        setSelectedItem(null);
        setSaleIdInput('');
        await loadReturnsHistory();
      } else {
        setProcessError(res.error || 'نەتوانرا گەڕاندنەوە تۆمار بکرێت');
      }
    } catch (err: any) {
      setProcessError(err.message || 'هەڵەیەک ڕوویدا');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="گەڕاندنەوەی کاڵا (Returns)"
        subtitle="گەڕاندنەوەی بەشێکی کاڵاکانی ناو وەسڵ و خستنەوەی بۆ ناو کۆگا"
        icon="↩️"
      />

      {/* KPI Stats Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <StatCard
          label="کۆی گشتیی پارەی گەڕاوە"
          value={formatDinar(summary.total_amount)}
          sublabel="بڕی گشتیی پارەی دراوەتەوە بە کڕیاران"
          icon="💸"
          accentColor="var(--color-danger)"
        />
        <StatCard
          label="کۆی دانە گەڕاوەکان"
          value={`${summary.total_items} دانە`}
          sublabel="گەڕاوەتەوە بۆ ناو کۆگای مارکێت"
          icon="📦"
          accentColor="#2563EB"
        />
        <StatCard
          label="ژمارەی گەڕاندنەوەکان"
          value={`${summary.total_returns} جار`}
          sublabel="تۆمارکراوە لە سیستەمدا"
          icon="🔄"
          accentColor="var(--color-primary)"
        />
      </div>

      {/* Lookup & Process Return Box */}
      <NeoCard className="p-5 space-y-4">
        <div className="flex items-center gap-2.5 pb-2 border-b border-border">
          <span className="w-8 h-8 rounded-xl neo-inset-sm flex items-center justify-center text-primary text-sm font-bold">
            🔍
          </span>
          <h3 className="font-black text-base text-text">دۆزینەوەی وەسڵ بۆ گەڕاندنەوە</h3>
        </div>

        <form onSubmit={handleLookupSale} className="flex flex-col sm:flex-row gap-3 max-w-md">
          <input
            type="number"
            min="1"
            placeholder="ژمارەی وەسڵ بنووسە (نموونە: 5)..."
            value={saleIdInput}
            onChange={(e) => setSaleIdInput(e.target.value)}
            className="neo-input flex-1 text-left font-mono text-sm"
          />
          <NeoButton
            type="submit"
            variant="primary"
            loading={isLookingUp}
            icon="🔎"
          >
            دۆزینەوە
          </NeoButton>
        </form>

        {lookupError && (
          <div className="p-3 bg-danger-soft text-danger font-bold text-xs rounded-xl neo-inset-sm border border-danger">
            {lookupError}
          </div>
        )}

        {/* Loaded Sale Items to Select */}
        {loadedSale && (
          <div className="pt-4 border-t border-border space-y-4">
            <div className="flex items-center justify-between text-xs font-bold neo-card-inset p-3 rounded-xl">
              <span className="text-secondary">
                وەسڵی #{loadedSale.id} | بەروار: {loadedSale.date} | کاشێر: {loadedSale.cashier}
              </span>
              <span className="text-success font-black text-sm">
                کۆی وەسڵ: {formatDinar(loadedSale.total)}
              </span>
            </div>

            <div className="neo-table-container">
              <div className="overflow-x-auto">
                <table className="neo-table text-xs">
                  <thead>
                    <tr>
                      <th>ناوی بەرهەم</th>
                      <th className="text-center">فرۆشراو</th>
                      <th className="text-center">پێشتر گەڕاوە</th>
                      <th className="text-center">ماوە بۆ گەڕاندنەوە</th>
                      <th>نرخی یەکە</th>
                      <th className="text-center">هەڵبژاردن</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loadedSale.items.map((item: any) => {
                      const isSelected = selectedItem?.sale_item_id === item.sale_item_id;
                      const canReturn = item.remaining_quantity > 0;

                      return (
                        <tr
                          key={item.sale_item_id}
                          className={isSelected ? 'bg-surface-active' : ''}
                        >
                          <td className="font-bold text-text">{item.product_name}</td>
                          <td className="text-center font-bold">{item.sold_quantity}</td>
                          <td className="text-center text-danger font-bold">
                            {item.returned_quantity}
                          </td>
                          <td className="text-center font-black text-success">
                            {item.remaining_quantity}
                          </td>
                          <td className="font-bold text-secondary">{formatDinar(item.unit_price)}</td>
                          <td className="text-center">
                            {canReturn ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedItem(item);
                                  setReturnQty('1');
                                  setProcessError('');
                                }}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                  isSelected
                                    ? 'neo-inset text-primary border border-primary'
                                    : 'neo-raised-xs text-secondary hover:text-text'
                                }`}
                              >
                                {isSelected ? '✓ هەڵبژێردرا' : 'دیاریکردن'}
                              </button>
                            ) : (
                              <span className="text-muted text-[11px] font-semibold">
                                بە تەواوی گەڕاوەتەوە
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Return Processing Form for the selected item */}
            {selectedItem && (
              <form onSubmit={handleProcessReturn} className="neo-card-inset p-4 rounded-2xl space-y-3.5 bg-surface">
                <h4 className="font-bold text-sm text-primary flex items-center gap-2">
                  <span>↩️</span>
                  <span>گەڕاندنەوەی: {selectedItem.product_name}</span>
                </h4>

                {processError && (
                  <div className="p-2.5 text-xs text-danger bg-danger-soft rounded-xl neo-inset-sm border border-danger">
                    {processError}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-secondary mb-1">
                      بڕی گەڕاوە (ماوە: {selectedItem.remaining_quantity}) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={selectedItem.remaining_quantity}
                      required
                      value={returnQty}
                      onChange={(e) => setReturnQty(e.target.value)}
                      className="neo-input text-xs py-2 text-left font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-secondary mb-1">
                      هۆکاری گەڕاندنەوە *
                    </label>
                    <select
                      value={returnReason}
                      onChange={(e) => setReturnReason(e.target.value)}
                      className="neo-select text-xs py-2"
                    >
                      {RETURN_REASONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-secondary mb-1">
                      تێبینی زیادە
                    </label>
                    <input
                      type="text"
                      placeholder="تێبینی زیادە بنووسە..."
                      value={returnNote}
                      onChange={(e) => setReturnNote(e.target.value)}
                      className="neo-input text-xs py-2"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-border">
                  <span className="text-xs font-black text-danger neo-inset-sm px-3 py-1.5 rounded-xl">
                    کۆی بڕی پارەی گەڕاوە:{' '}
                    {formatDinar(
                      (parseInt(returnQty, 10) || 0) * selectedItem.unit_price
                    )}
                  </span>
                  <NeoButton
                    type="submit"
                    variant="danger"
                    loading={isProcessing}
                    icon="↩️"
                  >
                    جێبەجێکردنی گەڕاندنەوە
                  </NeoButton>
                </div>
              </form>
            )}
          </div>
        )}
      </NeoCard>

      {/* Returns History Table */}
      <div className="neo-table-container">
        <div className="p-4 bg-surface border-b border-border font-bold text-sm text-text flex items-center gap-2">
          <span>📜</span>
          <span>تۆماری هەموو گەڕاوەکان</span>
        </div>
        <div className="overflow-x-auto">
          <table className="neo-table">
            <thead>
              <tr>
                <th>کۆدی گەڕاوە</th>
                <th>کۆدی وەسڵ</th>
                <th>بەرهەم</th>
                <th className="text-center">بڕ</th>
                <th>بڕی گەڕاوە</th>
                <th>هۆکار</th>
                <th>بەروار</th>
                <th>کاشێر</th>
              </tr>
            </thead>
            <tbody>
              {returnsHistory.length > 0 ? (
                returnsHistory.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <span className="font-mono text-xs text-secondary neo-inset-sm px-2 py-0.5 rounded-md inline-block">
                        #{r.id}
                      </span>
                    </td>
                    <td>
                      <span className="font-mono font-bold text-primary neo-inset-sm px-2 py-0.5 rounded-md inline-block text-xs">
                        #{r.sale_id}
                      </span>
                    </td>
                    <td className="font-bold text-text">{r.product_name}</td>
                    <td className="text-center font-bold">{r.quantity}</td>
                    <td className="font-extrabold text-danger">
                      {formatDinar(r.total_refund)}
                    </td>
                    <td className="text-xs text-secondary">{r.reason || '-'}</td>
                    <td className="text-xs font-mono text-secondary">{r.return_date}</td>
                    <td className="text-xs text-secondary font-medium">{r.returned_by_name}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-muted font-bold text-sm">
                    هیچ کاڵایەک نەگەڕێندراوەتەوە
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

export default Returns;
