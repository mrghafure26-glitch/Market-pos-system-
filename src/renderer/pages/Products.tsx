import React, { useEffect, useState, useMemo } from 'react';
import type { Product } from '../../models';
import { formatDinar } from '../utils/formatters';
import {
  NeoCard,
  NeoButton,
  NeoInput,
  NeoSelect,
  NeoBadge,
  NeoModal,
  PageHeader,
  SearchBar,
} from '../components';

const CATEGORIES = ['خواردن', 'خواردنەوە', 'پاککەرەوە', 'تەندروستی', 'هیتر'];
const ITEMS_PER_PAGE = 50;

export const Products: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    barcode: '',
    price: '',
    cost_price: '',
    quantity: '',
    category: 'خواردن',
  });
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Restock modal
  const [isRestockOpen, setIsRestockOpen] = useState(false);
  const [restockSearch, setRestockSearch] = useState('');
  const [restockTarget, setRestockTarget] = useState<Product | null>(null);
  const [restockQty, setRestockQty] = useState('');
  const [restockCostPrice, setRestockCostPrice] = useState('');
  const [restockError, setRestockError] = useState('');
  const [isRestocking, setIsRestocking] = useState(false);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      setIsLoading(true);
      const data = await window.posApi.getProducts();
      setProducts(data || []);
    } catch (err) {
      console.error('Failed to load products:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        !searchQuery ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.barcode.includes(searchQuery);

      const matchesCat = selectedCategory === 'all' || p.category === selectedCategory;
      const matchesStock = !showLowStockOnly || p.quantity < 10;

      return matchesSearch && matchesCat && matchesStock;
    });
  }, [products, searchQuery, selectedCategory, showLowStockOnly]);

  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE) || 1;
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredProducts, currentPage]);

  const openAddModal = () => {
    setEditingProduct(null);
    setFormData({
      name: '',
      barcode: '',
      price: '',
      cost_price: '0',
      quantity: '0',
      category: 'خواردن',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setFormData({
      name: p.name,
      barcode: p.barcode,
      price: String(p.price),
      cost_price: String(p.cost_price ?? 0),
      quantity: String(p.quantity),
      category: p.category,
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const name = formData.name.trim();
    const barcode = formData.barcode.trim();
    const cleanPrice = formData.price.replace(/[,\u066C]/g, '').trim();
    const priceNum = parseFloat(cleanPrice);
    const cleanCostPrice = formData.cost_price.replace(/[,\u066C]/g, '').trim();
    const costPriceNum = cleanCostPrice === '' ? 0 : parseFloat(cleanCostPrice);
    const qtyNum = parseInt(formData.quantity.trim(), 10);

    if (!name) {
      setFormError('هەڵە: تکایە ناوی بەرهەم بنووسە');
      return;
    }
    if (!/^\d{6,20}$/.test(barcode)) {
      setFormError('هەڵە: بارکۆد دەبێت تەنها ژمارە بێت (٦ بۆ ٢٠ ژمارە)');
      return;
    }
    if (isNaN(priceNum) || priceNum <= 0) {
      setFormError('هەڵە: تکایە نرخێکی دروست بنووسە');
      return;
    }
    if (isNaN(costPriceNum) || costPriceNum < 0) {
      setFormError('هەڵە: نرخی جوملە / کڕین نابێت کەمتر بێت لە ٠');
      return;
    }
    if (isNaN(qtyNum) || qtyNum < 0) {
      setFormError('هەڵە: بڕ دەبێت ژمارەیەکی پۆزەتیڤ بێت');
      return;
    }

    try {
      setIsSaving(true);
      const input = {
        name,
        barcode,
        price: priceNum,
        cost_price: costPriceNum,
        quantity: qtyNum,
        category: formData.category as any,
      };

      if (editingProduct) {
        const res = await window.posApi.updateProduct(editingProduct.id, input);
        if (!res.success) {
          setFormError(res.error || 'نەتوانرا گۆڕانکارییەکان پاشەکەوت بکرێن');
          return;
        }
      } else {
        const res = await window.posApi.addProduct(input);
        if (!res.success) {
          setFormError(res.error || 'نەتوانرا بەرهەمەکە زیاد بکرێت');
          return;
        }
      }

      setIsModalOpen(false);
      await loadProducts();
    } catch (err: any) {
      setFormError(err.message || 'هەڵەیەک ڕوویدا');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      const res = await window.posApi.deleteProduct(deleteTarget.id);
      if (res.success) {
        setDeleteTarget(null);
        await loadProducts();
      } else {
        alert(res.error || 'نەتوانرا بسڕدرێتەوە');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsDeleting(false);
    }
  };

  const lowStockTotal = useMemo(() => {
    return products.filter((p) => p.quantity < 10).length;
  }, [products]);

  const restockCandidates = useMemo(() => {
    const q = restockSearch.trim().toLowerCase();
    if (!q) return products.slice(0, 8);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.barcode.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [products, restockSearch]);

  const openRestockModal = (preselected?: Product) => {
    setRestockError('');
    setRestockQty('');
    if (preselected) {
      setRestockTarget(preselected);
      setRestockSearch(preselected.barcode);
      setRestockCostPrice(
        preselected.cost_price !== undefined ? String(preselected.cost_price) : ''
      );
    } else {
      setRestockTarget(null);
      setRestockSearch('');
      setRestockCostPrice('');
    }
    setIsRestockOpen(true);
  };

  const handleSelectRestockProduct = (p: Product) => {
    setRestockTarget(p);
    setRestockCostPrice(p.cost_price !== undefined ? String(p.cost_price) : '');
    setRestockError('');
  };

  const handleRestockSearchChange = (value: string) => {
    setRestockSearch(value);
    const trimmed = value.trim();
    if (trimmed) {
      const exactBarcode = products.find((p) => p.barcode === trimmed);
      if (exactBarcode) {
        handleSelectRestockProduct(exactBarcode);
      }
    }
  };

  const handleRestockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRestockError('');

    if (!restockTarget) {
      setRestockError('هەڵە: تکایە سەرەتا بەرهەمێک هەڵبژێرە');
      return;
    }

    const addedNum = parseInt(restockQty.trim(), 10);
    if (isNaN(addedNum) || addedNum <= 0) {
      setRestockError('هەڵە: بڕی زیادکراو دەبێت لە ٠ زیاتر بێت');
      return;
    }

    const cleanCost = restockCostPrice.replace(/[,\u066C]/g, '').trim();
    let newCostPrice: number | undefined;
    if (cleanCost !== '') {
      const parsedCost = parseFloat(cleanCost);
      if (isNaN(parsedCost) || parsedCost < 0) {
        setRestockError('هەڵە: نرخی جوملە / کڕین نابێت کەمتر بێت لە ٠');
        return;
      }
      newCostPrice = parsedCost;
    }

    try {
      setIsRestocking(true);
      const res = await window.posApi.restockProduct({
        id: restockTarget.id,
        addedQty: addedNum,
        newCostPrice,
      });
      if (!res.success) {
        setRestockError(res.error || 'نەتوانرا بڕی کۆگا زیاد بکرێت');
        return;
      }
      setIsRestockOpen(false);
      await loadProducts();
    } catch (err: any) {
      setRestockError(err?.message || 'هەڵەیەک ڕوویدا');
    } finally {
      setIsRestocking(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="بەڕێوەبردنی بەرهەمەکان"
        subtitle={`کۆی گشتی ${products.length} کاڵا تۆمارکراوە`}
        icon="📦"
        actions={
          <>
            <NeoButton
              variant="secondary"
              onClick={loadProducts}
              disabled={isLoading}
              title="نوێکردنەوە"
              icon="🔄"
            >
              نوێکردنەوە
            </NeoButton>
            <NeoButton
              variant="secondary"
              onClick={() => openRestockModal()}
              icon="📥"
            >
              زیادکردن بۆ کۆگا
            </NeoButton>
            <NeoButton
              variant="primary"
              onClick={openAddModal}
              icon="➕"
            >
              زیادکردنی بەرهەم
            </NeoButton>
          </>
        }
      />

      {/* Filter and Search Bar Card */}
      <NeoCard className="p-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3.5">
          <div className="flex-1 max-w-md">
            <SearchBar
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              onClear={() => setSearchQuery('')}
              placeholder="گەڕان بەپێی ناو یان بارکۆد..."
            />
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Category Filter */}
            <div className="w-40">
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setCurrentPage(1);
                }}
                className="neo-select py-2 text-xs font-bold"
              >
                <option value="all">هەموو پۆلەکان</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Low stock toggle */}
            <button
              onClick={() => {
                setShowLowStockOnly(!showLowStockOnly);
                setCurrentPage(1);
              }}
              className={`neo-btn text-xs py-2 px-3.5 transition-all ${
                showLowStockOnly
                  ? 'neo-inset text-danger border-2 border-danger font-black'
                  : 'neo-btn-secondary text-secondary'
              }`}
            >
              <span>⚠️ کەمی کۆگا</span>
              {lowStockTotal > 0 && (
                <span className="neo-inset-sm px-1.5 py-0.5 rounded-full text-[10px] text-danger font-extrabold mr-1">
                  {lowStockTotal}
                </span>
              )}
            </button>
          </div>
        </div>
      </NeoCard>

      {/* Products Table Card */}
      <div className="neo-table-container">
        <div className="overflow-x-auto">
          <table className="neo-table">
            <thead>
              <tr>
                <th>بارکۆد</th>
                <th>ناوی بەرهەم</th>
                <th>پۆل (جۆر)</th>
                <th>نرخی فرۆشتن</th>
                <th>بڕی ماوە (کۆگا)</th>
                <th>دۆخ</th>
                <th className="text-center">کردارەکان</th>
              </tr>
            </thead>
            <tbody>
              {paginatedProducts.length > 0 ? (
                paginatedProducts.map((p) => {
                  const isLow = p.quantity < 10;
                  const isOut = p.quantity <= 0;

                  return (
                    <tr key={p.id}>
                      <td>
                        <span className="font-mono text-xs font-bold text-secondary neo-inset-sm px-2 py-0.5 rounded-md inline-block">
                          {p.barcode}
                        </span>
                      </td>
                      <td>
                        <span className="font-bold text-text text-sm">{p.name}</span>
                      </td>
                      <td>
                        <NeoBadge variant="neutral" size="sm">
                          {p.category}
                        </NeoBadge>
                      </td>
                      <td>
                        <span className="font-extrabold text-primary text-sm">
                          {formatDinar(p.price)}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`font-black text-sm ${
                            isOut
                              ? 'text-danger'
                              : isLow
                              ? 'text-warning'
                              : 'text-text'
                          }`}
                        >
                          {p.quantity} دانە
                        </span>
                      </td>
                      <td>
                        {isOut ? (
                          <NeoBadge variant="danger" size="sm">
                            نەماوە لە کۆگا
                          </NeoBadge>
                        ) : isLow ? (
                          <NeoBadge variant="warning" size="sm">
                            کەم ماوە ({p.quantity})
                          </NeoBadge>
                        ) : (
                          <NeoBadge variant="success" size="sm">
                            بەردەستە
                          </NeoBadge>
                        )}
                      </td>
                      <td>
                        <div className="flex items-center justify-center gap-2 flex-wrap">
                          <NeoButton
                            variant="secondary"
                            size="sm"
                            onClick={() => openRestockModal(p)}
                            title="زیادکردن بۆ کۆگا"
                            className="text-success hover:text-success-hover font-black"
                          >
                            +
                          </NeoButton>
                          <NeoButton
                            variant="secondary"
                            size="sm"
                            onClick={() => openEditModal(p)}
                            title="دەستکاری"
                            className="text-primary hover:text-primary-hover"
                          >
                            ✏️ دەستکاری
                          </NeoButton>
                          <NeoButton
                            variant="secondary"
                            size="sm"
                            onClick={() => setDeleteTarget(p)}
                            title="سڕینەوە"
                            className="text-danger hover:text-danger-hover"
                          >
                            🗑️ سڕینەوە
                          </NeoButton>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-muted font-bold text-sm">
                    هیچ بەرهەمێک نەدۆزرایەوە بەپێی فلتەرەکان
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination bar */}
        {totalPages > 1 && (
          <div className="px-5 py-3.5 bg-surface border-t border-border flex items-center justify-between">
            <span className="text-xs text-secondary font-bold">
              پەڕەی {currentPage} لە {totalPages} ({filteredProducts.length} بەرهەم)
            </span>
            <div className="flex items-center gap-2">
              <NeoButton
                variant="secondary"
                size="sm"
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
              >
                پێشووتر
              </NeoButton>
              <NeoButton
                variant="secondary"
                size="sm"
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
              >
                دواتر
              </NeoButton>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      <NeoModal
        isOpen={isModalOpen}
        onClose={() => !isSaving && setIsModalOpen(false)}
        title={editingProduct ? 'دەستکاریکردنی بەرهەم' : 'زیادکردنی بەرهەمی نوێ'}
        icon={editingProduct ? '✏️' : '➕'}
        footer={
          <>
            <NeoButton
              variant="secondary"
              onClick={() => setIsModalOpen(false)}
              disabled={isSaving}
            >
              پاشگەزبوونەوە
            </NeoButton>
            <NeoButton
              variant="primary"
              onClick={handleSave}
              loading={isSaving}
            >
              {editingProduct ? 'پاشەکەوتکردنی گۆڕانکاری' : 'زیادکردنی بەرهەم'}
            </NeoButton>
          </>
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl neo-inset-sm border border-[rgba(217,72,95,0.4)] text-danger font-bold text-xs">
              {formError}
            </div>
          )}

          <NeoInput
            label="ناوی بەرهەم *"
            placeholder="نموونە: چای مەحمود ٤٠٠گم"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            autoFocus
          />

          <NeoInput
            label="بارکۆد (٦ بۆ ٢٠ ژمارە) *"
            placeholder="نموونە: 8690123456789"
            value={formData.barcode}
            onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
            className="font-mono"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <NeoInput
              label="نرخی فرۆشتن (دینار) *"
              placeholder="نموونە: 3500"
              value={formData.price}
              onChange={(e) => setFormData({ ...formData, price: e.target.value })}
              className="font-bold tabular-nums"
            />
            <NeoInput
              label="نرخی جوملە / کڕین (دینار)"
              placeholder="نموونە: 2500"
              value={formData.cost_price}
              onChange={(e) => setFormData({ ...formData, cost_price: e.target.value })}
              className="font-bold tabular-nums"
            />
          </div>

          {(() => {
            const sellVal = parseFloat(formData.price.replace(/[,\u066C]/g, '').trim());
            const costVal = parseFloat(formData.cost_price.replace(/[,\u066C]/g, '').trim() || '0');
            const validSell = Number.isFinite(sellVal) && sellVal > 0;
            const validCost = Number.isFinite(costVal) && costVal >= 0;
            const unitProfit = validSell && validCost ? sellVal - costVal : 0;
            const unitMargin =
              validSell && validCost && sellVal > 0
                ? Number(((unitProfit / sellVal) * 100).toFixed(1))
                : 0;

            return (
              <div className="p-3 rounded-xl neo-card-inset flex items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-secondary font-semibold">قازانجی هەر دانەیەک: </span>
                  <span
                    className={`font-black tabular-nums ${
                      unitProfit >= 0 ? 'text-success' : 'text-danger'
                    }`}
                  >
                    {formatDinar(unitProfit)}
                  </span>
                </div>
                <div>
                  <span className="text-secondary font-semibold">ڕێژەی قازانج: </span>
                  <span
                    className={`font-black tabular-nums ${
                      unitMargin >= 0 ? 'text-text' : 'text-danger'
                    }`}
                    dir="ltr"
                  >
                    {unitMargin}%
                  </span>
                </div>
              </div>
            );
          })()}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <NeoInput
              label="بڕی ماوە لە کۆگا *"
              placeholder="نموونە: 50"
              type="number"
              min="0"
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              className="tabular-nums"
            />
            <NeoSelect
              label="پۆل (جۆری بەرهەم)"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              options={CATEGORIES.map((c) => ({ value: c, label: c }))}
            />
          </div>
        </form>
      </NeoModal>

      {/* Restock Existing Product Modal */}
      <NeoModal
        isOpen={isRestockOpen}
        onClose={() => !isRestocking && setIsRestockOpen(false)}
        title="زیادکردن بۆ کۆگا (Restock)"
        icon="📥"
        footer={
          <>
            <NeoButton
              variant="secondary"
              onClick={() => setIsRestockOpen(false)}
              disabled={isRestocking}
            >
              پاشگەزبوونەوە
            </NeoButton>
            <NeoButton
              variant="primary"
              onClick={handleRestockSubmit}
              loading={isRestocking}
            >
              زیادکردن بۆ کۆگا
            </NeoButton>
          </>
        }
      >
        <form onSubmit={handleRestockSubmit} className="space-y-4">
          {restockError && (
            <div className="p-3 rounded-xl bg-danger-soft border border-danger text-danger font-bold text-xs">
              {restockError}
            </div>
          )}

          <NeoInput
            label="گەڕان بەپێی ناو یان سکانی بارکۆد"
            placeholder="ناوی بەرهەم یان بارکۆد بنووسە..."
            value={restockSearch}
            onChange={(e) => handleRestockSearchChange(e.target.value)}
            autoFocus
          />

          {/* Matching existing products */}
          <div className="max-h-40 overflow-y-auto rounded-xl border border-border divide-y divide-border bg-surface">
            {restockCandidates.length > 0 ? (
              restockCandidates.map((item) => {
                const isSelected = restockTarget?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectRestockProduct(item)}
                    className={`w-full text-right px-3 py-2 text-xs flex items-center justify-between gap-2 transition-all ${
                      isSelected
                        ? 'bg-primary text-white font-bold'
                        : 'hover:bg-surface-hover text-text'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-bold">{item.name}</div>
                      <div
                        className={`font-mono text-[10px] ${
                          isSelected ? 'text-white/80' : 'text-secondary'
                        }`}
                      >
                        {item.barcode}
                      </div>
                    </div>
                    <span className="tabular-nums font-black flex-shrink-0">
                      {item.quantity} دانە
                    </span>
                  </button>
                );
              })
            ) : (
              <div className="p-3 text-center text-xs text-muted font-semibold">
                هیچ بەرهەمێک نەدۆزرایەوە
              </div>
            )}
          </div>

          {restockTarget && (
            <>
              <div className="p-3.5 rounded-xl dark-summary-card flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-white">{restockTarget.name}</div>
                  <div className="font-mono text-[11px]" style={{ color: '#CBD5E1' }}>
                    {restockTarget.barcode}
                  </div>
                </div>
                <div className="text-left">
                  <div style={{ color: '#CBD5E1' }}>بڕی ئێستا</div>
                  <div className="text-base font-black text-white tabular-nums">
                    {restockTarget.quantity} دانە
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <NeoInput
                  label="بڕی زیادکراو *"
                  placeholder="نموونە: 24"
                  type="number"
                  min="1"
                  value={restockQty}
                  onChange={(e) => setRestockQty(e.target.value)}
                  className="font-bold tabular-nums"
                />
                <NeoInput
                  label="نرخی جوملە / کڕینی نوێ (ئارەزوومەندانە)"
                  placeholder="نموونە: 2500"
                  value={restockCostPrice}
                  onChange={(e) => setRestockCostPrice(e.target.value)}
                  className="font-bold tabular-nums"
                />
              </div>

              {(() => {
                const parsedAdd = parseInt(restockQty.trim(), 10);
                const validAdd = !isNaN(parsedAdd) && parsedAdd > 0 ? parsedAdd : 0;
                const newTotalStock = restockTarget.quantity + validAdd;
                return (
                  <div className="p-3 rounded-xl neo-card-inset flex items-center justify-between text-xs">
                    <span className="font-semibold text-secondary">
                      کۆی گشتی نوێ لە کۆگا (دوای زیادکردن):
                    </span>
                    <span className="font-black text-success text-sm tabular-nums">
                      {newTotalStock} دانە
                    </span>
                  </div>
                );
              })()}
            </>
          )}
        </form>
      </NeoModal>

      {/* Delete Confirmation Modal */}
      <NeoModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        title="دڵنیابوونەوە لە سڕینەوە"
        icon="⚠️"
        maxWidth="sm"
        footer={
          <>
            <NeoButton
              variant="secondary"
              onClick={() => setDeleteTarget(null)}
              disabled={isDeleting}
            >
              پاشگەزبوونەوە
            </NeoButton>
            <NeoButton
              variant="danger"
              onClick={handleDelete}
              loading={isDeleting}
            >
              بەڵێ، بسڕەوە
            </NeoButton>
          </>
        }
      >
        <p className="text-sm font-semibold text-text">
          ئایا دڵنیایت لە سڕینەوەی بەرهەمی{' '}
          <span className="font-black text-danger underline">{deleteTarget?.name}</span>؟
        </p>
        <p className="text-xs text-muted mt-2">
          ئەم کردارە ناگەڕێندرێتەوە ئەگەر بەرهەمەکە فرۆشراو بێت لە سیستەمدا.
        </p>
      </NeoModal>
    </div>
  );
};

export default Products;
