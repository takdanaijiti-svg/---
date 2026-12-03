import React, { useState } from 'react';
import { Check, Printer, Search, X } from 'lucide-react';
import { BorrowRecord, BorrowStatus } from '../types/equipment';
import { filterRecords, formatThaiDate, isOverdue } from '../utils/borrowLogic';
import { EquipmentIcon } from './EquipmentIcon';
import { BorrowStatusLabel } from './StatusBadge';

interface AdminRequestsViewProps {
  records: BorrowRecord[];
  todayIso: string;
  onApprove: (recordId: string) => void;
  onReject: (recordId: string) => void;
  onRequestReturn: (record: BorrowRecord) => void;
  onPrintSlip?: (record: BorrowRecord) => void;
}

const FILTER_TABS: { id: BorrowStatus | 'all'; label: string }[] = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: BorrowStatus.RETURN_PENDING, label: 'รอตรวจรับคืน' },
  { id: BorrowStatus.PENDING, label: 'รออนุมัติ' },
  { id: BorrowStatus.ACTIVE, label: 'กำลังยืม' },
  { id: BorrowStatus.RETURNED, label: 'คืนแล้ว' },
  { id: BorrowStatus.REJECTED, label: 'ปฏิเสธ' },
];

export function AdminRequestsView({
  records,
  todayIso,
  onApprove,
  onReject,
  onRequestReturn,
  onPrintSlip,
}: AdminRequestsViewProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<BorrowStatus | 'all'>('all');

  const returnPendingCount = records.filter(
    (r) => r.status === BorrowStatus.RETURN_PENDING
  ).length;
  const pendingBorrowCount = records.filter(
    (r) => r.status === BorrowStatus.PENDING
  ).length;

  const baseFiltered = filterRecords(records, query, statusFilter);
  const filtered =
    statusFilter === 'all'
      ? [...baseFiltered].sort((a, b) => {
          const priority = (status: BorrowStatus) => {
            if (status === BorrowStatus.RETURN_PENDING) return 0;
            if (status === BorrowStatus.PENDING) return 1;
            if (status === BorrowStatus.ACTIVE) return 2;
            return 3;
          };
          return priority(a.status) - priority(b.status);
        })
      : baseFiltered;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            จัดการคำขอยืม-คืน
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            ตรวจสอบ อนุมัติคำขอเบิกอุปกรณ์ และตรวจรับอุปกรณ์ที่ผู้ยืมนำมาส่งคืน
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            autoComplete="off"
            aria-label="ค้นหาคำขอยืม"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาชื่อผู้ยืม หน่วยงาน รหัส..."
            className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
          />
        </div>
      </div>

      {/* Status Filter Dropdown + Summary Count */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="w-full sm:w-64">
          <label htmlFor="admin-requests-status-filter" className="sr-only">
            กรองคำขอตามสถานะ
          </label>
          <select
            id="admin-requests-status-filter"
            aria-label="กรองคำขอตามสถานะ"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as BorrowStatus | 'all')}
            className="w-full h-10 px-3.5 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
          >
            {FILTER_TABS.map((tab) => {
              const count =
                tab.id === 'all'
                  ? records.length
                  : tab.id === BorrowStatus.RETURN_PENDING
                    ? returnPendingCount
                    : tab.id === BorrowStatus.PENDING
                      ? pendingBorrowCount
                      : records.filter((r) => r.status === tab.id).length;
              return (
                <option key={tab.id} value={tab.id}>
                  {tab.label} ({count})
                </option>
              );
            })}
          </select>
        </div>

        <span className="text-xs text-slate-500 tabular-nums">
          แสดง {filtered.length} จาก {records.length} รายการ
        </span>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
            ไม่พบคำขอที่ตรงกับเงื่อนไข
          </div>
        ) : (
          filtered.map((rec) => {
            const isReturnPending = rec.status === BorrowStatus.RETURN_PENDING;
            return (
              <article
                key={rec.id}
                className={`rounded-2xl p-4 space-y-3 border ${
                  isReturnPending
                    ? 'bg-indigo-50/40 border-indigo-200'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <EquipmentIcon category={rec.equipmentCategory} size="sm" />
                    <div className="min-w-0">
                      <h2 className="text-sm font-bold text-slate-900 truncate">
                        {rec.equipmentName}
                      </h2>
                      <p className="text-xs text-slate-500 font-mono tabular-nums">
                        {rec.requestCode} · {rec.equipmentCode}
                      </p>
                    </div>
                  </div>
                  <BorrowStatusLabel
                    status={rec.status}
                    overdue={isOverdue(rec.dueDate, rec.status, todayIso)}
                  />
                </div>

                <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-100">
                  <div className="font-semibold text-slate-800">
                    {rec.borrowerName} ({rec.department})
                  </div>
                  <div>สถานที่: {rec.usageLocation}</div>
                  <div className="tabular-nums">
                    {formatThaiDate(rec.borrowDate)} – {formatThaiDate(rec.dueDate)}
                  </div>
                  {rec.userReturnNote && (
                    <div className="mt-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-indigo-200 text-indigo-800">
                      หมายเหตุผู้ยืม: {rec.userReturnNote}
                    </div>
                  )}
                  {(rec.returnCondition || rec.returnNote) && (
                    <div className="mt-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 space-y-0.5">
                      {rec.returnCondition && (
                        <div className="font-medium">สภาพ: {rec.returnCondition}</div>
                      )}
                      {rec.returnNote && <div>หมายเหตุเจ้าหน้าที่: {rec.returnNote}</div>}
                    </div>
                  )}
                </div>

                {rec.status === BorrowStatus.PENDING && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onReject(rec.id)}
                      className="h-9 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
                    >
                      ไม่อนุมัติ
                    </button>
                    <button
                      type="button"
                      onClick={() => onApprove(rec.id)}
                      className="h-9 rounded-xl bg-[#0D7A6E] text-white text-xs font-semibold"
                    >
                      อนุมัติ
                    </button>
                  </div>
                )}

                {isReturnPending && (
                  <button
                    type="button"
                    onClick={() => onRequestReturn(rec)}
                    className="w-full h-9 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] text-white text-xs font-semibold transition-colors"
                  >
                    ยืนยันรับคืน
                  </button>
                )}

                {rec.status === BorrowStatus.ACTIVE && (
                  <button
                    type="button"
                    onClick={() => onRequestReturn(rec)}
                    className="w-full h-9 rounded-xl bg-[#EFFAF7] border border-[#B5E5DA] text-xs font-semibold text-[#0D7A6E]"
                  >
                    รับคืนอุปกรณ์
                  </button>
                )}

                {onPrintSlip && (
                  <button
                    type="button"
                    onClick={() => onPrintSlip(rec)}
                    aria-label={`พิมพ์ใบยืม ${rec.requestCode}`}
                    className="w-full h-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    พิมพ์ใบยืม-คืน
                  </button>
                )}
              </article>
            );
          })
        )}
      </div>

      {/* Desktop Full-Screen Table */}
      <div className="hidden md:block bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            ไม่พบคำขอที่ตรงกับเงื่อนไข
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-3 whitespace-nowrap">รหัสคำขอ</th>
                  <th className="py-3 px-3">อุปกรณ์</th>
                  <th className="py-3 px-3">ผู้ยืม / หน่วยงาน</th>
                  <th className="py-3 px-3">สถานที่และวัตถุประสงค์</th>
                  <th className="py-3 px-3 whitespace-nowrap">ช่วงเวลาใช้งาน</th>
                  <th className="py-3 px-3 whitespace-nowrap">สถานะ</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">การดำเนินการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {filtered.map((rec) => {
                  const overdue = isOverdue(rec.dueDate, rec.status, todayIso);
                  const isReturnPending = rec.status === BorrowStatus.RETURN_PENDING;
                  return (
                    <tr
                      key={rec.id}
                      className={`transition-colors ${
                        isReturnPending
                          ? 'bg-indigo-50/50 hover:bg-indigo-50/80'
                          : 'hover:bg-slate-50/60'
                      }`}
                    >
                      <td className="py-3 px-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {rec.requestCode}
                      </td>
                      <td className="py-3 px-3 min-w-[175px]">
                        <div className="font-semibold text-slate-900">{rec.equipmentName}</div>
                        <div className="text-[11px] text-slate-400 tabular-nums">
                          รหัส {rec.equipmentCode}
                        </div>
                      </td>
                      <td className="py-3 px-3 min-w-[185px]">
                        <div className="font-medium text-slate-900">{rec.borrowerName}</div>
                        <div className="text-[11px] text-slate-500">
                          {rec.department} · {rec.phone}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600 max-w-[220px]">
                        <div className="font-medium text-slate-800 truncate">
                          {rec.usageLocation}
                        </div>
                        <div className="text-slate-400 truncate mt-0.5">{rec.purpose}</div>
                        {isReturnPending && rec.userReturnNote && (
                          <div className="text-[11px] text-indigo-700 truncate mt-0.5">
                            ผู้ยืมแจ้ง: {rec.userReturnNote}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        <div>ยืม: {formatThaiDate(rec.borrowDate)}</div>
                        <div>คืน: {formatThaiDate(rec.dueDate)}</div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <BorrowStatusLabel status={rec.status} overdue={overdue} />
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {rec.status === BorrowStatus.PENDING ? (
                            <>
                              <button
                                type="button"
                                aria-label={`อนุมัติ ${rec.requestCode}`}
                                onClick={() => onApprove(rec.id)}
                                className="h-8 px-2.5 rounded-lg bg-[#0D7A6E] hover:bg-[#0A6359] text-white text-xs font-semibold inline-flex items-center gap-1"
                              >
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                อนุมัติ
                              </button>
                              <button
                                type="button"
                                aria-label={`ปฏิเสธ ${rec.requestCode}`}
                                onClick={() => onReject(rec.id)}
                                className="h-8 px-2 rounded-lg border border-slate-200 hover:bg-rose-50 hover:text-rose-700 text-xs font-medium text-slate-600 inline-flex items-center gap-1"
                              >
                                <X className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </>
                          ) : isReturnPending ? (
                            <button
                              type="button"
                              onClick={() => onRequestReturn(rec)}
                              className="h-8 px-3 rounded-lg bg-[#0D7A6E] hover:bg-[#0A6359] text-white text-xs font-semibold transition-colors"
                            >
                              ยืนยันรับคืน
                            </button>
                          ) : rec.status === BorrowStatus.ACTIVE ? (
                            <button
                              type="button"
                              onClick={() => onRequestReturn(rec)}
                              className="h-8 px-3 rounded-lg bg-[#EFFAF7] border border-[#B5E5DA] hover:bg-[#0D7A6E] hover:text-white text-xs font-semibold text-[#0D7A6E] transition-colors"
                            >
                              รับคืน
                            </button>
                          ) : (
                            <div className="text-right text-xs text-slate-500 max-w-[180px] space-y-0.5 whitespace-normal mr-1">
                              {rec.returnCondition && (
                                <div className="font-medium text-slate-700">
                                  {rec.returnCondition}
                                </div>
                              )}
                              {rec.returnNote && (
                                <div className="text-[11px] text-slate-500 truncate">
                                  เจ้าหน้าที่: {rec.returnNote}
                                </div>
                              )}
                              {rec.userReturnNote && (
                                <div className="text-[11px] text-indigo-700 truncate">
                                  ผู้ยืม: {rec.userReturnNote}
                                </div>
                              )}
                              {!rec.returnCondition && !rec.returnNote && !rec.userReturnNote && (
                                <span>-</span>
                              )}
                            </div>
                          )}

                          {onPrintSlip && (
                            <button
                              type="button"
                              onClick={() => onPrintSlip(rec)}
                              aria-label={`พิมพ์ใบยืม ${rec.requestCode}`}
                              title="พิมพ์ใบยืม-คืน"
                              className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-[#EFFAF7] hover:border-[#B5E5DA] hover:text-[#0D7A6E] text-slate-500 inline-flex items-center justify-center transition-colors shrink-0"
                            >
                              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
