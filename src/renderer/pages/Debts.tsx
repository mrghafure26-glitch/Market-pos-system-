import React, { useEffect, useState } from 'react';
import type { Customer, DebtTransaction } from '../../models';
import { formatDinar } from '../utils/formatters';
import {
  NeoCard,
  NeoButton,
  NeoInput,
  NeoModal,
  StatCard,
  PageHeader,
  SearchBar,
} from '../components';

export const Debts: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [stats, setStats] = useState({ total_customers: 0, customers_with_debt: 0, total_active_debts: 0 });
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Selected customer for history modal
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [transactions, setTransactions] = useState<DebtTransaction[]>([]);

  // Add / Edit customer modal
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [customerForm, setCustomerForm] = useState({ name: '', phone: '', address: '' });
  const [customerError, setCustomerError] = useState('');
  const [isSavingCustomer, setIsSavingCustomer] = useState(false);

  // Record Transaction modal
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [txCustomer, setTxCustomer] = useState<Customer | null>(null);
  const [txType, setTxType] = useState<'debt' | 'payment'>('payment'); // debt = +, payment = -
  const [txAmount, setTxAmount] = useState('');
  const [txNote, setTxNote] = useState('');
  const [txError, setTxError] = useState('');
  const [isSavingTx, setIsSavingTx] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [custList, custStats] = await Promise.all([
        window.posApi.getAllCustomers(),
        window.posApi.getCustomersStats(),
      ]);
      setCustomers(custList || []);
      setStats(custStats || { total_customers: 0, customers_with_debt: 0, total_active_debts: 0 });
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const q = e.target.value;
    setSearchQuery(q);
    try {
      const res = await window.posApi.searchCustomers(q);
      setCustomers(res || []);
    } catch (err) {
      console.error(err);
    }
  };

  const openCustomerModal = (c?: Customer) => {
    if (c) {
      setEditingCustomer(c);
      setCustomerForm({ name: c.name, phone: c.phone || '', address: c.address || '' });
    } else {
      setEditingCustomer(null);
      setCustomerForm({ name: '', phone: '', address: '' });
    }
    setCustomerError('');
    setIsCustomerModalOpen(true);
  };

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustomerError('');
    if (!customerForm.name.trim()) {
      setCustomerError('تکایە ناوی کڕیار بنووسە');
      return;
    }

    try {
      setIsSavingCustomer(true);
      if (editingCustomer) {
        const res = await window.posApi.updateCustomer(editingCustomer.id, {
          name: customerForm.name.trim(),
          phone: customerForm.phone.trim(),
          address: customerForm.address.trim(),
        });
        if (!res.success) {
          setCustomerError(res.error || 'نەتوانرا نوێ بکرێتەوە');
          return;
        }
      } else {
        const res = await window.posApi.addCustomer({
          name: customerForm.name.trim(),
          phone: customerForm.phone.trim(),
          address: customerForm.address.trim(),
        });
        if (!res.success) {
          setCustomerError(res.error || 'نەتوانرا کڕیار زیاد بکرێت');
          return;
        }
      }

      setIsCustomerModalOpen(false);
      await loadData();
    } catch (err: any) {
      setCustomerError(err.message || 'هەڵەیەک ڕوویدا');
    } finally {
      setIsSavingCustomer(false);
    }
  };

  const handleDeleteCustomer = async (id: number) => {
    if (!confirm('ئایا دڵنیایت لە سڕینەوەی ئەم کڕیارە و تەواوی مامەڵەکانی؟')) return;
    try {
      const res = await window.posApi.deleteCustomer(id);
      if (res.success) {
        await loadData();
      } else {
        alert(res.error || 'نەتوانرا بسڕدرێتەوە');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const openTransactionsModal = async (c: Customer) => {
    setSelectedCustomer(c);
    try {
      const txs = await window.posApi.getCustomerTransactions(c.id);
      setTransactions(txs || []);
    } catch (err) {
      console.error(err);
    }
  };

  const openRecordTx = (c: Customer, defaultType: 'debt' | 'payment') => {
    setTxCustomer(c);
    setTxType(defaultType);
    setTxAmount('');
    setTxNote(defaultType === 'payment' ? 'دانەوەی قەرز' : 'کڕینی کاڵا بە قەرز');
    setTxError('');
    setIsTxModalOpen(true);
  };

  const handleRecordTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    setTxError('');
    if (!txCustomer) return;

    const amountNum = parseFloat(txAmount.replace(/[,\u066C]/g, '').trim());
    if (isNaN(amountNum) || amountNum <= 0) {
      setTxError('تکایە بڕێکی دروست بنووسە');
      return;
    }
    if (!txNote.trim()) {
      setTxError('تکایە تێبینی بنووسە');
      return;
    }

    try {
      setIsSavingTx(true);
      // Payment reduces debt (negative), new debt increases (positive)
      const finalAmount = txType === 'payment' ? -amountNum : amountNum;
      const res = await window.posApi.addDebtTransaction({
        customer_id: txCustomer.id,
        amount: finalAmount,
        note: txNote.trim(),
        user_id: 1,
      });

      if (res.success) {
        setIsTxModalOpen(false);
        await loadData();
        if (selectedCustomer && selectedCustomer.id === txCustomer.id) {
          const updatedTxs = await window.posApi.getCustomerTransactions(txCustomer.id);
          setTransactions(updatedTxs || []);
        }
      } else {
        setTxError(res.error || 'نەتوانرا مامەڵە تۆمار بکرێت');
      }
    } catch (err: any) {
      setTxError(err.message || 'هەڵەیەک ڕوویدا');
    } finally {
      setIsSavingTx(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="بەڕێوەبردنی قەرزەکان و کڕیاران"
        subtitle="تۆمارکردنی قەرزی کڕیاران، وەرگرتنەوە و مێژووی مامەڵە داراییەکان"
        icon="💰"
        actions={
          <>
            <NeoButton
              variant="secondary"
              onClick={loadData}
              disabled={isLoading}
              title="نوێکردنەوە"
              icon="🔄"
            >
              نوێکردنەوە
            </NeoButton>
            <NeoButton
              variant="primary"
              onClick={() => openCustomerModal()}
              icon="➕"
            >
              زیادکردنی کڕیاری نوێ
            </NeoButton>
          </>
        }
      />

      {/* KPI Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <StatCard
          label="کۆی قەرزە ماوەکان"
          value={formatDinar(stats.total_active_debts)}
          sublabel="بڕی تەواوی قەرز لەسەر خەڵک"
          icon="💳"
          accentColor="var(--color-primary)"
        />

        <StatCard
          label="کڕیارە قەرزدارەکان"
          value={`${stats.customers_with_debt} کەس`}
          sublabel="ئەوانەی بڕی قەرزیان > ٠ دینارە"
          icon="👥"
          accentColor="var(--color-danger)"
        />

        <StatCard
          label="کۆی کڕیارە تۆمارکراوەکان"
          value={`${stats.total_customers} کڕیار`}
          sublabel="تەواوی دایرێکتۆریی کڕیارانی مارکێت"
          icon="📋"
          accentColor="#2563EB"
        />
      </div>

      {/* Search Bar Card */}
      <NeoCard className="p-4">
        <SearchBar
          value={searchQuery}
          onChange={handleSearch}
          onClear={() => {
            setSearchQuery('');
            loadData();
          }}
          placeholder="گەڕان بەپێی ناوی کڕیار یان ژمارەی مۆبایل..."
        />
      </NeoCard>

      {/* Customers List Table */}
      <div className="neo-table-container">
        <div className="overflow-x-auto">
          <table className="neo-table">
            <thead>
              <tr>
                <th>کۆد</th>
                <th>ناوی کڕیار</th>
                <th>ژمارەی مۆبایل</th>
                <th>ناونیشان</th>
                <th>بڕی قەرز</th>
                <th className="text-center">کردارەکان</th>
              </tr>
            </thead>
            <tbody>
              {customers.length > 0 ? (
                customers.map((c) => {
                  const hasDebt = c.debt > 0;
                  return (
                    <tr key={c.id}>
                      <td>
                        <span className="font-mono text-xs font-bold text-secondary neo-inset-sm px-2 py-0.5 rounded-md inline-block">
                          #{c.id}
                        </span>
                      </td>
                      <td>
                        <span className="font-bold text-text text-sm">{c.name}</span>
                      </td>
                      <td className="font-mono text-xs text-secondary">{c.phone || '-'}</td>
                      <td className="text-xs text-secondary">{c.address || '-'}</td>
                      <td>
                        <span
                          className={`font-black text-sm neo-inset-sm px-2.5 py-1 rounded-md inline-block ${
                            hasDebt ? 'text-danger' : 'text-success'
                          }`}
                        >
                          {formatDinar(c.debt)}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center justify-center gap-1.5 flex-wrap">
                          <NeoButton
                            variant="secondary"
                            size="sm"
                            onClick={() => openRecordTx(c, 'payment')}
                            className="text-success hover:text-success-hover"
                          >
                            💵 دانەوە
                          </NeoButton>
                          <NeoButton
                            variant="secondary"
                            size="sm"
                            onClick={() => openRecordTx(c, 'debt')}
                            className="text-danger hover:text-danger-hover"
                          >
                            ➕ قەرز
                          </NeoButton>
                          <NeoButton
                            variant="secondary"
                            size="sm"
                            onClick={() => openTransactionsModal(c)}
                            className="text-primary hover:text-primary-hover"
                          >
                            📜 مێژوو
                          </NeoButton>
                          <NeoButton
                            variant="secondary"
                            size="sm"
                            onClick={() => openCustomerModal(c)}
                            title="دەستکاری"
                          >
                            ✏️
                          </NeoButton>
                          <NeoButton
                            variant="secondary"
                            size="sm"
                            onClick={() => handleDeleteCustomer(c.id)}
                            title="سڕینەوە"
                            className="text-danger hover:text-danger-hover"
                          >
                            🗑️
                          </NeoButton>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-muted font-bold text-sm">
                    هیچ کڕیارێک نەدۆزرایەوە
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Transactions Ledger Modal */}
      <NeoModal
        isOpen={Boolean(selectedCustomer)}
        onClose={() => setSelectedCustomer(null)}
        title={`مێژووی مامەڵەکانی: ${selectedCustomer?.name}`}
        icon="📜"
        maxWidth="lg"
        footer={
          <NeoButton variant="primary" onClick={() => setSelectedCustomer(null)}>
            داخستن
          </NeoButton>
        }
      >
        {selectedCustomer && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-2xl neo-card-inset flex items-center justify-between text-xs">
              <span className="font-bold text-secondary">کۆی قەرزی ئێستا:</span>
              <span className="text-base font-black text-danger">
                {formatDinar(selectedCustomer.debt)}
              </span>
            </div>

            <div className="max-h-72 overflow-y-auto neo-table-container">
              <table className="neo-table text-xs">
                <thead className="sticky top-0 z-10">
                  <tr>
                    <th>بەروار</th>
                    <th>بڕ</th>
                    <th>تێبینی</th>
                    <th>تۆمارکەر</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.length > 0 ? (
                    transactions.map((tx) => {
                      const isPayment = tx.amount < 0;
                      return (
                        <tr key={tx.id}>
                          <td className="font-mono text-secondary">{tx.date}</td>
                          <td className="font-black">
                            <span
                              className={`neo-inset-sm px-2 py-0.5 rounded-md inline-block ${
                                isPayment ? 'text-success' : 'text-danger'
                              }`}
                            >
                              {isPayment ? '-' : '+'}
                              {formatDinar(Math.abs(tx.amount))}
                            </span>
                          </td>
                          <td className="text-text font-medium">{tx.note}</td>
                          <td className="text-secondary">{tx.user_name || 'Admin'}</td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-muted font-bold">
                        هیچ مامەڵەیەک تۆمار نەکراوە
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </NeoModal>

      {/* Record Transaction Modal */}
      <NeoModal
        isOpen={isTxModalOpen && Boolean(txCustomer)}
        onClose={() => !isSavingTx && setIsTxModalOpen(false)}
        title={txType === 'payment' ? '💵 تۆمارکردنی دانەوەی قەرز' : '➕ تۆمارکردنی قەرزی نوێ'}
        icon={txType === 'payment' ? '💵' : '➕'}
        maxWidth="sm"
        footer={
          <>
            <NeoButton
              variant="secondary"
              onClick={() => setIsTxModalOpen(false)}
              disabled={isSavingTx}
            >
              پاشگەزبوونەوە
            </NeoButton>
            <NeoButton
              variant={txType === 'payment' ? 'success' : 'primary'}
              onClick={handleRecordTransaction}
              loading={isSavingTx}
            >
              تۆمارکردنی مامەڵە
            </NeoButton>
          </>
        }
      >
        <form onSubmit={handleRecordTransaction} className="space-y-3.5">
          <div className="neo-card-inset p-3 rounded-xl text-xs">
            <span className="text-secondary">کڕیار: </span>
            <span className="font-bold text-text">{txCustomer?.name}</span>
          </div>

          {txError && (
            <div className="p-2.5 text-xs text-danger bg-danger-soft rounded-xl neo-inset-sm border border-danger">
              {txError}
            </div>
          )}

          <NeoInput
            label="بڕی پارە (دینار) *"
            required
            placeholder="نموونە: 10,000"
            value={txAmount}
            onChange={(e) => setTxAmount(e.target.value)}
            className="font-bold text-left"
            autoFocus
          />

          <NeoInput
            label="تێبینی *"
            required
            placeholder="نموونە: دانەوە بە کاش یان کڕین بە قەرز"
            value={txNote}
            onChange={(e) => setTxNote(e.target.value)}
          />
        </form>
      </NeoModal>

      {/* Add / Edit Customer Modal */}
      <NeoModal
        isOpen={isCustomerModalOpen}
        onClose={() => !isSavingCustomer && setIsCustomerModalOpen(false)}
        title={editingCustomer ? 'دەستکاریکردنی کڕیار' : 'زیادکردنی کڕیاری نوێ'}
        icon={editingCustomer ? '✏️' : '➕'}
        maxWidth="sm"
        footer={
          <>
            <NeoButton
              variant="secondary"
              onClick={() => setIsCustomerModalOpen(false)}
              disabled={isSavingCustomer}
            >
              پاشگەزبوونەوە
            </NeoButton>
            <NeoButton
              variant="primary"
              onClick={handleSaveCustomer}
              loading={isSavingCustomer}
            >
              {editingCustomer ? 'پاشەکەوتکردن' : 'زیادکردن'}
            </NeoButton>
          </>
        }
      >
        <form onSubmit={handleSaveCustomer} className="space-y-3.5">
          {customerError && (
            <div className="p-2.5 text-xs text-danger bg-danger-soft rounded-xl neo-inset-sm border border-danger">
              {customerError}
            </div>
          )}

          <NeoInput
            label="ناوی کڕیار *"
            required
            placeholder="نموونە: کاک ئەحمەد محەمەد"
            value={customerForm.name}
            onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })}
            autoFocus
          />

          <NeoInput
            label="ژمارەی مۆبایل"
            placeholder="نموونە: 07501234567"
            value={customerForm.phone}
            onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
            className="font-mono text-left"
          />

          <NeoInput
            label="ناونیشان"
            placeholder="نموونە: هەولێر - بەختیاری"
            value={customerForm.address}
            onChange={(e) => setCustomerForm({ ...customerForm, address: e.target.value })}
          />
        </form>
      </NeoModal>
    </div>
  );
};

export default Debts;
