import React, { useState } from 'react';
import { MapPin, X } from 'lucide-react';
import { BorrowRecord, ReturnCondition } from '../types/equipment';
import { formatThaiDate } from '../utils/borrowLogic';
import { EquipmentIcon } from './EquipmentIcon';

interface ReturnModalProps {
  record: BorrowRecord | null;
  mode: 'user-request' | 'admin-confirm';
  onClose: () => void;
  onUserRequestReturn: (recordId: string, note: string) => void;
  onAdminConfirmReturn: (
    recordId: string,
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
  record,
  mode,
  onClose,
  onUserRequestReturn,
  onAdminConfirmReturn,
}: ReturnModalProps) {
  const [condition, setCondition] = useState<ReturnCondition>(ReturnCondition.NORMAL);
  const [note, setNote] = useState('');

  if (!record) return null;

  const isAdmin = mode === 'admin-confirm';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isAdmin) {
      onAdminConfirmReturn(record.id, condition, note);
    } else {
      onUserRequestReturn(record.id, note);
    }
    setCondition(ReturnCondition.NORMAL);
    setNote('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="return-modal-title"
    >
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto sm:hidden" aria-hidden="true" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="return-modal-title" className="text-lg font-bold text-slate-900">
              {isAdmin ? 'ยืนยันรับคืนอุปกรณ์' : 'ยืนยันการแจ้งคืนอุปกรณ์'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              รหัสคำขอ {record.requestCode}
              {isAdmin ? ` · ผู้ยืม ${record.borrowerName}` : ''}
            </p>
          </div>
          <button
            type="button"
            aria-label="ปิดหน้าต่างแจ้งคืน"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
          <EquipmentIcon category={record.equipmentCategory} size="sm" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-slate-900 truncate">
              {record.equipmentName}
            </div>
            <div className="text-xs text-slate-500 tabular-nums">
              รหัสครุภัณฑ์ {record.equipmentCode} · กำหนดคืน {formatThaiDate(record.dueDate)}
            </div>
          </div>
        </div>

        {!isAdmin ? (
          <div className="p-3.5 rounded-xl bg-[#EFFAF7] border border-[#C6EAE1] flex items-start gap-2.5 text-xs text-[#0A6359] leading-relaxed">
            <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-[#0D7A6E]" aria-hidden="true" />
            <span>
              เมื่อกดยืนยันแจ้งคืนแล้ว กรุณานำอุปกรณ์มาส่งคืนที่{' '}
              <strong className="font-semibold">
                ห้องงานเวชนิทัศน์และโสตทัศนศึกษา
              </strong>{' '}
              เพื่อรอเจ้าหน้าที่ตรวจรับคืนจริง
            </span>
          </div>
        ) : (
          record.userReturnNote && (
            <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 text-xs text-indigo-900">
              <span className="font-semibold">หมายเหตุจากผู้ยืม:</span> {record.userReturnNote}
            </div>
          )
        )}

        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
          {isAdmin && (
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
          )}

          <div>
            <label
              htmlFor="return-note"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              {isAdmin ? 'บันทึกการตรวจรับเพิ่มเติม (ถ้ามี)' : 'หมายเหตุถึงเจ้าหน้าที่ (ถ้ามี)'}
            </label>
            <textarea
              id="return-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                isAdmin
                  ? 'เช่น อุปกรณ์ครบชุด เก็บเข้าตู้ A เรียบร้อย'
                  : 'เช่น นำไปส่งคืนช่วงบ่าย หรือฝากไว้ที่โต๊ะรับคืน'
              }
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
              className="flex-1 h-11 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] text-white text-sm font-semibold transition-colors"
            >
              {isAdmin ? 'ยืนยันรับคืน' : 'ยืนยันแจ้งคืน'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
