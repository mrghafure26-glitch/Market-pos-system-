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
    quantity: '',
    category: 'خواردن',
  });
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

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
                        <div className="flex items-center justify-center gap-2">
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

          <div className="grid grid-cols-2 gap-3">
            <NeoInput
              label="نرخی فرۆشتن (دینار) *"
              placeholder="نموونە: 3500"
              value={formData.price}
              onChange={(e) => setFormData({ ...formData, price: e.target.value })}
              className="font-bold"
            />
            <NeoInput
              label="بڕی ماوە لە کۆگا *"
              placeholder="نموونە: 50"
              type="number"
              min="0"
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
            />
          </div>

          <NeoSelect
            label="پۆل (جۆری بەرهەم)"
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            options={CATEGORIES.map((c) => ({ value: c, label: c }))}
          />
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
