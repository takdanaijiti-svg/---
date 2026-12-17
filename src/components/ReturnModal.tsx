import React, { useState } from 'react';
import { Calendar, Loader2, X } from 'lucide-react';
import {
  BorrowRequest,
  BorrowRequestItem,
  ReturnCondition,
} from '../types/equipment';
import { formatThaiDate } from '../utils/borrowLogic';
import { EquipmentIcon } from './EquipmentIcon';

interface ReturnModalProps {
  target: { request: BorrowRequest; item: BorrowRequestItem } | null;
  todayIso: string;
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirmReturn: (
    request: BorrowRequest,
    item: BorrowRequestItem,
    condition: ReturnCondition,
    note: string
  ) => void;
}

const CONDITION_HINTS: Record<ReturnCondition, string> = {
  [ReturnCondition.NORMAL]: 'สถานะอุปกรณ์ในคลังจะกลับเป็น "ว่าง" พร้อมให้ยืมต่อ',
  [ReturnCondition.MINOR_DAMAGE]:
    'บันทึกสภาพไว้ในประวัติ และปรับสถานะคลังเป็น "ว่าง"',
  [ReturnCondition.NEEDS_REPAIR]:
    'ปรับสถานะอุปกรณ์ในคลังเป็น "ชำรุด" เพื่อรอซ่อมบำรุง',
};

export function ReturnModal({
  target,
  todayIso,
  isSubmitting = false,
  onClose,
  onConfirmReturn,
}: ReturnModalProps) {
  const [condition, setCondition] = useState<ReturnCondition>(ReturnCondition.NORMAL);
  const [note, setNote] = useState('');

  if (!target) return null;

  const { request, item } = target;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirmReturn(request, item, condition, note);
    setCondition(ReturnCondition.NORMAL);
    setNote('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="return-modal-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5 max-h-[90vh] overflow-y-auto"
      >
        <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto sm:hidden" aria-hidden="true" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="return-modal-title" className="text-lg font-bold text-slate-900">
              บันทึกการรับคืนอุปกรณ์
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              ใบคำขอ {request.requestCode} · ผู้ยืม {request.borrowerName}
            </p>
          </div>
          <button
            type="button"
            aria-label="ปิดหน้าต่างรับคืน"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
          <div className="flex items-center gap-3">
            <EquipmentIcon category={item.equipmentCategory} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-slate-900 truncate">
                {item.equipmentName}
              </div>
              <div className="text-xs text-slate-500 font-mono tabular-nums">
                รหัสครุภัณฑ์ {item.equipmentCode}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200/70 grid grid-cols-2 gap-2 text-xs tabular-nums">
            <div>
              <span className="text-slate-400 block">กำหนดคืน</span>
              <span className="font-medium text-slate-700">{formatThaiDate(request.dueDate)}</span>
            </div>
            <div>
              <span className="text-slate-400 block">วันที่คืนจริง (บันทึกอัตโนมัติ)</span>
              <span className="font-semibold text-[#0D7A6E] inline-flex items-center gap-1">
                <Calendar className="w-3 h-3" aria-hidden="true" />
                {formatThaiDate(todayIso)}
              </span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              ตรวจสภาพอุปกรณ์ที่ได้รับคืน
            </label>
            <div className="space-y-2">
              {Object.values(ReturnCondition).map((opt) => (
                <label
                  key={opt}
                  className={`flex items-start gap-3 p-3 rounded-xl border text-sm cursor-pointer transition-colors ${
                    condition === opt
                      ? 'border-[#0D7A6E] bg-[#EFFAF7] text-[#0D7A6E]'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="return-condition"
                    autoComplete="off"
                    value={opt}
                    checked={condition === opt}
                    onChange={() => setCondition(opt)}
                    className="accent-[#0D7A6E] mt-0.5"
                  />
                  <div className="min-w-0">
                    <div className="font-semibold text-sm">{opt}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {CONDITION_HINTS[opt]}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="return-note"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              บันทึกการตรวจรับเพิ่มเติม (ถ้ามี)
            </label>
            <textarea
              id="return-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="เช่น อุปกรณ์ครบชุด เก็บเข้าตู้ A เรียบร้อย"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
            />
          </div>

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-11 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 h-11 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] disabled:opacity-65 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  กำลังบันทึก...
                </>
              ) : (
                'ยืนยันรับคืนของ'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
