import React, { useState } from 'react';
import { Calendar, ChevronLeft, Lock, Plus, Trash2 } from 'lucide-react';
import { HOSPITAL_LOCATIONS } from '../data/constants';
import { EquipmentItem, EquipmentStatus, UserAccount } from '../types/equipment';
import { formatThaiDate, validateBorrowForm } from '../utils/borrowLogic';
import { EquipmentIcon } from './EquipmentIcon';

interface ConfirmBorrowViewProps {
  user: UserAccount;
  allEquipment: EquipmentItem[];
  initialSelectedIds: string[];
  defaultBorrowDate: string;
  defaultDueDate: string;
  onBack: () => void;
  onSubmitBorrow: (payload: {
    equipmentIds: string[];
    usageLocation: string;
    borrowDate: string;
    dueDate: string;
    purpose: string;
    phone: string;
  }) => void;
}

export function ConfirmBorrowView({
  user,
  allEquipment,
  initialSelectedIds,
  defaultBorrowDate,
  defaultDueDate,
  onBack,
  onSubmitBorrow,
}: ConfirmBorrowViewProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(initialSelectedIds);
  const [usageLocation, setUsageLocation] = useState(HOSPITAL_LOCATIONS[0]);
  const [borrowDate, setBorrowDate] = useState(defaultBorrowDate);
  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [purpose, setPurpose] = useState('');
  const [phone] = useState(user.phone);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showAddMore, setShowAddMore] = useState(false);

  const selectedItems = allEquipment.filter((eq) => selectedIds.includes(eq.id));
  const availableToAdd = allEquipment.filter(
    (eq) => eq.status === EquipmentStatus.AVAILABLE && !selectedIds.includes(eq.id)
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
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
      phone,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-12 md:py-8 space-y-6">
      {/* Header with Back Arrow (matches Screen 4) */}
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="ย้อนกลับไปเลือกรายการอุปกรณ์"
          className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 shrink-0 mt-0.5"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">ยืนยันการขอยืม</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            ระบุรายละเอียดการใช้งานให้ครบถ้วน
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        autoComplete="off"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8"
      >
        {/* Left Column: Borrower Info + Usage Details */}
        <div className="lg:col-span-7 space-y-5">
          {/* Locked Borrower Info Card */}
          <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>ข้อมูลผู้ยืม</span>
              <Lock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            </div>
            <div className="grid grid-cols-[84px_1fr] gap-y-2 text-sm">
              <span className="text-slate-500 text-xs sm:text-sm">ผู้ยืม</span>
              <span className="font-semibold text-slate-900">{user.name}</span>

              <span className="text-slate-500 text-xs sm:text-sm">หน่วยงาน</span>
              <span className="font-medium text-slate-800">{user.department}</span>

              <span className="text-slate-500 text-xs sm:text-sm">เบอร์โทร (ภายใน)</span>
              <span className="font-medium text-slate-800 tabular-nums">{phone}</span>
            </div>
          </div>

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

          {/* Borrow & Due Dates */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label
                htmlFor="borrow-date"
                className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5"
              >
                วันที่ยืม
              </label>
              <div className="relative">
                <input
                  id="borrow-date"
                  type="date"
                  autoComplete="off"
                  value={borrowDate}
                  onChange={(e) => setBorrowDate(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
                />
              </div>
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1 tabular-nums">
                <Calendar className="w-3 h-3" aria-hidden="true" />
                {formatThaiDate(borrowDate)}
              </p>
              {errors.borrowDate && (
                <p className="text-xs text-rose-600 mt-1">{errors.borrowDate}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="due-date"
                className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5"
              >
                กำหนดคืน
              </label>
              <div className="relative">
                <input
                  id="due-date"
                  type="date"
                  autoComplete="off"
                  value={dueDate}
                  min={borrowDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
                />
              </div>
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
              วัตถุประสงค์การใช้งาน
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
        </div>

        {/* Right Column: Selected Equipment & Submit */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">อุปกรณ์ที่เลือก</h2>
              <span className="text-xs text-slate-500 tabular-nums">
                {selectedItems.length} รายการ
              </span>
            </div>

            {errors.equipment && (
              <p className="text-xs text-rose-600">{errors.equipment}</p>
            )}

            <div className="space-y-2.5">
              {selectedItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <EquipmentIcon category={item.category} size="sm" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {item.name}
                      </div>
                      <div className="text-xs text-slate-500 truncate tabular-nums">
                        {item.code} · {item.location}
                      </div>
                    </div>
                  </div>
                  {selectedItems.length > 1 && (
                    <button
                      type="button"
                      aria-label={`นำ ${item.name} ออก`}
                      onClick={() =>
                        setSelectedIds((prev) => prev.filter((id) => id !== item.id))
                      }
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {availableToAdd.length > 0 && (
              <div>
                <button
                  type="button"
                  onClick={() => setShowAddMore((prev) => !prev)}
                  className="w-full h-9 rounded-xl border border-dashed border-slate-300 text-xs font-medium text-slate-600 hover:border-[#0D7A6E] hover:text-[#0D7A6E] flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  {showAddMore ? 'ซ่อนรายการเพิ่มเติม' : 'เพิ่มอุปกรณ์อื่นในคำขอเดียวกัน'}
                </button>

                {showAddMore && (
                  <div className="mt-2.5 space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {availableToAdd.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedIds((prev) => [...prev, item.id])}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-slate-200 hover:border-[#0D7A6E] hover:bg-[#EFFAF7]/50 text-left text-xs transition-colors"
                      >
                        <span className="font-medium text-slate-800 truncate">
                          {item.name} ({item.code})
                        </span>
                        <span className="text-[#0D7A6E] font-semibold shrink-0 ml-2">
                          + เพิ่ม
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="pt-2 border-t border-slate-100">
              <button
                type="submit"
                className="w-full h-12 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] text-white text-sm font-semibold transition-colors"
              >
                ส่งคำขอยืม
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
