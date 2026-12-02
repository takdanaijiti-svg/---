import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Check, ChevronDown, Lock, MapPin, Search, X } from 'lucide-react';
import { HOSPITAL_LOCATIONS } from '../data/constants';
import {
  CategoryItem,
  EquipmentCategory,
  EquipmentItem,
  EquipmentStatus,
  UserAccount,
} from '../types/equipment';
import { formatThaiDate, validateBorrowForm } from '../utils/borrowLogic';
import { EquipmentIcon } from './EquipmentIcon';

interface BorrowCatalogViewProps {
  user: UserAccount;
  equipment: EquipmentItem[];
  categories?: CategoryItem[];
  defaultBorrowDate: string;
  defaultDueDate: string;
  onSubmitBorrow: (payload: {
    equipmentIds: string[];
    usageLocation: string;
    borrowDate: string;
    dueDate: string;
    purpose: string;
    phone: string;
  }) => void;
}

const DEFAULT_CATEGORIES: string[] = [
  EquipmentCategory.PROJECTOR,
  EquipmentCategory.MICROPHONE,
  EquipmentCategory.CAMERA,
  EquipmentCategory.AUDIO,
  EquipmentCategory.CONFERENCE,
];

function formatEquipmentOption(item: EquipmentItem): string {
  return `[${item.code}] ${item.name} (${item.location})`;
}

