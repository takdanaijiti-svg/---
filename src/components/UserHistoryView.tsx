import React, { useState } from 'react';
import { Calendar, MapPin, Printer, Search } from 'lucide-react';
import { BorrowRecord, BorrowStatus, UserAccount } from '../types/equipment';
import {
  filterRecords,
  formatThaiDate,
  getUserHistoryRecords,
} from '../utils/borrowLogic';
import { EquipmentIcon } from './EquipmentIcon';
import { BorrowStatusLabel } from './StatusBadge';

interface UserHistoryViewProps {
  user: UserAccount;
  records: BorrowRecord[];
  onPrintSlip?: (record: BorrowRecord) => void;
}

const STATUS_TABS: { id: BorrowStatus | 'all'; label: string }[] = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: BorrowStatus.RETURNED, label: 'คืนแล้ว' },
  { id: BorrowStatus.REJECTED, label: 'ปฏิเสธ' },
];

export function UserHistoryView({ user, records, onPrintSlip }: UserHistoryViewProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<BorrowStatus | 'all'>('all');

  // Show only completed/resolved history (Returned & Rejected); active items appear on Home
  const completedRecords = getUserHistoryRecords(records, user.id);
  const filtered = filterRecords(completedRecords, query, statusFilter);

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            ประวัติการยืม-คืน
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            แสดงรายการที่คืนแล้วและปฏิเสธของ {user.name} (รายการที่กำลังยืมดูได้ที่หน้าหลัก)
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            autoComplete="off"
            aria-label="ค้นหาประวัติการยืม"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาชื่ออุปกรณ์ รหัสคำขอ..."
            className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
          />
        </div>
      </div>

      {/* Filter Tabs */}
      <div
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
        role="tablist"
        aria-label="กรองประวัติตามสถานะ"
      >
        {STATUS_TABS.map((tab) => {
          const active = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-4 py-2 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 border ${
                active
                  ? 'bg-[#0D7A6E] text-white border-[#0D7A6E]'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
          ไม่พบประวัติรายการที่คืนแล้วหรือปฏิเสธในหมวดหมู่นี้
        </div>
      ) : (
        <>
          {/* Mobile Card List */}
          <div className="md:hidden space-y-3">
            {filtered.map((rec) => (
              <article
                key={rec.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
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
                  <BorrowStatusLabel status={rec.status} />
                </div>

                <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{rec.usageLocation}</span>
                  </div>
                  <div className="flex items-center gap-1.5 tabular-nums">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>
                      ยืม {formatThaiDate(rec.borrowDate)} ·{' '}
                      {rec.returnedDate
                        ? `คืนเมื่อ ${formatThaiDate(rec.returnedDate)}`
                        : `กำหนดเดิม ${formatThaiDate(rec.dueDate)}`}
                    </span>
                  </div>
                  {(rec.returnCondition || rec.returnNote || rec.userReturnNote) && (
                    <div className="pt-1.5 mt-1.5 border-t border-slate-100 space-y-1 text-slate-600">
                      {rec.returnCondition && (
                        <div className="font-medium text-slate-700">
                          สภาพ: {rec.returnCondition}
                        </div>
                      )}
                      {rec.returnNote && (
                        <div>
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
                </div>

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

          {/* Desktop Full-Screen Readable Data Table */}
          <div className="hidden md:block bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                    <th className="py-3 px-3">รหัสคำขอ</th>
                    <th className="py-3 px-3">อุปกรณ์</th>
                    <th className="py-3 px-3">สถานที่ใช้งาน</th>
                    <th className="py-3 px-3">วันที่ยืม</th>
                    <th className="py-3 px-3">วันที่คืนจริง</th>
                    <th className="py-3 px-3">สถานะ</th>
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
                      <td className="py-3 px-3 min-w-[180px]">
                        <div className="flex items-center gap-3">
                          <EquipmentIcon category={rec.equipmentCategory} size="sm" />
                          <div>
                            <div className="font-semibold text-slate-900">
                              {rec.equipmentName}
                            </div>
                            <div className="text-xs text-slate-400 tabular-nums">
                              รหัส {rec.equipmentCode}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600 max-w-[240px]">
                        <div className="font-medium text-slate-800 truncate">
                          {rec.usageLocation}
                        </div>
                        <div className="text-slate-400 truncate mt-0.5">{rec.purpose}</div>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatThaiDate(rec.borrowDate)}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {rec.returnedDate ? formatThaiDate(rec.returnedDate) : '-'}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <BorrowStatusLabel status={rec.status} />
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
        </>
      )}
    </div>
  );
}
