import React, { useState } from 'react';
import {
  CalendarRange,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Loader2,
  MapPin,
  Package,
  Printer,
  RotateCcw,
  Search,
} from 'lucide-react';
import { BorrowItemStatus, BorrowRequest } from '../types/equipment';
import {
  filterRequests,
  formatThaiDate,
  getAdminHistoryRequests,
  getRequestSummary,
  requestsHistoryToCsv,
} from '../utils/borrowLogic';
import { EquipmentIcon } from './EquipmentIcon';
import { BorrowItemStatusLabel, BorrowRequestStatusBadge } from './StatusBadge';

interface AdminHistoryViewProps {
  requests: BorrowRequest[];
  todayIso: string;
  onPrintSlip?: (request: BorrowRequest) => void;
}

export function AdminHistoryView({
  requests,
  todayIso,
  onPrintSlip,
}: AdminHistoryViewProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'returned' | 'rejected'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [exportState, setExportState] = useState<'idle' | 'exporting' | 'done'>('idle');

  const completedRequests = getAdminHistoryRequests(requests, todayIso);
  const statusAndQueryFiltered = filterRequests(
    completedRequests,
    query,
    statusFilter,
    todayIso
  );
  const filtered = statusAndQueryFiltered.filter((req) => {
    const targetDate = req.borrowDate || req.createdAt || '';
    if (!targetDate) return true;
    if (startDate && targetDate < startDate) return false;
    if (endDate && targetDate > endDate) return false;
    return true;
  });

  const hasDateFilter = Boolean(startDate || endDate);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleExportCsv = () => {
    if (exportState === 'exporting') return;
    setExportState('exporting');
    window.setTimeout(() => {
      const csv = requestsHistoryToCsv(filtered);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `av-history-${todayIso}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setExportState('done');
      window.setTimeout(() => setExportState('idle'), 1600);
    }, 220);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            ประวัติการยืม-คืนทั้งหมด
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            แสดงใบคำขอที่คืนของครบแล้วหรือไม่อนุมัติ พร้อมวันที่ขอยืม, วันที่อนุมัติ, วันที่รับของ และวันที่คืนจริง
          </p>
        </div>

        <button
          type="button"
          disabled={exportState === 'exporting'}
          onClick={handleExportCsv}
          className="h-10 px-4 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] disabled:opacity-75 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          {exportState === 'exporting' ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              กำลังส่งออก...
            </>
          ) : exportState === 'done' ? (
            <>
              <Check className="w-4 h-4" aria-hidden="true" />
              ดาวน์โหลดแล้ว
            </>
          ) : (
            <>
              <Download className="w-4 h-4" aria-hidden="true" />
              ส่งออก CSV ({filtered.length} ใบ)
            </>
          )}
        </button>
      </div>

      {/* Search, Status Select & Date Range Filter */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              autoComplete="off"
              aria-label="ค้นหาในประวัติ"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาเลขที่ใบยืม ชื่อผู้ยืม หน่วยงาน อุปกรณ์..."
              className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
            />
          </div>

          <select
            aria-label="กรองสถานะประวัติ"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | 'returned' | 'rejected')
            }
            className="h-10 px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
          >
            <option value="all">สถานะ: ทั้งหมด ({completedRequests.length})</option>
            <option value="returned">คืนครบแล้ว</option>
            <option value="rejected">มีรายการไม่อนุมัติ</option>
          </select>
        </div>

        <div className="pt-3 border-t border-slate-100 flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 max-w-xl">
            <div>
              <label
                htmlFor="admin-history-start-date"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1"
              >
                <CalendarRange className="w-3.5 h-3.5 text-[#0D7A6E]" aria-hidden="true" />
                ตั้งแต่วันที่ (วันที่ขอยืม)
              </label>
              <input
                id="admin-history-start-date"
                type="date"
                autoComplete="off"
                value={startDate}
                onChange={(e) => {
                  const next = e.target.value;
                  setStartDate(next);
                  if (next && endDate && endDate < next) {
                    setEndDate(next);
                  }
                }}
                className="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-history-end-date"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                ถึงวันที่
              </label>
              <input
                id="admin-history-end-date"
                type="date"
                autoComplete="off"
                min={startDate || undefined}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between md:justify-end gap-3">
            <span className="text-xs text-slate-500 tabular-nums">
              แสดง {filtered.length} จาก {completedRequests.length} ใบคำขอ
            </span>
            {hasDateFilter && (
              <button
                type="button"
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                }}
                className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                ล้างช่วงวันที่
              </button>
            )}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
          ยังไม่มีประวัติใบคำขอที่เสร็จสิ้นในเงื่อนไขที่เลือก
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.map((req) => {
            const summary = getRequestSummary(req, todayIso);
            const isExpanded = Boolean(expandedIds[req.id]);
            return (
              <article
                key={req.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm sm:text-base font-bold text-slate-900 tabular-nums">
                        {req.requestCode}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-semibold tabular-nums">
                        <Package className="w-3.5 h-3.5 text-[#0D7A6E]" aria-hidden="true" />
                        {summary.total} รายการ
                      </span>
                      <BorrowRequestStatusBadge
                        status={summary.status}
                        text={summary.statusText}
                      />
                    </div>
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 pt-0.5">
                      <span className="text-sm sm:text-base font-bold text-slate-900">
                        {req.borrowerName}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        ({req.department})
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                        {req.usageLocation}
                      </span>
                    </div>
                  </div>

                  {onPrintSlip && (
                    <button
                      type="button"
                      onClick={() => onPrintSlip(req)}
                      aria-label={`พิมพ์ใบยืม ${req.requestCode}`}
                      className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-[#EFFAF7] hover:border-[#B5E5DA] hover:text-[#0D7A6E] text-xs font-semibold text-slate-600 inline-flex items-center justify-center gap-1.5 transition-colors shrink-0"
                    >
                      <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                      พิมพ์ใบยืม
                    </button>
                  )}
                </div>

                {/* All 4 Lifecycle Dates */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-xs tabular-nums">
                  <div>
                    <div className="text-slate-400">วันที่ขอยืม</div>
                    <div className="font-semibold text-slate-800 mt-0.5">
                      {formatThaiDate(req.borrowDate)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">วันที่อนุมัติ</div>
                    <div className="font-semibold text-slate-800 mt-0.5">
                      {formatThaiDate(summary.approvedDate)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">วันที่รับของ (จ่ายของ)</div>
                    <div className="font-semibold text-slate-800 mt-0.5">
                      {formatThaiDate(summary.dispatchedDate)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">วันที่คืนจริง</div>
                    <div className="font-semibold text-[#0D7A6E] mt-0.5">
                      {formatThaiDate(summary.returnedDate)}
                    </div>
                  </div>
                </div>

                <div className="pt-1 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => toggleExpand(req.id)}
                    aria-expanded={isExpanded}
                    className="w-full flex items-center justify-between gap-2 text-xs font-semibold text-[#0D7A6E] hover:text-[#0A6359] py-1"
                  >
                    <span>
                      {isExpanded
                        ? 'ซ่อนรายการอุปกรณ์ย่อย'
                        : `ดูรายละเอียดอุปกรณ์ย่อย (${summary.total} ชิ้น)`}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="mt-2.5 space-y-2">
                      {req.items.map((item, idx) => (
                        <div
                          key={item.id}
                          className="p-3 rounded-xl bg-slate-50/70 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <span className="text-xs font-bold text-slate-400 tabular-nums pt-1">
                              {idx + 1}.
                            </span>
                            <EquipmentIcon category={item.equipmentCategory} size="sm" />
                            <div className="min-w-0 space-y-0.5">
                              <div className="text-xs sm:text-sm font-semibold text-slate-900">
                                {item.equipmentName}{' '}
                                <span className="font-mono text-xs font-normal text-slate-500 tabular-nums">
                                  (รหัส {item.equipmentCode})
                                </span>
                              </div>
                              {item.status === BorrowItemStatus.RETURNED && (
                                <div className="text-[11px] text-slate-600 tabular-nums">
                                  คืนจริง {formatThaiDate(item.returnedDate)} · สภาพ:{' '}
                                  <strong className="text-slate-800">
                                    {item.returnCondition ?? '-'}
                                  </strong>
                                  {item.returnNote ? ` · ${item.returnNote}` : ''}
                                </div>
                              )}
                              {item.status === BorrowItemStatus.REJECTED && item.rejectReason && (
                                <div className="text-[11px] text-rose-700">
                                  เหตุผลไม่อนุมัติ: {item.rejectReason}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="shrink-0 flex justify-end">
                            <BorrowItemStatusLabel status={item.status} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