export function BorrowCatalogView({
  user,
  equipment,
  categories = [],
  defaultBorrowDate,
  defaultDueDate,
  onSubmitBorrow,
}: BorrowCatalogViewProps) {
  const categoryOptions = useMemo(() => {
    const names =
      categories.length > 0 ? categories.map((c) => c.name) : DEFAULT_CATEGORIES;
    return ['ทั้งหมด', ...names];
  }, [categories]);

  const [category, setCategory] = useState<string>('ทั้งหมด');
  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string>('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [equipmentQuery, setEquipmentQuery] = useState('');

  const [usageLocation, setUsageLocation] = useState(HOSPITAL_LOCATIONS[0]);
  const [borrowDate, setBorrowDate] = useState(defaultBorrowDate);
  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [purpose, setPurpose] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (dropdownOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 0);
    }
  }, [dropdownOpen]);

  const availableInCategory = useMemo(() => {
    return equipment.filter(
      (item) =>
        item.status === EquipmentStatus.AVAILABLE &&
        (category === 'ทั้งหมด' || item.category === category)
    );
  }, [equipment, category]);

  const filteredAvailable = useMemo(() => {
    const q = equipmentQuery.trim().toLowerCase();
    if (!q) return availableInCategory;
    return availableInCategory.filter(
      (item) =>
        item.code.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [availableInCategory, equipmentQuery]);

  const selectedItem = useMemo(
    () =>
      equipment.find(
        (item) =>
          item.id === selectedEquipmentId &&
          item.status === EquipmentStatus.AVAILABLE
      ) ?? null,
    [equipment, selectedEquipmentId]
  );

  const handleCategoryChange = (nextCategory: string) => {
    setCategory(nextCategory);
    setEquipmentQuery('');
    if (
      selectedItem &&
      nextCategory !== 'ทั้งหมด' &&
      selectedItem.category !== nextCategory
    ) {
      setSelectedEquipmentId('');
    }
  };

  const handleSelectItem = (item: EquipmentItem) => {
    setSelectedEquipmentId(item.id);
    setDropdownOpen(false);
    setEquipmentQuery('');
    setErrors((prev) => {
      const next = { ...prev };
      delete next.equipment;
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const selectedIds = selectedItem ? [selectedItem.id] : [];
    const validation = validateBorrowForm({
      usageLocation,
      borrowDate,
      dueDate,
      purpose,
      selectedEquipmentIds: selectedIds,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    onSubmitBorrow({
      equipmentIds: selectedIds,
      usageLocation,
      borrowDate,
      dueDate,
      purpose,
      phone: user.phone,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:py-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          ทำรายการยืม
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          เลือกอุปกรณ์ที่ว่างและกรอกรายละเอียดการใช้งานในหน้าเดียว เพื่อส่งคำขออนุมัติจากเจ้าหน้าที่
        </p>
      </div>

      {/* Single-Page Dropdown + Form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        autoComplete="off"
        className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-6"
      >
        {/* Step 1: 2 Dropdowns for Category & Available Equipment */}
        <section aria-labelledby="borrow-equipment-section" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2
              id="borrow-equipment-section"
              className="text-sm sm:text-base font-bold text-slate-900"
            >
              1. เลือกอุปกรณ์ที่ต้องการยืม
            </h2>
            <span className="text-xs text-[#0D7A6E] font-medium tabular-nums">
              พร้อมให้ยืม {availableInCategory.length} รายการ
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Dropdown 1: Category */}
            <div className="md:col-span-5">
              <label
                htmlFor="borrow-category"
                className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5"
              >
                เลือกหมวดหมู่อุปกรณ์
              </label>
              <select
                id="borrow-category"
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
              >
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Dropdown 2: Searchable Available Equipment */}
            <div className="md:col-span-7 relative" ref={dropdownRef}>
              <label
                htmlFor="borrow-equipment-trigger"
                className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5"
              >
                เลือกอุปกรณ์ (เฉพาะที่ว่าง)
              </label>

              <div className="relative">
                <button
                  id="borrow-equipment-trigger"
                  type="button"
                  role="combobox"
                  aria-expanded={dropdownOpen}
                  aria-haspopup="listbox"
                  aria-controls="borrow-equipment-listbox"
                  onClick={() => setDropdownOpen((prev) => !prev)}
                  className={`w-full min-h-11 px-3.5 py-2 rounded-xl bg-white border text-left text-sm flex items-center justify-between gap-2 transition-colors focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E] ${
                    errors.equipment
                      ? 'border-rose-400'
                      : dropdownOpen
                        ? 'border-[#0D7A6E]'
                        : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <span
                    className={`truncate ${
                      selectedItem ? 'text-slate-900 font-medium' : 'text-slate-400'
                    }`}
                  >
                    {selectedItem
                      ? formatEquipmentOption(selectedItem)
                      : '-- เลือกอุปกรณ์ที่ต้องการยืม --'}
                  </span>
                  <span className="flex items-center gap-1 shrink-0">
                    {selectedItem && (
                      <span
                        role="button"
                        tabIndex={0}
                        aria-label="ล้างอุปกรณ์ที่เลือก"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedEquipmentId('');
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            e.stopPropagation();
                            setSelectedEquipmentId('');
                          }
                        }}
                        className="w-6 h-6 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    )}
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform ${
                        dropdownOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </span>
                </button>

                {dropdownOpen && (
                  <div
                    id="borrow-equipment-listbox"
                    role="listbox"
                    aria-label="รายการอุปกรณ์ที่ว่าง"
                    className="absolute left-0 right-0 mt-1.5 z-30 bg-white border border-slate-200 rounded-2xl shadow-lg overflow-hidden"
                  >
                    {/* Built-in search inside Dropdown */}
                    <div className="p-2.5 border-b border-slate-100 bg-slate-50/70">
                      <div className="relative">
                        <Search
                          className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                          aria-hidden="true"
                        />
                        <input
                          ref={searchInputRef}
                          type="search"
                          autoComplete="off"
                          aria-label="ค้นหาอุปกรณ์ที่ว่าง"
                          value={equipmentQuery}
                          onChange={(e) => setEquipmentQuery(e.target.value)}
                          placeholder="พิมพ์ค้นหา รหัสครุภัณฑ์ ชื่ออุปกรณ์ หรือสถานที่..."
                          className="w-full h-9 pl-9 pr-3 rounded-lg bg-white border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
                        />
                      </div>
                    </div>

                    <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                      {filteredAvailable.length === 0 ? (
                        <div className="p-5 text-center text-xs sm:text-sm text-slate-500">
                          ไม่พบอุปกรณ์สถานะ &quot;ว่าง&quot; ที่ตรงกับเงื่อนไข
                        </div>
                      ) : (
                        filteredAvailable.map((item) => {
                          const isSelected = item.id === selectedEquipmentId;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => handleSelectItem(item)}
                              className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition-colors ${
                                isSelected
                                  ? 'bg-[#EFFAF7] text-[#0D7A6E]'
                                  : 'hover:bg-slate-50 text-slate-800'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-xs sm:text-sm font-medium truncate">
                                  {formatEquipmentOption(item)}
                                </div>
                                <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                                  {item.category} · {item.accessories}
                                </div>
                              </div>
                              {isSelected && (
                                <Check
                                  className="w-4 h-4 text-[#0D7A6E] shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              {errors.equipment && (
                <p className="text-xs text-rose-600 mt-1">{errors.equipment}</p>
              )}
            </div>
          </div>

          {/* Selected Equipment Preview Strip */}
          {selectedItem && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#EFFAF7] border border-[#C6EAE1]">
              <div className="flex items-center gap-3 min-w-0">
                <EquipmentIcon category={selectedItem.category} size="sm" />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 truncate">
                    {formatEquipmentOption(selectedItem)}
                  </div>
                  <div className="text-xs text-slate-600 truncate mt-0.5">
                    หมวดหมู่: {selectedItem.category} · อุปกรณ์ในชุด: {selectedItem.accessories}
                  </div>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D7A6E] shrink-0">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                พร้อมให้ยืม
              </span>
            </div>
          )}
        </section>

        <hr className="border-slate-100" />

        {/* Step 2: Auto-filled Borrower Info Box */}
        <section aria-labelledby="borrower-info-section" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2
              id="borrower-info-section"
              className="text-sm sm:text-base font-bold text-slate-900"
            >
              2. ข้อมูลผู้ยืม (อัตโนมัติ)
            </h2>
            <span className="inline-flex items-center gap-1 text-xs text-slate-400">
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              ดึงจากบัญชีบุคลากร
            </span>
          </div>

          <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <div className="text-xs text-slate-500">ชื่อผู้ยืม</div>
              <div className="font-semibold text-slate-900 mt-0.5">{user.name}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">หน่วยงาน</div>
              <div className="font-medium text-slate-800 mt-0.5">{user.department}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">เบอร์โทร (ภายใน)</div>
              <div className="font-medium text-slate-800 tabular-nums mt-0.5">
                {user.phone}
              </div>
            </div>
          </div>
        </section>

        <hr className="border-slate-100" />

        {/* Step 3: Usage Location, Dates, Purpose */}
        <section aria-labelledby="borrow-details-section" className="space-y-4">
          <h2
            id="borrow-details-section"
            className="text-sm sm:text-base font-bold text-slate-900"
          >
            3. รายละเอียดการใช้งานและกำหนดคืน
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Usage Location */}
            <div>
              <label
                htmlFor="usage-location"
                className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5"
              >
                สถานที่ใช้งาน
              </label>
              <select
                id="usage-location"
                value={usageLocation}
                onChange={(e) => setUsageLocation(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
              >
                {HOSPITAL_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
              {errors.usageLocation && (
                <p className="text-xs text-rose-600 mt-1">{errors.usageLocation}</p>
              )}
            </div>

            {/* Borrow Date */}
            <div>
              <label
                htmlFor="borrow-date"
                className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5"
              >
                วันที่ยืม
              </label>
              <input
                id="borrow-date"
                type="date"
                autoComplete="off"
                value={borrowDate}
                onChange={(e) => setBorrowDate(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
              />
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1 tabular-nums">
                <Calendar className="w-3 h-3" aria-hidden="true" />
                {formatThaiDate(borrowDate)}
              </p>
              {errors.borrowDate && (
                <p className="text-xs text-rose-600 mt-1">{errors.borrowDate}</p>
              )}
            </div>

            {/* Due Date */}
            <div>
              <label
                htmlFor="due-date"
                className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5"
              >
                กำหนดวันคืน
              </label>
              <input
                id="due-date"
                type="date"
                autoComplete="off"
                value={dueDate}
                min={borrowDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
              />
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1 tabular-nums">
                <Calendar className="w-3 h-3" aria-hidden="true" />
                {formatThaiDate(dueDate)}
              </p>
              {errors.dueDate && (
                <p className="text-xs text-rose-600 mt-1">{errors.dueDate}</p>
              )}
            </div>
          </div>

          {/* Purpose */}
          <div>
            <label
              htmlFor="borrow-purpose"
              className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5"
            >
              วัตถุประสงค์
            </label>
            <textarea
              id="borrow-purpose"
              rows={3}
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="เช่น นำเสนอในการประชุมบุคลากร หรือบันทึกภาพกิจกรรมโรงพยาบาล"
              className={`w-full px-3.5 py-3 rounded-xl bg-white border text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E] ${
                errors.purpose ? 'border-rose-400' : 'border-slate-200'
              }`}
            />
            {errors.purpose && (
              <p className="text-xs text-rose-600 mt-1">{errors.purpose}</p>
            )}
          </div>
        </section>

        {/* Submit Bar */}
        <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            คำขอจะถูกส่งในสถานะ <strong className="text-slate-700">&quot;รออนุมัติ&quot;</strong>{' '}
            เพื่อรอเจ้าหน้าที่โสตทัศนศึกษาตรวจสอบก่อนรับอุปกรณ์
          </p>
          <button
            type="submit"
            className="w-full sm:w-auto sm:min-w-[220px] h-12 px-6 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] text-white text-sm font-semibold transition-colors shrink-0"
          >
            ส่งคำขอยืม
          </button>
        </div>
      </form>
    </div>
  );
}
