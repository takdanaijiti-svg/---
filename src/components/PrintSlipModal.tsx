import React from 'react';
import { Printer, X } from 'lucide-react';
import { BorrowRecord, BorrowStatus } from '../types/equipment';
import { formatThaiDate } from '../utils/borrowLogic';
import { HospitalLogo } from './HospitalLogo';

interface PrintSlipModalProps {
  record: BorrowRecord | null;
  todayIso: string;
  onClose: () => void;
}

const STATUS_THAI_MAP: Record<BorrowStatus, string> = {
  [BorrowStatus.PENDING]: 'รออนุมัติ',
  [BorrowStatus.ACTIVE]: 'กำลังยืมใช้งาน',
  [BorrowStatus.RETURN_PENDING]: 'แจ้งคืนแล้ว (รอเจ้าหน้าที่ตรวจรับ)',
  [BorrowStatus.RETURNED]: 'ส่งคืนเรียบร้อยแล้ว',
  [BorrowStatus.REJECTED]: 'ไม่อนุมัติ / ปฏิเสธ',
};

export function PrintSlipModal({ record, todayIso, onClose }: PrintSlipModalProps) {
  if (!record) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-slip-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full shadow-xl overflow-hidden my-auto"
      >
        {/* Top Modal Action Bar (Hidden when printing) */}
        <div className="print-hidden px-5 py-3.5 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Printer className="w-4 h-4 text-[#0D7A6E] shrink-0" aria-hidden="true" />
            <h2 id="print-slip-title" className="text-sm font-bold text-slate-900 truncate">
              ตัวอย่างใบเบิก-ยืมคืนอุปกรณ์ ({record.requestCode})
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="h-9 px-3.5 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              พิมพ์ / บันทึก PDF
            </button>
            <button
              type="button"
              aria-label="ปิดหน้าต่างพิมพ์ใบยืม"
              onClick={onClose}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/70"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Official Document Sheet */}
        <div className="print-slip-sheet p-6 sm:p-8 bg-white text-slate-900 space-y-6 max-h-[80vh] overflow-y-auto">
          {/* Institutional Header */}
          <div className="text-center border-b-2 border-slate-800 pb-4 space-y-1.5">
            <HospitalLogo className="w-14 h-14 mx-auto" />
            <p className="text-xs font-semibold text-slate-600">
              กลุ่มงานเวชนิทัศน์และโสตทัศนศึกษา · โรงพยาบาลสมเด็จพระเจ้าตากสินมหาราช
            </p>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900">
              ใบคำขอยืม-คืนอุปกรณ์โสตทัศนศึกษา
            </h3>
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 pt-1 text-xs text-slate-600 tabular-nums">
              <span>
                เลขที่คำขอ:{' '}
                <strong className="font-mono text-slate-900">{record.requestCode}</strong>
              </span>
              <span>วันที่พิมพ์: {formatThaiDate(todayIso)}</span>
              <span>
                สถานะ: <strong className="text-slate-900">{STATUS_THAI_MAP[record.status]}</strong>
              </span>
            </div>
          </div>

          {/* Borrower Information */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">
              1. ข้อมูลผู้ยืมและสถานที่ใช้งาน
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm border border-slate-200 rounded-xl p-4">
              <div>
                <span className="text-xs text-slate-500 block">ชื่อ-นามสกุลผู้ยืม</span>
                <span className="font-semibold text-slate-900">{record.borrowerName}</span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">หน่วยงาน / กลุ่มงาน</span>
                <span className="font-semibold text-slate-900">{record.department}</span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">เบอร์โทร (ภายใน)</span>
                <span className="font-medium text-slate-900 tabular-nums">{record.phone}</span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">สถานที่ใช้งาน</span>
                <span className="font-medium text-slate-900">{record.usageLocation}</span>
              </div>
              <div className="sm:col-span-2 pt-2 border-t border-slate-100">
                <span className="text-xs text-slate-500 block">วัตถุประสงค์การใช้งาน</span>
                <span className="text-slate-800">{record.purpose}</span>
              </div>
            </div>
          </div>

          {/* Equipment & Schedule Table */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">
              2. รายการอุปกรณ์และกำหนดระยะเวลา
            </h4>
            <div className="border border-slate-300 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-slate-700 font-semibold">
                    <th className="py-2.5 px-3">รหัสครุภัณฑ์</th>
                    <th className="py-2.5 px-3">ชื่ออุปกรณ์ / หมวดหมู่</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">วันที่ยืม</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">กำหนดคืน</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="py-3 px-3 font-mono text-xs tabular-nums align-top whitespace-nowrap">
                      {record.equipmentCode}
                    </td>
                    <td className="py-3 px-3 align-top">
                      <div className="font-semibold text-slate-900">{record.equipmentName}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        หมวดหมู่: {record.equipmentCategory}
                        {record.equipmentLocation ? ` · เก็บที่ ${record.equipmentLocation}` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs tabular-nums align-top whitespace-nowrap">
                      {formatThaiDate(record.borrowDate)}
                    </td>
                    <td className="py-3 px-3 text-xs tabular-nums align-top whitespace-nowrap">
                      {formatThaiDate(record.dueDate)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Return Inspection Section */}
          {(record.returnedDate ||
            record.returnCondition ||
            record.returnNote ||
            record.userReturnNote) && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                3. บันทึกการส่งคืนและตรวจสอบสภาพ
              </h4>
              <div className="border border-slate-200 rounded-xl p-4 text-xs sm:text-sm space-y-1.5">
                <div className="flex flex-wrap gap-x-6 gap-y-1">
                  <span>
                    วันที่คืนจริง:{' '}
                    <strong className="tabular-nums">
                      {record.returnedDate ? formatThaiDate(record.returnedDate) : '-'}
                    </strong>
                  </span>
                  {record.returnCondition && (
                    <span>
                      สภาพอุปกรณ์: <strong>{record.returnCondition}</strong>
                    </span>
                  )}
                </div>
                {record.userReturnNote && (
                  <p className="text-slate-700">
                    <span className="font-medium">หมายเหตุผู้ยืม:</span> {record.userReturnNote}
                  </p>
                )}
                {record.returnNote && (
                  <p className="text-slate-700">
                    <span className="font-medium">หมายเหตุเจ้าหน้าที่:</span> {record.returnNote}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Official Signature Blocks */}
          <div className="grid grid-cols-2 gap-6 pt-6 text-center text-xs">
            <div className="space-y-2">
              <div className="h-10 border-b border-dotted border-slate-400 mx-4" />
              <div className="font-semibold text-slate-800">({record.borrowerName})</div>
              <div className="text-slate-500">ผู้ยืม / ผู้รับอุปกรณ์</div>
              <div className="text-slate-400">วันที่ ........ / ........ / ............</div>
            </div>
            <div className="space-y-2">
              <div className="h-10 border-b border-dotted border-slate-400 mx-4" />
              <div className="font-semibold text-slate-800">
                ({record.approvedBy || '............................................'})
              </div>
              <div className="text-slate-500">เจ้าหน้าที่โสตทัศนศึกษา ผู้จ่าย / ผู้รับคืน</div>
              <div className="text-slate-400">วันที่ ........ / ........ / ............</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
