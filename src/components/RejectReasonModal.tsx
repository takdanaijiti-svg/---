import React, { useState } from 'react';
import { Loader2, X, XCircle } from 'lucide-react';
import { BorrowRequest, BorrowRequestItem } from '../types/equipment';

interface RejectReasonModalProps {
  target:
    | { scope: 'request'; request: BorrowRequest }
    | { scope: 'item'; request: BorrowRequest; item: BorrowRequestItem }
    | null;
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirmReject: (reason: string) => void;
}

const PRESET_REASONS = [
  'อุปกรณ์ไม่ว่างในช่วงวันที่ขอใช้งาน',
  'อุปกรณ์อยู่ระหว่างการซ่อมบำรุง',
  'ข้อมูลสถานที่ใช้งานหรือวัตถุประสงค์ไม่ครบถ้วน',
  'สงวนไว้สำหรับงานประชุมหลักของโรงพยาบาล',
];

export function RejectReasonModal({
  target,
  isSubmitting = false,
  onClose,
  onConfirmReject,
}: RejectReasonModalProps) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  if (!target) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (!trimmed) {
      setError('กรุณาระบุเหตุผลในการไม่อนุมัติ');
      return;
    }
    setError('');
    onConfirmReject(trimmed);
    setReason('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reject-modal-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <XCircle className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="reject-modal-title" className="text-base sm:text-lg font-bold text-slate-900">
                {target.scope === 'request'
                  ? 'ระบุเหตุผลไม่อนุมัติทั้งใบคำขอ'
                  : 'ระบุเหตุผลไม่อนุมัติรายการอุปกรณ์'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {target.scope === 'request'
                  ? `${target.request.requestCode} · ผู้ยืม ${target.request.borrowerName}`
                  : `${target.item.equipmentName} (${target.item.equipmentCode})`}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="ปิดหน้าต่าง"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-600">
              เลือกเหตุผลด่วน
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_REASONS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setReason(preset);
                    setError('');
                  }}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs text-left transition-colors ${
                    reason === preset
                      ? 'bg-rose-50 border-rose-300 text-rose-700 font-semibold'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="reject-reason-input"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              เหตุผลที่ไม่อนุมัติ (แสดงในประวัติและรายงาน)
            </label>
            <textarea
              id="reject-reason-input"
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError('');
              }}
              placeholder="ระบุเหตุผลที่ไม่อนุมัติให้ผู้ยืมทราบ..."
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 ${
                error ? 'border-rose-400' : 'border-slate-200'
              }`}
            />
            {error && <p className="text-xs text-rose-600 mt-1">{error}</p>}
          </div>

          <div className="flex gap-2.5">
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
              className="flex-1 h-11 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-65 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  กำลังบันทึก...
                </>
              ) : (
                'ยืนยันไม่อนุมัติ'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
