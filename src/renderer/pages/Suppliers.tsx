import React, { useEffect, useState } from 'react';
import type { Supplier } from '../../models';
import {
  NeoCard,
  NeoButton,
  NeoInput,
  NeoModal,
  PageHeader,
  SearchBar,
} from '../components';

export const Suppliers: React.FC = () => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Add / Edit Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [form, setForm] = useState({ name: '', phone: '', address: '', note: '' });
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadSuppliers();
  }, []);

  const loadSuppliers = async () => {
    try {
      setIsLoading(true);
      const data = await window.posApi.getAllSuppliers();
      setSuppliers(data || []);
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
      const data = await window.posApi.searchSuppliers(q);
      setSuppliers(data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const openModal = (s?: Supplier) => {
    if (s) {
      setEditingSupplier(s);
      setForm({ name: s.name, phone: s.phone || '', address: s.address || '', note: s.products || '' });
    } else {
      setEditingSupplier(null);
      setForm({ name: '', phone: '', address: '', note: '' });
    }
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim()) {
      setFormError('تکایە ناوی دابینکەر بنووسە');
      return;
    }

    try {
      setIsSaving(true);
      if (editingSupplier) {
        const res = await window.posApi.updateSupplier(editingSupplier.id, {
          name: form.name.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
          note: form.note.trim(),
        });
        if (!res.success) {
          setFormError(res.error || 'نەتوانرا نوێ بکرێتەوە');
          return;
        }
      } else {
        const res = await window.posApi.addSupplier({
          name: form.name.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
          note: form.note.trim(),
        });
        if (!res.success) {
          setFormError(res.error || 'نەتوانرا دابینکەر زیاد بکرێت');
          return;
        }
      }

      setIsModalOpen(false);
      await loadSuppliers();
    } catch (err: any) {
      setFormError(err.message || 'هەڵەیەک ڕوویدا');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('ئایا دڵنیایت لە سڕینەوەی ئەم دابینکەرە؟')) return;
    try {
      const res = await window.posApi.deleteSupplier(id);
      if (res.success) {
        await loadSuppliers();
      } else {
        alert(res.error || 'نەتوانرا بسڕدرێتەوە');
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="بەڕێوەبردنی دابینکەرەکان"
        subtitle={`کۆی تۆمارکراوەکان: ${suppliers.length} کۆمپانیا و دابینکەر`}
        icon="🚚"
        actions={
          <>
            <NeoButton
              variant="secondary"
              onClick={loadSuppliers}
              disabled={isLoading}
              title="نوێکردنەوە"
              icon="🔄"
            >
              نوێکردنەوە
            </NeoButton>
            <NeoButton
              variant="primary"
              onClick={() => openModal()}
              icon="➕"
            >
              زیادکردنی دابینکەر
            </NeoButton>
          </>
        }
      />

      {/* Search Bar Card */}
      <NeoCard className="p-4">
        <SearchBar
          value={searchQuery}
          onChange={handleSearch}
          onClear={() => {
            setSearchQuery('');
            loadSuppliers();
          }}
          placeholder="گەڕان بەپێی ناوی دابینکەر یان ژمارەی مۆبایل..."
        />
      </NeoCard>

      {/* Suppliers Table */}
      <div className="neo-table-container">
        <div className="overflow-x-auto">
          <table className="neo-table">
            <thead>
              <tr>
                <th>کۆد</th>
                <th>ناوی دابینکەر</th>
                <th>ژمارەی مۆبایل</th>
                <th>ناونیشان</th>
                <th>بەرهەمەکانی دابینکەر / تێبینی</th>
                <th className="text-center">کردارەکان</th>
              </tr>
            </thead>
            <tbody>
              {suppliers.length > 0 ? (
                suppliers.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <span className="font-mono text-xs font-bold text-secondary neo-inset-sm px-2 py-0.5 rounded-md inline-block">
                        #{s.id}
                      </span>
                    </td>
                    <td>
                      <span className="font-bold text-text text-sm">{s.name}</span>
                    </td>
                    <td className="font-mono text-xs text-secondary">{s.phone || '-'}</td>
                    <td className="text-xs text-secondary">{s.address || '-'}</td>
                    <td className="text-xs text-secondary font-medium">{s.products || '-'}</td>
                    <td>
                      <div className="flex items-center justify-center gap-2 flex-wrap">
                        <NeoButton
                          variant="secondary"
                          size="sm"
                          onClick={() => openModal(s)}
                          className="text-primary hover:text-primary-hover"
                        >
                          ✏️ دەستکاری
                        </NeoButton>
                        <NeoButton
                          variant="secondary"
                          size="sm"
                          onClick={() => handleDelete(s.id)}
                          className="text-danger hover:text-danger-hover"
                        >
                          🗑️ سڕینەوە
                        </NeoButton>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-muted font-bold text-sm">
                    هیچ دابینکەرێک نەدۆزرایەوە
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Supplier Modal */}
      <NeoModal
        isOpen={isModalOpen}
        onClose={() => !isSaving && setIsModalOpen(false)}
        title={editingSupplier ? 'دەستکاریکردنی دابینکەر' : 'زیادکردنی دابینکەری نوێ'}
        icon={editingSupplier ? '✏️' : '➕'}
        maxWidth="sm"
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
              {editingSupplier ? 'پاشەکەوتکردن' : 'زیادکردن'}
            </NeoButton>
          </>
        }
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          {formError && (
            <div className="p-2.5 text-xs text-danger bg-danger-soft rounded-xl neo-inset-sm border border-danger">
              {formError}
            </div>
          )}

          <NeoInput
            label="ناوی دابینکەر *"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="ناوی کۆمپانیا یان نوێنەر..."
            autoFocus
          />

          <NeoInput
            label="ژمارەی مۆبایل"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="0750xxxxxxx"
            className="text-left font-mono"
          />

          <NeoInput
            label="ناونیشان"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="شار / بازاڕ..."
          />

          <NeoInput
            label="بەرهەمەکانی دابینکەر / تێبینی"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            placeholder="جۆری بەرهەمەکانی دابینی دەکات..."
          />
        </form>
      </NeoModal>
    </div>
  );
};

export default Suppliers;
