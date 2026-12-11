import React, { useState, useEffect, useRef } from 'react';
import { useCartStore } from '../store/cartStore';
import type { Product, Customer } from '../../models';
import { formatDinar } from '../utils/formatters';
import {
  NeoButton,
  NeoModal,
} from '../components';

export const Sales: React.FC = () => {
  const {
    activeCartIndex,
    carts,
    switchCart,
    addItem,
    updateQuantity,
    setItemQuantity,
    removeItem,
    clearActiveCart,
  } = useCartStore();

  const activeItems = carts[activeCartIndex];

  // Barcode input ref for fast keyboard scanning
  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const [barcodeInput, setBarcodeInput] = useState('');

  // Product quick-search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Payment
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card'>('cash');
  const [isDebtMode, setIsDebtMode] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);

  // UI feedback & modals
  const [errorMessage, setErrorMessage] = useState('');
  const [successReceipt, setSuccessReceipt] = useState<{ saleId: number; text?: string } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Always keep focus on barcode input
  useEffect(() => {
    barcodeInputRef.current?.focus();
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    try {
      const data = await window.posApi.getAllCustomers();
      setCustomers(data || []);
      if (data && data.length > 0) {
        setSelectedCustomerId(data[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleBarcodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    const code = barcodeInput.trim();
    if (!code) return;

    try {
      const product = await window.posApi.getProductByBarcode(code);
      if (product) {
        if (product.quantity <= 0) {
          setErrorMessage(`ئاگاداری: ئەم بەرهەمە لە کۆگا نەماوە (${product.name})`);
          return;
        }
        addItem(product, 1);
        setBarcodeInput('');
      } else {
        setErrorMessage(`بەرهەم نەدۆزرایەوە بەم بارکۆدە: ${code}`);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'هەڵە لە گەڕان بەپێی بارکۆد');
    }
  };

  const handleSearchChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const q = e.target.value;
    setSearchQuery(q);
    if (!q.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    try {
      setIsSearching(true);
      const res = await window.posApi.searchProducts(q);
      setSearchResults(res || []);
    } catch (err) {
      console.error(err);
    }
  };

  const addSearchedProduct = (product: Product) => {
    setErrorMessage('');
    if (product.quantity <= 0) {
      setErrorMessage(`ئاگاداری: ئەم بەرهەمە لە کۆگا نەماوە (${product.name})`);
      return;
    }
    addItem(product, 1);
    setSearchQuery('');
    setSearchResults([]);
    setIsSearching(false);
    barcodeInputRef.current?.focus();
  };

  const grandTotal = activeItems.reduce((sum, item) => sum + item.total, 0);

  const handleCompleteSale = async () => {
    setErrorMessage('');
    if (activeItems.length === 0) {
      setErrorMessage('سەبەتە بەتاڵە - تکایە بەرهەم زیاد بکە');
      return;
    }

    try {
      setIsProcessing(true);
      const saleInput = {
        cart_items: activeItems,
        user_id: 1, // Default Admin
        payment_method: paymentMethod,
      };

      const res = await window.posApi.processSale(saleInput);
      if (!res.success || !res.saleId) {
        setErrorMessage(res.error || 'نەتوانرا فرۆشتنەکە تەواو بکرێت');
        return;
      }

      const saleId = res.saleId;

      // If debt mode is checked, create debt transaction for the customer
      if (isDebtMode && selectedCustomerId) {
        await window.posApi.addDebtTransaction({
          customer_id: selectedCustomerId,
          amount: grandTotal,
          note: `کڕینی کاڵا لە وەسڵی #${saleId}`,
          user_id: 1,
        });
      }

      // Generate receipt
      const receiptRes = await window.posApi.printReceipt(saleId);
      setSuccessReceipt({ saleId, text: receiptRes.receiptText });
      clearActiveCart();
      setIsDebtMode(false);
    } catch (err: any) {
      setErrorMessage(err.message || 'هەڵەیەک ڕوویدا لە کاتی فرۆشتن');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="h-[calc(100vh-112px)] flex flex-col gap-4">
      {/* 3 Carts Selector Tabs */}
      <div className="flex items-center justify-between bg-surface p-2 rounded-2xl neo-raised-sm border border-[rgba(255,255,255,0.7)]">
        <div className="flex items-center gap-2.5">
          {[0, 1, 2].map((idx) => {
            const count = carts[idx].reduce((sum, i) => sum + i.quantity, 0);
            const total = carts[idx].reduce((sum, i) => sum + i.total, 0);
            const isActive = activeCartIndex === idx;

            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  switchCart(idx as 0 | 1 | 2);
                  barcodeInputRef.current?.focus();
                }}
                className={`flex items-center gap-2.5 px-4 py-2 rounded-xl font-bold text-xs transition-all ${
                  isActive
                    ? 'neo-inset text-primary border-2 border-primary shadow-[inset_2px_2px_4px_#C5CCD6,inset_-2px_-2px_4px_#FFFFFF]'
                    : 'neo-raised-xs text-secondary hover:text-text hover:bg-surface-hover'
                }`}
              >
                <span className="text-sm">🛒</span>
                <span>سەبەتەی {idx + 1}</span>
                {count > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                      isActive
                        ? 'neo-raised-xs bg-primary text-white'
                        : 'neo-inset-sm text-primary'
                    }`}
                  >
                    {count} ({formatDinar(total)})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {activeItems.length > 0 && (
          <NeoButton
            variant="ghost"
            size="sm"
            onClick={clearActiveCart}
            className="text-danger hover:text-danger-hover text-xs font-bold neo-raised-xs"
            icon="🗑️"
          >
            بەتاڵکردنی ئەم سەبەتەیە
          </NeoButton>
        )}
      </div>

      {/* Main POS Register Layout: Left (Cart table) | Right (Checkout & scanner) */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-4 min-h-0">
        {/* Left: Cart Items Table (2 cols) */}
        <div className="lg:col-span-2 bg-surface rounded-2xl neo-raised border border-[rgba(255,255,255,0.7)] flex flex-col overflow-hidden">
          {/* Barcode scanner & search bar header */}
          <div className="p-3.5 bg-surface border-b border-border flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Barcode fast scanner form */}
            <form onSubmit={handleBarcodeSubmit} className="flex-1 flex gap-2">
              <div className="relative flex-1">
                <input
                  ref={barcodeInputRef}
                  type="text"
                  placeholder="سکانی بارکۆد یان نووسینی کۆد..."
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  className="neo-input font-mono text-left font-bold py-2 text-sm"
                />
              </div>
              <NeoButton type="submit" variant="primary" size="sm" icon="➕">
                زیادبکە
              </NeoButton>
            </form>

            {/* Quick search input */}
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="گەڕانی خێرا بەپێی ناو..."
                value={searchQuery}
                onChange={handleSearchChange}
                className="neo-input py-2 text-sm"
              />
              {isSearching && searchResults.length > 0 && (
                <div className="absolute top-12 right-0 left-0 bg-surface border border-border rounded-2xl neo-raised-lg z-30 max-h-60 overflow-y-auto divide-y divide-border p-1">
                  {searchResults.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => addSearchedProduct(p)}
                      className="p-2.5 hover:bg-surface-hover rounded-xl cursor-pointer flex items-center justify-between text-xs transition-all"
                    >
                      <div>
                        <span className="font-bold text-text">{p.name}</span>
                        <span className="text-secondary mr-2 font-medium">({p.quantity} لە کۆگا)</span>
                      </div>
                      <span className="font-extrabold text-success neo-inset-sm px-2 py-0.5 rounded-md">
                        {formatDinar(p.price)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Feedback error banner */}
          {errorMessage && (
            <div className="px-4 py-2.5 bg-danger-soft text-danger font-bold text-xs border-b border-border flex items-center justify-between">
              <span>⚠️ {errorMessage}</span>
              <button
                onClick={() => setErrorMessage('')}
                className="text-danger hover:text-danger-hover font-bold text-sm"
              >
                ✕
              </button>
            </div>
          )}

          {/* Items list table */}
          <div className="flex-1 overflow-y-auto">
            <table className="neo-table">
              <thead className="sticky top-0 z-10">
                <tr>
                  <th className="w-12">#</th>
                  <th>ناوی بەرهەم</th>
                  <th>نرخی یەکە</th>
                  <th className="text-center w-36">بڕ</th>
                  <th>کۆی گشتی</th>
                  <th className="text-center w-16">کردار</th>
                </tr>
              </thead>
              <tbody>
                {activeItems.length > 0 ? (
                  activeItems.map((item, idx) => (
                    <tr key={item.product_id}>
                      <td className="text-secondary font-mono text-xs">{idx + 1}</td>
                      <td>
                        <div className="font-bold text-text text-sm">{item.name}</div>
                        <div className="font-mono text-[11px] text-muted">{item.barcode}</div>
                      </td>
                      <td className="text-secondary font-bold">{formatDinar(item.price)}</td>
                      <td>
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.product_id, -1)}
                            className="w-7 h-7 rounded-lg neo-raised-xs active:neo-inset-sm text-text font-black text-sm flex items-center justify-center transition-all"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) =>
                              setItemQuantity(item.product_id, parseInt(e.target.value, 10) || 1)
                            }
                            className="w-12 text-center font-black text-sm neo-inset-sm rounded-lg py-1 border border-border"
                          />
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.product_id, 1)}
                            className="w-7 h-7 rounded-lg neo-raised-xs active:neo-inset-sm text-text font-black text-sm flex items-center justify-center transition-all"
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td className="font-extrabold text-success text-sm">
                        {formatDinar(item.total)}
                      </td>
                      <td className="text-center">
                        <button
                          type="button"
                          onClick={() => removeItem(item.product_id)}
                          className="w-7 h-7 rounded-lg text-danger hover:bg-danger-soft neo-raised-xs active:neo-inset-sm flex items-center justify-center mx-auto transition-all"
                          title="سڕینەوەی ئەم هێڵە"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-24 text-center text-muted font-bold text-sm">
                      🛒 سەبەتە بەتاڵە — بارکۆد سکان بکە یان بەرهەم زیاد بکە
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Checkout & Total Card (1 col) */}
        <div className="bg-surface rounded-2xl neo-raised border border-[rgba(255,255,255,0.7)] p-5 flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="font-black text-base text-text pb-2 border-b border-border flex items-center gap-2">
              <span>💳</span>
              <span>پوختەی پارەدان</span>
            </h3>

            {/* Grand Total display card */}
            <div className="p-4 rounded-2xl neo-inset border border-[rgba(255,255,255,0.4)] text-center bg-surface">
              <div className="text-xs text-primary font-bold">کۆی گشتی بۆ پارەدان</div>
              <div className="text-3xl font-black text-primary mt-1 tracking-tight">
                {formatDinar(grandTotal)}
              </div>
              <div className="text-xs text-secondary mt-1 font-semibold">
                کۆی دانەکان: {activeItems.reduce((s, i) => s + i.quantity, 0)} دانە
              </div>
            </div>

            {/* Payment method selector */}
            <div>
              <label className="block text-xs font-bold text-secondary mb-1.5">
                شێوازی پارەدان
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cash')}
                  className={`py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                    paymentMethod === 'cash'
                      ? 'neo-inset text-success border-2 border-success font-black shadow-[inset_2px_2px_4px_#C5CCD6,inset_-2px_-2px_4px_#FFFFFF]'
                      : 'neo-raised-xs text-secondary hover:text-text'
                  }`}
                >
                  <span>💵</span>
                  <span>کاش (نەقد)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                    paymentMethod === 'card'
                      ? 'neo-inset text-primary border-2 border-primary font-black shadow-[inset_2px_2px_4px_#C5CCD6,inset_-2px_-2px_4px_#FFFFFF]'
                      : 'neo-raised-xs text-secondary hover:text-text'
                  }`}
                >
                  <span>💳</span>
                  <span>کارت</span>
                </button>
              </div>
            </div>

            {/* Customer debt mode */}
            <div className="p-3.5 rounded-2xl neo-card-inset space-y-2.5">
              <label className="flex items-center gap-2 text-xs font-bold text-text cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isDebtMode}
                  onChange={(e) => setIsDebtMode(e.target.checked)}
                  className="accent-primary w-4 h-4 rounded cursor-pointer"
                />
                <span>تۆمارکردن لەسەر حسابی قەرزی کڕیار</span>
              </label>

              {isDebtMode && (
                <div className="space-y-1 pt-1">
                  <label className="block text-[11px] font-bold text-secondary">
                    کڕیار هەڵبژێرە:
                  </label>
                  <select
                    value={selectedCustomerId || ''}
                    onChange={(e) => setSelectedCustomerId(Number(e.target.value))}
                    className="neo-select py-2 text-xs font-bold"
                  >
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({formatDinar(c.debt)})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Complete sale button */}
          <div className="pt-4 border-t border-border">
            <button
              onClick={handleCompleteSale}
              disabled={activeItems.length === 0 || isProcessing}
              className="w-full neo-btn neo-btn-primary py-3.5 text-base font-black flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <span>{isProcessing ? 'تەواودەکرێت...' : '✅ تەواوکردنی فرۆشتن'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Receipt Modal on Sale Completion */}
      <NeoModal
        isOpen={Boolean(successReceipt)}
        onClose={() => {
          setSuccessReceipt(null);
          barcodeInputRef.current?.focus();
        }}
        title="فرۆشتن بە سەرکەوتوویی تەواوبوو!"
        icon="✓"
        maxWidth="sm"
        footer={
          <>
            <NeoButton
              variant="secondary"
              onClick={() => window.print()}
              icon="🖨️"
            >
              چاپکردنی وەسڵ
            </NeoButton>
            <NeoButton
              variant="primary"
              onClick={() => {
                setSuccessReceipt(null);
                barcodeInputRef.current?.focus();
              }}
            >
              داخستن
            </NeoButton>
          </>
        }
      >
        <div className="text-center mb-3">
          <div className="w-12 h-12 rounded-2xl neo-inset-sm text-success text-2xl font-black flex items-center justify-center mx-auto mb-2">
            ✓
          </div>
          <h4 className="text-sm font-bold text-secondary">
            ژمارەی وەسڵ: #{successReceipt?.saleId}
          </h4>
        </div>

        {successReceipt?.text && (
          <div className="neo-inset p-3 rounded-xl font-mono text-xs whitespace-pre-wrap max-h-56 overflow-y-auto leading-relaxed text-text bg-surface border border-border">
            {successReceipt.text}
          </div>
        )}
      </NeoModal>
    </div>
  );
};

export default Sales;
