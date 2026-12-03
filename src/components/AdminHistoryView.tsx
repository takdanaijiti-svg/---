import React, { useState } from 'react';
import { Download, Printer, Search } from 'lucide-react';
import { BorrowRecord, BorrowStatus } from '../types/equipment';
import {
  filterRecords,
  formatThaiDate,
  isOverdue,
  recordsToCsv,
} from '../utils/borrowLogic';
import { BorrowStatusLabel } from './StatusBadge';

interface AdminHistoryViewProps {
  records: BorrowRecord[];
  todayIso: string;
  onPrintSlip?: (record: BorrowRecord) => void;
}

export function AdminHistoryView({
  records,
  todayIso,
  onPrintSlip,
}: AdminHistoryViewProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<BorrowStatus | 'all'>('all');

  const filtered = filterRecords(records, query, statusFilter);

  const handleExportCsv = () => {
    const csv = recordsToCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `av-equipment-report-${todayIso}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            ประวัติและรายงานการยืม-คืน
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            ตรวจสอบบันทึกการใช้งานย้อนหลังทั้งหมดและส่งออกไฟล์รายงาน CSV
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="h-10 px-4 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          ส่งออก CSV ({filtered.length})
        </button>
      </div>

      {/* Search & Status Select */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            autoComplete="off"
            aria-label="ค้นหาในรายงาน"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาชื่อผู้ยืม หน่วยงาน อุปกรณ์..."
            className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
          />
        </div>

        <select
          aria-label="กรองสถานะรายงาน"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as BorrowStatus | 'all')}
          className="h-10 px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
        >
          <option value="all">สถานะทั้งหมด</option>
          <option value={BorrowStatus.RETURN_PENDING}>รอตรวจรับคืน</option>
          <option value={BorrowStatus.ACTIVE}>กำลังยืม</option>
          <option value={BorrowStatus.PENDING}>รออนุมัติ</option>
          <option value={BorrowStatus.RETURNED}>คืนแล้ว</option>
          <option value={BorrowStatus.REJECTED}>ปฏิเสธ</option>
        </select>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {filtered.map((rec) => (
          <article
            key={rec.id}
            className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs font-mono text-slate-500 tabular-nums">
                  {rec.requestCode}
                </div>
                <div className="text-sm font-bold text-slate-900">
                  {rec.equipmentName} ({rec.equipmentCode})
                </div>
              </div>
              <BorrowStatusLabel
                status={rec.status}
                overdue={isOverdue(rec.dueDate, rec.status, todayIso)}
              />
            </div>
            <div className="text-xs text-slate-600">
              {rec.borrowerName} · {rec.department}
            </div>
            <div className="text-xs text-slate-500 tabular-nums">
              ยืม {formatThaiDate(rec.borrowDate)} · คืนจริง{' '}
              {rec.returnedDate ? formatThaiDate(rec.returnedDate) : '-'}
            </div>
            {(rec.returnCondition || rec.returnNote || rec.userReturnNote) && (
              <div className="pt-2 border-t border-slate-100 space-y-1 text-xs">
                {rec.returnCondition && (
                  <div className="font-medium text-slate-700">
                    สภาพ: {rec.returnCondition}
                  </div>
                )}
                {rec.returnNote && (
                  <div className="text-slate-600">
                    <span className="font-medium text-slate-700">เจ้าหน้าที่:</span>{' '}
                    {rec.returnNote}
                  </div>
                )}
                {rec.userReturnNote && (
                  <div className="text-indigo-700">
                    <span className="font-medium">ผู้ยืม:</span> {rec.userReturnNote}
                  </div>
                )}
              </div>
            )}
            {onPrintSlip && (
              <div className="pt-2 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => onPrintSlip(rec)}
                  aria-label={`พิมพ์ใบยืม ${rec.requestCode}`}
                  className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-[#EFFAF7] hover:border-[#B5E5DA] hover:text-[#0D7A6E] text-xs font-semibold text-slate-600 inline-flex items-center gap-1.5 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  พิมพ์ใบยืม
                </button>
              </div>
            )}
          </article>
        ))}
      </div>

      {/* Desktop Full-Screen Table */}
      <div className="hidden md:block bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                <th className="py-3 px-3 whitespace-nowrap">รหัสคำขอ</th>
                <th className="py-3 px-3">อุปกรณ์</th>
                <th className="py-3 px-3">ผู้ยืม / หน่วยงาน</th>
                <th className="py-3 px-3">สถานที่ใช้งาน</th>
                <th className="py-3 px-3 whitespace-nowrap">ช่วงเวลายืม-คืน</th>
                <th className="py-3 px-3 whitespace-nowrap">วันที่คืนจริง</th>
                <th className="py-3 px-3 whitespace-nowrap">สถานะ</th>
                <th className="py-3 px-3">สภาพ / หมายเหตุ</th>
                {onPrintSlip && <th className="py-3 px-3 text-right whitespace-nowrap">ใบยืม</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {filtered.map((rec) => (
                <tr key={rec.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3 px-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    {rec.requestCode}
                  </td>
                  <td className="py-3 px-3 min-w-[170px]">
                    <div className="font-semibold text-slate-900">{rec.equipmentName}</div>
                    <div className="text-[11px] text-slate-400 tabular-nums">
                      รหัส {rec.equipmentCode}
                    </div>
                  </td>
                  <td className="py-3 px-3 min-w-[175px]">
                    <div className="font-medium text-slate-900">{rec.borrowerName}</div>
                    <div className="text-[11px] text-slate-500">{rec.department}</div>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-600 max-w-[190px]">
                    <span className="line-clamp-2">{rec.usageLocation}</span>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    <div>ยืม: {formatThaiDate(rec.borrowDate)}</div>
                    <div>คืน: {formatThaiDate(rec.dueDate)}</div>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    {rec.returnedDate ? formatThaiDate(rec.returnedDate) : '-'}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <BorrowStatusLabel
                      status={rec.status}
                      overdue={isOverdue(rec.dueDate, rec.status, todayIso)}
                    />
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-500 max-w-[230px]">
                    {rec.returnCondition || rec.returnNote || rec.userReturnNote ? (
                      <div className="space-y-1">
                        {rec.returnCondition && (
                          <div className="font-medium text-slate-800">
                            {rec.returnCondition}
                          </div>
                        )}
                        {rec.returnNote && (
                          <div className="text-[11px] text-slate-600 line-clamp-2">
                            <span className="font-medium text-slate-700">เจ้าหน้าที่:</span>{' '}
                            {rec.returnNote}
                          </div>
                        )}
                        {rec.userReturnNote && (
                          <div className="text-[11px] text-indigo-700 line-clamp-2">
                            <span className="font-medium">ผู้ยืม:</span> {rec.userReturnNote}
                          </div>
                        )}
                      </div>
                    ) : (
                      <span>-</span>
                    )}
                  </td>
                  {onPrintSlip && (
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onPrintSlip(rec)}
                        aria-label={`พิมพ์ใบยืม ${rec.requestCode}`}
                        className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-[#EFFAF7] hover:border-[#B5E5DA] hover:text-[#0D7A6E] text-xs font-medium text-slate-600 inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                        พิมพ์
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
