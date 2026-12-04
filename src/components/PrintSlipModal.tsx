import React from 'react';
import { Printer, X } from 'lucide-react';
import { BorrowItemStatus, BorrowRequest } from '../types/equipment';
import { formatThaiDate, getRequestSummary } from '../utils/borrowLogic';
import { HospitalLogo } from './HospitalLogo';

interface PrintSlipModalProps {
  request: BorrowRequest | null;
  todayIso: string;
  onClose: () => void;
}

const ITEM_STATUS_THAI_MAP: Record<BorrowItemStatus, string> = {
  [BorrowItemStatus.PENDING]: 'รออนุมัติ',
  [BorrowItemStatus.APPROVED]: 'อนุมัติแล้ว (รอรับของ)',
  [BorrowItemStatus.DISPATCHED]: 'จ่ายของแล้ว (กำลังยืม)',
  [BorrowItemStatus.RETURNED]: 'คืนแล้ว',
  [BorrowItemStatus.REJECTED]: 'ไม่อนุมัติ',
};

export function PrintSlipModal({ request, todayIso, onClose }: PrintSlipModalProps) {
  if (!request) return null;

  const summary = getRequestSummary(request, todayIso);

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
        className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full shadow-xl overflow-hidden my-auto"
      >
        {/* Top Modal Action Bar (Hidden when printing) */}
        <div className="print-hidden px-5 py-3.5 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Printer className="w-4 h-4 text-[#0D7A6E] shrink-0" aria-hidden="true" />
            <h2 id="print-slip-title" className="text-sm font-bold text-slate-900 truncate">
              ตัวอย่างใบคำขอยืม-คืนอุปกรณ์ ({request.requestCode})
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
        <div className="print-slip-sheet p-6 sm:p-8 bg-white text-slate-900 space-y-6 max-h-[82vh] overflow-y-auto">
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
                เลขที่ใบคำขอ:{' '}
                <strong className="font-mono text-slate-900">{request.requestCode}</strong>
              </span>
              <span>จำนวนอุปกรณ์: {request.items.length} ชิ้น</span>
              <span>วันที่พิมพ์: {formatThaiDate(todayIso)}</span>
              <span>
                สถานะใบคำขอ: <strong className="text-slate-900">{summary.statusText}</strong>
              </span>
            </div>
          </div>

          {/* 1. Borrower Information */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">
              1. ข้อมูลผู้ยืมและสถานที่ใช้งาน
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm border border-slate-200 rounded-xl p-4">
              <div>
                <span className="text-xs text-slate-500 block">ชื่อ-นามสกุลผู้ยืม</span>
                <span className="font-semibold text-slate-900">{request.borrowerName}</span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">หน่วยงาน / กลุ่มงาน</span>
                <span className="font-semibold text-slate-900">{request.department}</span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">เบอร์โทร (ภายใน)</span>
                <span className="font-medium text-slate-900 tabular-nums">{request.phone}</span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">สถานที่ใช้งาน</span>
                <span className="font-medium text-slate-900">{request.usageLocation}</span>
              </div>
              <div className="sm:col-span-2 pt-2 border-t border-slate-100">
                <span className="text-xs text-slate-500 block">วัตถุประสงค์การใช้งาน</span>
                <span className="text-slate-800">{request.purpose}</span>
              </div>
            </div>
          </div>

          {/* 2. 4-Stage Key Dates Timeline */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">
              2. บันทึกวันที่ดำเนินการ (4 ขั้นตอน) และกำหนดคืน
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 border border-slate-200 rounded-xl p-3.5 text-xs tabular-nums">
              <div>
                <span className="text-[11px] text-slate-500 block">วันที่ขอยืม</span>
                <span className="font-semibold text-slate-900">
                  {formatThaiDate(request.borrowDate)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 block">กำหนดคืน</span>
                <span className="font-semibold text-slate-900">
                  {formatThaiDate(request.dueDate)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 block">วันที่อนุมัติ</span>
                <span className="font-semibold text-slate-900">
                  {formatThaiDate(summary.approvedDate)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 block">วันที่รับของ (จ่ายของ)</span>
                <span className="font-semibold text-slate-900">
                  {formatThaiDate(summary.dispatchedDate)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 block">วันที่คืนจริง</span>
                <span className="font-semibold text-slate-900">
                  {formatThaiDate(summary.returnedDate)}
                </span>
              </div>
            </div>
          </div>

          {/* 3. Equipment Items Table */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">
              3. รายการอุปกรณ์ในใบคำขอ ({request.items.length} รายการ)
            </h4>
            <div className="border border-slate-300 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-slate-700 font-semibold">
                    <th className="py-2.5 px-3 w-10 text-center">#</th>
                    <th className="py-2.5 px-3">รหัสครุภัณฑ์</th>
                    <th className="py-2.5 px-3">ชื่ออุปกรณ์ / หมวดหมู่</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">สถานะ</th>
                    <th className="py-2.5 px-3">บันทึก / สภาพคืน / เหตุผล</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {request.items.map((item, idx) => (
                    <tr key={item.id}>
                      <td className="py-2.5 px-3 text-center text-xs text-slate-500 align-top tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs tabular-nums align-top whitespace-nowrap">
                        {item.equipmentCode}
                      </td>
                      <td className="py-2.5 px-3 align-top">
                        <div className="font-semibold text-slate-900">{item.equipmentName}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {item.equipmentCategory}
                          {item.equipmentLocation ? ` · เก็บที่ ${item.equipmentLocation}` : ''}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-xs font-medium text-slate-800 align-top whitespace-nowrap">
                        <div>{ITEM_STATUS_THAI_MAP[item.status]}</div>
                        {item.returnedDate && (
                          <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                            คืน {formatThaiDate(item.returnedDate)}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-700 align-top">
                        {item.status === BorrowItemStatus.REJECTED ? (
                          <span className="text-rose-700">
                            ไม่อนุมัติ: {item.rejectReason || '-'}
                          </span>
                        ) : item.returnCondition || item.returnNote ? (
                          <div className="space-y-0.5">
                            {item.returnCondition && (
                              <div className="font-medium">สภาพ: {item.returnCondition}</div>
                            )}
                            {item.returnNote && (
                              <div className="text-slate-600">{item.returnNote}</div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Official Signature Blocks */}
          <div className="grid grid-cols-2 gap-6 pt-6 text-center text-xs">
            <div className="space-y-2">
              <div className="h-10 border-b border-dotted border-slate-400 mx-4" />
              <div className="font-semibold text-slate-800">({request.borrowerName})</div>
              <div className="text-slate-500">ผู้ยืม / ผู้รับอุปกรณ์</div>
              <div className="text-slate-400">วันที่ ........ / ........ / ............</div>
            </div>
            <div className="space-y-2">
              <div className="h-10 border-b border-dotted border-slate-400 mx-4" />
              <div className="font-semibold text-slate-800">
                (
                {(() => {
                  const rawOfficer = request.dispatchedBy || request.approvedBy || '';
                  const looksLikeUuid =
                    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
                      rawOfficer
                    );
                  return rawOfficer && !looksLikeUuid
                    ? rawOfficer
                    : '............................................';
                })()}
                )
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
