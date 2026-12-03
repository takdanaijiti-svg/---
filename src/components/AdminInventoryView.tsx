import React, { useState } from 'react';
import {
  LayoutGrid,
  List,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import {
  CategoryItem,
  EquipmentItem,
  EquipmentStatus,
} from '../types/equipment';
import { filterEquipment } from '../utils/borrowLogic';
import { EquipmentIcon } from './EquipmentIcon';
import { EquipmentStatusLabel } from './StatusBadge';

interface AdminInventoryViewProps {
  equipment: EquipmentItem[];
  categories: CategoryItem[];
  onAddEquipment: (item: Omit<EquipmentItem, 'id'>) => void;
  onUpdateEquipment: (item: EquipmentItem) => void;
  onDeleteEquipment: (id: string) => void;
}

export function AdminInventoryView({
  equipment,
  categories,
  onAddEquipment,
  onUpdateEquipment,
  onDeleteEquipment,
}: AdminInventoryViewProps) {
  const [query, setQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<EquipmentItem | null>(null);
  const [formCode, setFormCode] = useState('');
  const [formName, setFormName] = useState('');
  const [formSerialNumber, setFormSerialNumber] = useState('');
  const [formCategoryId, setFormCategoryId] = useState<string>('');
  const [formLocation, setFormLocation] = useState('');
  const [formStatus, setFormStatus] = useState<EquipmentStatus>(EquipmentStatus.AVAILABLE);
  const [formError, setFormError] = useState('');

  const filtered = filterEquipment(
    equipment,
    query,
    selectedCategoryId,
    false,
    categories
  );

  const openAddModal = () => {
    setEditingItem(null);
    setFormCode('');
    setFormName('');
    setFormSerialNumber('');
    setFormCategoryId(categories[0]?.id ?? '');
    setFormLocation('');
    setFormStatus(EquipmentStatus.AVAILABLE);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (item: EquipmentItem) => {
    setEditingItem(item);
    setFormCode(item.code === '-' ? '' : item.code);
    setFormName(item.name === '-' ? '' : item.name);
    setFormSerialNumber(item.serialNumber ?? '');
    const matchedCat = categories.find(
      (c) => String(c.id) === String(item.categoryId ?? '') || c.name === item.category
    );
    setFormCategoryId(matchedCat?.id ?? item.categoryId ?? categories[0]?.id ?? '');
    setFormLocation(item.location === '-' ? '' : item.location);
    setFormStatus(item.status);
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCode.trim() || !formName.trim() || !formLocation.trim() || !formCategoryId) {
      setFormError('กรุณากรอกรหัสครุภัณฑ์ ชื่ออุปกรณ์ หมวดหมู่ และสถานที่จัดเก็บให้ครบถ้วน');
      return;
    }

    const matchedCategory = categories.find(
      (c) => String(c.id) === String(formCategoryId)
    );
    const resolvedCategoryName = matchedCategory?.name ?? editingItem?.category ?? '';

    if (editingItem) {
      onUpdateEquipment({
        ...editingItem,
        code: formCode.trim().toUpperCase(),
        name: formName.trim(),
        serialNumber: formSerialNumber.trim(),
        categoryId: formCategoryId,
        category: resolvedCategoryName,
        location: formLocation.trim(),
        status: formStatus,
      });
    } else {
      onAddEquipment({
        code: formCode.trim().toUpperCase(),
        name: formName.trim(),
        serialNumber: formSerialNumber.trim(),
        categoryId: formCategoryId,
        category: resolvedCategoryName,
        location: formLocation.trim(),
        status: formStatus,
        borrowCount: 0,
        description: '',
        accessories: '',
      });
    }
    setModalOpen(false);
  };

  const toggleMaintenance = (item: EquipmentItem) => {
    if (item.status === EquipmentStatus.BORROWED) return;
    const isUnavailable =
      item.status === EquipmentStatus.MAINTENANCE ||
      item.status === EquipmentStatus.DAMAGED;
    onUpdateEquipment({
      ...item,
      status: isUnavailable ? EquipmentStatus.AVAILABLE : EquipmentStatus.MAINTENANCE,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            คลังอุปกรณ์โสตทัศนศึกษา
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            แสดง {filtered.length} จากทั้งหมด {equipment.length} รายการในฐานข้อมูล
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="h-10 px-4 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          เพิ่มอุปกรณ์ใหม่
        </button>
      </div>

      {/* Controls Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            autoComplete="off"
            aria-label="ค้นหาอุปกรณ์ในคลัง"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาชื่ออุปกรณ์ รหัสครุภัณฑ์ S/N สถานที่..."
            className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
          />
        </div>

        <div className="hidden md:inline-flex p-1 bg-slate-100 rounded-xl self-start">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`h-8 px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              viewMode === 'grid'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
            การ์ด Grid
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`h-8 px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              viewMode === 'table'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <List className="w-3.5 h-3.5" aria-hidden="true" />
            ตารางข้อมูล
          </button>
        </div>
      </div>

      {/* Mobile Category Filter Dropdown (< md) */}
      <div className="md:hidden">
        <label
          htmlFor="admin-inventory-category"
          className="block text-xs font-semibold text-slate-700 mb-1.5"
        >
          หมวดหมู่อุปกรณ์
        </label>
        <select
          id="admin-inventory-category"
          aria-label="กรองตามหมวดหมู่"
          value={selectedCategoryId}
          onChange={(e) => setSelectedCategoryId(e.target.value)}
          className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
        >
          <option value="all">ทั้งหมด ({equipment.length})</option>
          {categories.map((cat) => {
            const count = filterEquipment(equipment, '', String(cat.id), false, categories).length;
            return (
              <option key={cat.id} value={String(cat.id)}>
                {cat.name} ({count})
              </option>
            );
          })}
        </select>
      </div>

      {/* Desktop Category Filter Tabs (md+) */}
      <div
        className="hidden md:flex items-center flex-wrap gap-2 pb-1"
        role="tablist"
        aria-label="กรองตามหมวดหมู่"
      >
        <button
          key="all"
          type="button"
          role="tab"
          aria-selected={selectedCategoryId === 'all'}
          onClick={() => setSelectedCategoryId('all')}
          className={`px-4 py-2 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 border ${
            selectedCategoryId === 'all'
              ? 'bg-[#0D7A6E] text-white border-[#0D7A6E]'
              : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
          }`}
        >
          ทั้งหมด ({equipment.length})
        </button>

        {categories.map((cat) => {
          const active = String(selectedCategoryId) === String(cat.id);
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategoryId(String(cat.id))}
              className={`px-4 py-2 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 border ${
                active
                  ? 'bg-[#0D7A6E] text-white border-[#0D7A6E]'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
              }`}
            >
              {cat.name}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
          ไม่พบรายการอุปกรณ์ในหมวดหมู่นี้
        </div>
      ) : viewMode === 'grid' ? (
        /* 2-3 Column Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <EquipmentIcon category={item.category} />
                    <div className="min-w-0">
                      <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                        {item.name}
                      </h2>
                      <p className="text-xs text-slate-500 tabular-nums truncate">
                        รหัส {item.code} · {item.category}
                      </p>
                    </div>
                  </div>
                  <EquipmentStatusLabel status={item.status} />
                </div>

                <div className="text-xs text-slate-500 space-y-1">
                  {item.serialNumber && (
                    <div className="font-mono text-[11px] text-slate-500 truncate">
                      S/N: {item.serialNumber}
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 min-w-0">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{item.location}</span>
                    </span>
                    <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                      ยืมแล้ว {item.borrowCount ?? 0} ครั้ง
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={item.status === EquipmentStatus.BORROWED}
                  onClick={() => toggleMaintenance(item)}
                  className={`h-8 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                    item.status === EquipmentStatus.BORROWED
                      ? 'border-slate-100 text-slate-300 cursor-not-allowed'
                      : item.status === EquipmentStatus.MAINTENANCE ||
                          item.status === EquipmentStatus.DAMAGED
                        ? 'border-[#0D7A6E] text-[#0D7A6E] bg-[#EFFAF7]'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                  {item.status === EquipmentStatus.MAINTENANCE ||
                  item.status === EquipmentStatus.DAMAGED
                    ? 'เปิดใช้งาน'
                    : 'ส่งซ่อม'}
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`แก้ไข ${item.name}`}
                    onClick={() => openEditModal(item)}
                    className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={item.status === EquipmentStatus.BORROWED}
                    aria-label={`ลบ ${item.name}`}
                    onClick={() => onDeleteEquipment(item.id)}
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center ${
                      item.status === EquipmentStatus.BORROWED
                        ? 'border-slate-100 text-slate-300 cursor-not-allowed'
                        : 'border-slate-200 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        /* Full-Screen Desktop Table */
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <th className="py-3.5 px-4 whitespace-nowrap">รหัสครุภัณฑ์</th>
                  <th className="py-3.5 px-4">ชื่ออุปกรณ์</th>
                  <th className="py-3.5 px-4">Serial Number</th>
                  <th className="py-3.5 px-4">หมวดหมู่</th>
                  <th className="py-3.5 px-4">สถานที่จัดเก็บ</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">จำนวนครั้งที่ยืม</th>
                  <th className="py-3.5 px-4">สถานะ</th>
                  <th className="py-3.5 px-4 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {item.code}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      {item.name}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {item.serialNumber || '-'}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {item.category}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">{item.location}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {item.borrowCount ?? 0}
                    </td>
                    <td className="py-3.5 px-4">
                      <EquipmentStatusLabel status={item.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="h-8 px-3 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        แก้ไข
                      </button>
                      <button
                        type="button"
                        disabled={item.status === EquipmentStatus.BORROWED}
                        onClick={() => toggleMaintenance(item)}
                        className="h-8 px-3 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                      >
                        {item.status === EquipmentStatus.MAINTENANCE ||
                        item.status === EquipmentStatus.DAMAGED
                          ? 'เปิดใช้งาน'
                          : 'ซ่อมบำรุง'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Equipment Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="eq-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 id="eq-modal-title" className="text-lg font-bold text-slate-900">
                {editingItem ? 'แก้ไขข้อมูลอุปกรณ์' : 'เพิ่มอุปกรณ์ใหม่'}
              </h2>
              <button
                type="button"
                aria-label="ปิดหน้าต่างอุปกรณ์"
                onClick={() => setModalOpen(false)}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} autoComplete="off" className="space-y-3.5">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 text-xs text-rose-700 border border-rose-200">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="eq-code" className="block text-xs font-semibold text-slate-700 mb-1">
                    รหัสครุภัณฑ์ (asset_code)
                  </label>
                  <input
                    id="eq-code"
                    type="text"
                    autoComplete="off"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    placeholder="เช่น AV-001"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
                  />
                </div>
                <div>
                  <label htmlFor="eq-cat" className="block text-xs font-semibold text-slate-700 mb-1">
                    หมวดหมู่
                  </label>
                  <select
                    id="eq-cat"
                    value={formCategoryId}
                    onChange={(e) => setFormCategoryId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
                  >
                    {categories.length === 0 ? (
                      <option value="">ไม่พบข้อมูลหมวดหมู่</option>
                    ) : (
                      categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="eq-name" className="block text-xs font-semibold text-slate-700 mb-1">
                  ชื่ออุปกรณ์
                </label>
                <input
                  id="eq-name"
                  type="text"
                  autoComplete="off"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="เช่น โปรเจกเตอร์ Sony Laser"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
                />
              </div>

              <div>
                <label htmlFor="eq-serial" className="block text-xs font-semibold text-slate-700 mb-1">
                  หมายเลขเครื่อง (Serial Number)
                </label>
                <input
                  id="eq-serial"
                  type="text"
                  autoComplete="off"
                  value={formSerialNumber}
                  onChange={(e) => setFormSerialNumber(e.target.value)}
                  placeholder="เช่น SN-2026-001 (ถ้ามี)"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="eq-loc" className="block text-xs font-semibold text-slate-700 mb-1">
                    สถานที่จัดเก็บ
                  </label>
                  <input
                    id="eq-loc"
                    type="text"
                    autoComplete="off"
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                    placeholder="เช่น ห้องโสตฯ ตู้ A"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
                  />
                </div>
                <div>
                  <label htmlFor="eq-status" className="block text-xs font-semibold text-slate-700 mb-1">
                    สถานะ
                  </label>
                  <select
                    id="eq-status"
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as EquipmentStatus)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
                  >
                    <option value={EquipmentStatus.AVAILABLE}>ว่าง</option>
                    <option value={EquipmentStatus.MAINTENANCE}>ซ่อมบำรุง</option>
                    <option value={EquipmentStatus.DAMAGED}>ชำรุด</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 h-10 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="flex-1 h-10 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] text-white text-xs font-semibold"
                >
                  {editingItem ? 'บันทึกการแก้ไข' : 'เพิ่มอุปกรณ์'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
