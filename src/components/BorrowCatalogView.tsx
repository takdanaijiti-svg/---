import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Check, ChevronDown, Loader2, Lock, MapPin, Search, X } from 'lucide-react';
import { HOSPITAL_LOCATIONS, OTHER_LOCATION_OPTION } from '../data/constants';
import {
  CategoryItem,
  EquipmentItem,
  EquipmentStatus,
  UserAccount,
} from '../types/equipment';
import {
  filterEquipment,
  formatThaiDate,
  validateBorrowForm,
} from '../utils/borrowLogic';
import { EquipmentIcon } from './EquipmentIcon';

interface BorrowCatalogViewProps {
  user: UserAccount;
  equipment: EquipmentItem[];
  categories: CategoryItem[];
  todayIso: string;
  defaultBorrowDate: string;
  defaultDueDate: string;
  isSubmitting?: boolean;
  onSubmitBorrow: (payload: {
    equipmentIds: string[];
    usageLocation: string;
    borrowDate: string;
    dueDate: string;
    purpose: string;
    phone: string;
  }) => void;
}

function formatEquipmentOption(item: EquipmentItem): string {
  return `${item.name} (รหัส ${item.code}) · ${item.location}`;
}

export function BorrowCatalogView({
  user,
  equipment,
  categories,
  todayIso,
  defaultBorrowDate,
  defaultDueDate,
  isSubmitting = false,
  onSubmitBorrow,
}: BorrowCatalogViewProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [selectedEquipmentIds, setSelectedEquipmentIds] = useState<string[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [equipmentQuery, setEquipmentQuery] = useState('');

  const [usageLocation, setUsageLocation] = useState('');
  const [locationDropdownOpen, setLocationDropdownOpen] = useState(false);
  const [borrowDate, setBorrowDate] = useState(defaultBorrowDate);
  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [purpose, setPurpose] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const dropdownRef = useRef<HTMLDivElement>(null);
  const locationDropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const presetLocations = useMemo(
    () => HOSPITAL_LOCATIONS.filter((loc) => loc !== OTHER_LOCATION_OPTION),
    []
  );

  const filteredLocations = useMemo(() => {
    const q = usageLocation.trim().toLowerCase();
    if (!q || presetLocations.some((loc) => loc.toLowerCase() === q)) {
      return presetLocations;
    }
    return presetLocations.filter((loc) => loc.toLowerCase().includes(q));
  }, [usageLocation, presetLocations]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
      if (
        locationDropdownRef.current &&
        !locationDropdownRef.current.contains(e.target as Node)
      ) {
        setLocationDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        setLocationDropdownOpen(false);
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
    return filterEquipment(equipment, '', selectedCategoryId, true, categories);
  }, [equipment, selectedCategoryId, categories]);

  const filteredAvailable = useMemo(() => {
    return filterEquipment(
      equipment,
      equipmentQuery,
      selectedCategoryId,
      true,
      categories
    );
  }, [equipment, equipmentQuery, selectedCategoryId, categories]);

  const selectedItems = useMemo(
    () =>
      selectedEquipmentIds
        .map((id) =>
          equipment.find(
            (item) => item.id === id && item.status === EquipmentStatus.AVAILABLE
          )
        )
        .filter((item): item is EquipmentItem => Boolean(item)),
    [equipment, selectedEquipmentIds]
  );

  const handleCategoryChange = (nextCategoryId: string) => {
    setSelectedCategoryId(nextCategoryId);
    setEquipmentQuery('');
  };

  const handleToggleItem = (item: EquipmentItem) => {
    setSelectedEquipmentIds((prev) =>
      prev.includes(item.id)
        ? prev.filter((id) => id !== item.id)
        : [...prev, item.id]
    );
    setErrors((prev) => {
      const next = { ...prev };
      delete next.equipment;
      return next;
    });
  };

  const handleRemoveItem = (id: string) => {
    setSelectedEquipmentIds((prev) => prev.filter((itemId) => itemId !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedLocation = usageLocation.trim();
    const validIds = selectedItems.map((item) => item.id);

    const validation = validateBorrowForm({
      usageLocation: resolvedLocation,
      borrowDate,
      dueDate,
      purpose,
      selectedEquipmentIds: validIds,
      todayIso,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    onSubmitBorrow({
      equipmentIds: validIds,
      usageLocation: resolvedLocation,
      borrowDate,
      dueDate,
      purpose,
      phone: user.phone,
    });
  };

  const triggerSummaryText =
    selectedItems.length === 0
      ? '-- เลือกอุปกรณ์ที่ต้องการยืม (เลือกได้มากกว่า 1 ชิ้น) --'
      : selectedItems.length === 1
        ? formatEquipmentOption(selectedItems[0])
        : `เลือกอุปกรณ์แล้ว ${selectedItems.length} รายการ (${selectedItems[0].name} และอีก ${selectedItems.length - 1} ชิ้น)`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            ทำรายการยืม
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            เลือกอุปกรณ์ที่ว่างได้พร้อมกันหลายชิ้นและกรอกรายละเอียดการใช้งานในหน้าเดียว เพื่อส่งคำขออนุมัติจากเจ้าหน้าที่
          </p>
        </div>
        <p className="text-xs text-slate-500 shrink-0">
          ช่องที่มีเครื่องหมาย <span className="text-rose-500 font-bold">*</span> จำเป็นต้องกรอก
        </p>
      </div>

      {/* Single-Page Multi-Item Dropdown + Form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        autoComplete="off"
        className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-6"
      >
        {/* Step 1: Category & Multi-Select Available Equipment */}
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
                value={selectedCategoryId}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
              >
                <option value="all">ทั้งหมด</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Dropdown 2: Searchable Multi-Select Available Equipment */}
            <div className="md:col-span-7 relative" ref={dropdownRef}>
              <label
                htmlFor="borrow-equipment-trigger"
                className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5"
              >
                เลือกอุปกรณ์ (เฉพาะที่ว่าง · เลือกได้หลายชิ้น)
                <span className="text-rose-500 ml-0.5" aria-hidden="true">*</span>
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
                      selectedItems.length > 0
                        ? 'text-slate-900 font-medium'
                        : 'text-slate-400'
                    }`}
                  >
                    {triggerSummaryText}
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    {selectedItems.length > 0 && (
                      <span className="px-2 py-0.5 rounded-md bg-[#E6F6F3] text-[#0D7A6E] text-xs font-bold tabular-nums">
                        {selectedItems.length}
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
                    aria-multiselectable="true"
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
                          const isSelected = selectedEquipmentIds.includes(item.id);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => handleToggleItem(item)}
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
                                  {item.category}
                                  {item.serialNumber ? ` · S/N: ${item.serialNumber}` : ''}
                                </div>
                              </div>
                              <span
                                className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                  isSelected
                                    ? 'bg-[#0D7A6E] border-[#0D7A6E] text-white'
                                    : 'border-slate-300 bg-white'
                                }`}
                                aria-hidden="true"
                              >
                                {isSelected && <Check className="w-3.5 h-3.5" />}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>

                    <div className="px-3 py-2 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2">
                      <span className="text-xs text-slate-500 tabular-nums">
                        เลือกแล้ว {selectedItems.length} รายการ
                      </span>
                      <button
                        type="button"
                        onClick={() => setDropdownOpen(false)}
                        className="h-8 px-3 rounded-lg bg-[#0D7A6E] text-white text-xs font-semibold hover:bg-[#0A6359]"
                      >
                        ตกลง
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {errors.equipment && (
                <p className="text-xs text-rose-600 mt-1">{errors.equipment}</p>
              )}
            </div>
          </div>

          {/* Selected Equipment Preview List */}
          {selectedItems.length > 0 && (
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 tabular-nums">
                  รายการอุปกรณ์ที่เลือก ({selectedItems.length} ชิ้น)
                </span>
                {selectedItems.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setSelectedEquipmentIds([])}
                    className="text-rose-600 hover:underline font-medium"
                  >
                    ล้างรายการทั้งหมด
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {selectedItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#EFFAF7] border border-[#C6EAE1]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <EquipmentIcon category={item.category} size="sm" />
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                          {item.name}{' '}
                          <span className="font-mono text-xs font-normal text-slate-600">
                            (รหัส {item.code})
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 truncate mt-0.5 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#0D7A6E] shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {item.location} · {item.category}
                          </span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={`นำ ${item.name} ออกจากรายการ`}
                      onClick={() => handleRemoveItem(item.id)}
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 hover:text-rose-600 hover:bg-white transition-colors shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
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

        {/* Step 3: Usage Location (with Other option), Dates, Purpose */}
        <section aria-labelledby="borrow-details-section" className="space-y-4">
          <h2
            id="borrow-details-section"
            className="text-sm sm:text-base font-bold text-slate-900"
          >
            3. รายละเอียดการใช้งานและกำหนดคืน
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Usage Location (Editable Combobox: Pick Preset or Type Custom) */}
            <div ref={locationDropdownRef} className="relative">
              <label
                htmlFor="usage-location"
                className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5"
              >
                สถานที่ใช้งาน
                <span className="text-rose-500 ml-0.5" aria-hidden="true">*</span>
              </label>
              <div className="relative">
                <input
                  id="usage-location"
                  type="text"
                  role="combobox"
                  aria-expanded={locationDropdownOpen}
                  aria-controls="usage-location-listbox"
                  aria-autocomplete="list"
                  autoComplete="off"
                  value={usageLocation}
                  onFocus={() => setLocationDropdownOpen(true)}
                  onChange={(e) => {
                    setUsageLocation(e.target.value);
                    setLocationDropdownOpen(true);
                    if (errors.usageLocation) {
                      setErrors((prev) => {
                        const next = { ...prev };
                        delete next.usageLocation;
                        return next;
                      });
                    }
                  }}
                  placeholder="เลือกหรือพิมพ์สถานที่ใช้งาน..."
                  className={`w-full h-11 pl-3.5 pr-16 rounded-xl bg-white border text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E] ${
                    errors.usageLocation ? 'border-rose-400' : 'border-slate-200'
                  }`}
                />
                <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
                  {usageLocation && (
                    <button
                      type="button"
                      aria-label="ล้างสถานที่ใช้งาน"
                      onClick={() => {
                        setUsageLocation('');
                        setLocationDropdownOpen(true);
                      }}
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="แสดงรายการสถานที่แนะนำ"
                    onClick={() => setLocationDropdownOpen((prev) => !prev)}
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${
                        locationDropdownOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                {locationDropdownOpen && (
                  <div
                    id="usage-location-listbox"
                    role="listbox"
                    aria-label="รายการสถานที่ใช้งานแนะนำ"
                    className="absolute left-0 right-0 mt-1.5 z-30 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden"
                  >
                    <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
                      {filteredLocations.length === 0 ? (
                        <div className="px-3.5 py-3 text-xs text-slate-500">
                          ไม่พบในรายการแนะนำ — สามารถใช้สถานที่{' '}
                          <span className="font-semibold text-[#0D7A6E]">
                            &quot;{usageLocation.trim()}&quot;
                          </span>{' '}
                          ที่พิมพ์ได้เลย
                        </div>
                      ) : (
                        filteredLocations.map((loc) => {
                          const isSelected = usageLocation.trim() === loc;
                          return (
                            <button
                              key={loc}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => {
                                setUsageLocation(loc);
                                setLocationDropdownOpen(false);
                                if (errors.usageLocation) {
                                  setErrors((prev) => {
                                    const next = { ...prev };
                                    delete next.usageLocation;
                                    return next;
                                  });
                                }
                              }}
                              className={`w-full px-3.5 py-2.5 text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors ${
                                isSelected
                                  ? 'bg-[#EFFAF7] text-[#0D7A6E] font-semibold'
                                  : 'text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <span className="truncate">{loc}</span>
                              {isSelected && (
                                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                เลือกจากรายการ หรือพิมพ์ระบุสถานที่ใหม่ได้เองทันที
              </p>
              {errors.usageLocation && (
                <p className="text-xs text-rose-600 mt-1">{errors.usageLocation}</p>
              )}
            </div>

            {/* Borrow Date (Date only, min = today) */}
            <div>
              <label
                htmlFor="borrow-date"
                className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5"
              >
                วันที่ยืม
                <span className="text-rose-500 ml-0.5" aria-hidden="true">*</span>
              </label>
              <input
                id="borrow-date"
                type="date"
                autoComplete="off"
                min={todayIso}
                value={borrowDate}
                onChange={(e) => {
                  const nextBorrow = e.target.value;
                  setBorrowDate(nextBorrow);
                  if (nextBorrow && dueDate && dueDate < nextBorrow) {
                    setDueDate(nextBorrow);
                  }
                  if (errors.borrowDate) {
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.borrowDate;
                      return next;
                    });
                  }
                }}
                className={`w-full h-11 px-3 rounded-xl bg-white border text-sm text-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E] ${
                  errors.borrowDate ? 'border-rose-400' : 'border-slate-200'
                }`}
              />
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1 tabular-nums">
                <Calendar className="w-3 h-3" aria-hidden="true" />
                {formatThaiDate(borrowDate)} (เลือกได้ตั้งแต่วันนี้เป็นต้นไป)
              </p>
              {errors.borrowDate && (
                <p className="text-xs text-rose-600 mt-1">{errors.borrowDate}</p>
              )}
            </div>

            {/* Due Date (Date only, min = borrowDate or today) */}
            <div>
              <label
                htmlFor="due-date"
                className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5"
              >
                กำหนดวันคืน
                <span className="text-rose-500 ml-0.5" aria-hidden="true">*</span>
              </label>
              <input
                id="due-date"
                type="date"
                autoComplete="off"
                value={dueDate}
                min={borrowDate && borrowDate >= todayIso ? borrowDate : todayIso}
                onChange={(e) => {
                  setDueDate(e.target.value);
                  if (errors.dueDate) {
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.dueDate;
                      return next;
                    });
                  }
                }}
                className={`w-full h-11 px-3 rounded-xl bg-white border text-sm text-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E] ${
                  errors.dueDate ? 'border-rose-400' : 'border-slate-200'
                }`}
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
              <span className="text-rose-500 ml-0.5" aria-hidden="true">*</span>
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
            อุปกรณ์ที่เลือกทั้งหมดจะถูกบันทึกเป็น{' '}
            <strong className="text-slate-700">1 ใบคำขอยืม</strong> ในสถานะ{' '}
            <strong className="text-slate-700">&quot;รออนุมัติ&quot;</strong> เพื่อรอเจ้าหน้าที่ตรวจสอบ
          </p>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto sm:min-w-[230px] h-12 px-6 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] disabled:opacity-65 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors shrink-0 tabular-nums"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                กำลังส่งใบคำขอยืม...
              </>
            ) : selectedItems.length > 1 ? (
              `ส่งใบคำขอยืม (${selectedItems.length} ชิ้น)`
            ) : (
              'ส่งใบคำขอยืม'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
