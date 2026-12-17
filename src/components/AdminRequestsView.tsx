import React, { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  Loader2,
  MapPin,
  Package,
  PackageCheck,
  Phone,
  Printer,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import {
  BorrowItemStatus,
  BorrowRequest,
  BorrowRequestItem,
  EquipmentItem,
} from '../types/equipment';
import {
  checkEquipmentQueueConflict,
  filterRequests,
  formatThaiDate,
  getRequestSummary,
  isItemOverdue,
  RequestFilterType,
} from '../utils/borrowLogic';
import { EquipmentIcon } from './EquipmentIcon';
import { BorrowItemStatusLabel, BorrowRequestStatusBadge } from './StatusBadge';

interface AdminRequestsViewProps {
  requests: BorrowRequest[];
  equipment: EquipmentItem[];
  todayIso: string;
  busyActionKey?: string | null;
  onApproveEntireRequest: (request: BorrowRequest) => void;
  onApproveItem: (request: BorrowRequest, item: BorrowRequestItem) => void;
  onRequestRejectEntire: (request: BorrowRequest) => void;
  onRequestRejectItem: (request: BorrowRequest, item: BorrowRequestItem) => void;
  onDispatchEntireRequest: (request: BorrowRequest) => void;
  onDispatchItem: (request: BorrowRequest, item: BorrowRequestItem) => void;
  onRequestReturnItem: (request: BorrowRequest, item: BorrowRequestItem) => void;
  onPrintSlip?: (request: BorrowRequest) => void;
}

const FILTER_OPTIONS: { id: RequestFilterType; label: string }[] = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'pending', label: 'รออนุมัติ' },
  { id: 'approved', label: 'อนุมัติแล้ว · รอรับของ' },
  { id: 'dispatched', label: 'จ่ายของแล้ว · กำลังยืม' },
  { id: 'returned', label: 'คืนครบแล้ว' },
  { id: 'rejected', label: 'มีรายการไม่อนุมัติ' },
];

export function AdminRequestsView({
  requests,
  equipment,
  todayIso,
  busyActionKey = null,
  onApproveEntireRequest,
  onApproveItem,
  onRequestRejectEntire,
  onRequestRejectItem,
  onDispatchEntireRequest,
  onDispatchItem,
  onRequestReturnItem,
  onPrintSlip,
}: AdminRequestsViewProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<RequestFilterType>('all');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const baseFiltered = filterRequests(requests, query, statusFilter, todayIso);
  const filtered =
    statusFilter === 'all'
      ? [...baseFiltered].sort((a, b) => {
          const sa = getRequestSummary(a, todayIso);
          const sb = getRequestSummary(b, todayIso);
          const priority = (s: ReturnType<typeof getRequestSummary>) => {
            if (s.pending > 0) return 0;
            if (s.approved > 0) return 1;
            if (s.dispatched > 0) return 2;
            return 3;
          };
          return priority(sa) - priority(sb);
        })
      : baseFiltered;

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            จัดการใบคำขอยืม-คืน
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            อนุมัติทั้งใบหรือรายชิ้น ตรวจสอบคิวซ้อน ยืนยันการจ่ายของเมื่อผู้ยืมมารับ และบันทึกการรับคืนด้วยตนเอง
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
            aria-label="ค้นหาใบคำขอยืม"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาเลขที่ใบยืม ชื่อผู้ยืม อุปกรณ์..."
            className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
          />
        </div>
      </div>

      {/* Status Filter Dropdown + Summary Count */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="w-full sm:w-64">
          <label htmlFor="admin-requests-status-filter" className="sr-only">
            กรองใบคำขอตามสถานะ
          </label>
          <select
            id="admin-requests-status-filter"
            aria-label="กรองใบคำขอตามสถานะ"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as RequestFilterType)}
            className="w-full h-10 px-3.5 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
          >
            {FILTER_OPTIONS.map((opt) => {
              const count = filterRequests(requests, '', opt.id, todayIso).length;
              return (
                <option key={opt.id} value={opt.id}>
                  {opt.label} ({count})
                </option>
              );
            })}
          </select>
        </div>

        <span className="text-xs text-slate-500 tabular-nums">
          แสดง {filtered.length} จาก {requests.length} ใบคำขอ
        </span>
      </div>

      {/* Grouped Request Cards (1 Borrow Request = 1 Card with Expandable Sub-Items) */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
          ไม่พบใบคำขอที่ตรงกับเงื่อนไข
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((req) => {
            const summary = getRequestSummary(req, todayIso);
            // Default expanded for active/pending requests so admins can inspect sub-items rapidly; toggleable
            const isExpanded = expandedIds[req.id] ?? !summary.isCompleted;

            const pendingConflictCount = req.items
              .filter((i) => i.status === BorrowItemStatus.PENDING)
              .filter(
                (i) =>
                  checkEquipmentQueueConflict(
                    equipment,
                    requests,
                    i.equipmentId,
                    req.borrowDate,
                    req.dueDate,
                    i.id
                  ).hasConflict
              ).length;

            const approvedConflictCount = req.items
              .filter((i) => i.status === BorrowItemStatus.APPROVED)
              .filter(
                (i) =>
                  checkEquipmentQueueConflict(
                    equipment,
                    requests,
                    i.equipmentId,
                    req.borrowDate,
                    req.dueDate,
                    i.id
                  ).hasConflict
              ).length;

            return (
              <article
                key={req.id}
                className={`rounded-2xl border p-4 sm:p-5 space-y-4 transition-colors ${
                  summary.hasOverdue
                    ? 'bg-rose-50/35 border-rose-200'
                    : summary.pending > 0
                      ? 'bg-white border-sky-200'
                      : summary.approved > 0
                        ? 'bg-indigo-50/25 border-indigo-200'
                        : 'bg-white border-slate-200'
                }`}
              >
                {/* Top Request Summary Row */}
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-2 min-w-0 flex-1">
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
                        overdue={summary.hasOverdue}
                      />
                    </div>

                    {/* Prominent Borrower Name & Department */}
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 pt-0.5">
                      <span className="text-base sm:text-lg font-bold text-slate-900">
                        {req.borrowerName}
                      </span>
                      <span className="text-xs sm:text-sm font-medium text-slate-500">
                        ({req.department})
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-1.5 text-xs text-slate-600">
                      <div className="inline-flex items-center gap-1.5 tabular-nums">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                        <span>{req.phone}</span>
                      </div>
                      <div className="inline-flex items-center gap-1.5 min-w-0 sm:col-span-1 lg:col-span-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                        <span className="truncate">{req.usageLocation}</span>
                      </div>
                      <div className="inline-flex items-center gap-1.5 tabular-nums sm:col-span-2 lg:col-span-3">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                        <span>
                          ขอยืม {formatThaiDate(req.borrowDate)} · กำหนดคืน{' '}
                          <strong className={summary.hasOverdue ? 'text-rose-700' : 'text-slate-800'}>
                            {formatThaiDate(req.dueDate)}
                          </strong>
                          {summary.approvedDate && ` · อนุมัติ ${formatThaiDate(summary.approvedDate)}`}
                          {summary.dispatchedDate &&
                            ` · รับของ ${formatThaiDate(summary.dispatchedDate)}`}
                          {summary.returnedDate && ` · คืนจริง ${formatThaiDate(summary.returnedDate)}`}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-500">
                      <span className="font-medium text-slate-700">วัตถุประสงค์:</span>{' '}
                      {req.purpose}
                    </p>

                    {!isExpanded && req.items.length > 0 && (
                      <div className="text-xs text-slate-700 bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-1.5 truncate">
                        <span className="font-semibold text-slate-500">อุปกรณ์: </span>
                        {req.items
                          .map((i) => `${i.equipmentName} (รหัส ${i.equipmentCode})`)
                          .join(', ')}
                      </div>
                    )}
                  </div>

                  {/* Request-Level Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {summary.pending > 0 && (
                      <>
                        <button
                          type="button"
                          disabled={
                            pendingConflictCount > 0 ||
                            busyActionKey === `approve-req-${req.id}`
                          }
                          title={
                            pendingConflictCount > 0
                              ? 'มีอุปกรณ์บางรายการไม่ว่างหรือคิวซ้อน กรุณาอนุมัติแยกเป็นรายชิ้น'
                              : 'อนุมัติรายการที่รอทั้งหมดในใบนี้'
                          }
                          onClick={() => onApproveEntireRequest(req)}
                          className="h-9 px-3.5 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] disabled:opacity-55 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          {busyActionKey === `approve-req-${req.id}` ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                              กำลังอนุมัติ...
                            </>
                          ) : (
                            <>
                              <CheckCheck className="w-4 h-4" aria-hidden="true" />
                              อนุมัติทั้งใบ ({summary.pending})
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestRejectEntire(req)}
                          className="h-9 px-3 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-xs font-semibold text-rose-700 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                          ไม่อนุมัติทั้งใบ
                        </button>
                      </>
                    )}

                    {summary.approved > 0 && (
                      <button
                        type="button"
                        disabled={
                          approvedConflictCount > 0 ||
                          busyActionKey === `dispatch-req-${req.id}`
                        }
                        title={
                          approvedConflictCount > 0
                            ? 'มีอุปกรณ์บางรายการไม่ว่างในคลัง กรุณาจ่ายของแยกเป็นรายชิ้น'
                            : 'ยืนยันจ่ายของทั้งหมดที่อนุมัติแล้ว'
                        }
                        onClick={() => onDispatchEntireRequest(req)}
                        className="h-9 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-55 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        {busyActionKey === `dispatch-req-${req.id}` ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                            กำลังบันทึก...
                          </>
                        ) : (
                          <>
                            <PackageCheck className="w-4 h-4" aria-hidden="true" />
                            จ่ายของแล้วทั้งใบ ({summary.approved})
                          </>
                        )}
                      </button>
                    )}

                    {onPrintSlip && (
                      <button
                        type="button"
                        onClick={() => onPrintSlip(req)}
                        aria-label={`พิมพ์ใบยืม ${req.requestCode}`}
                        className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-[#EFFAF7] hover:border-[#B5E5DA] hover:text-[#0D7A6E] text-xs font-semibold text-slate-600 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                        พิมพ์ใบยืม
                      </button>
                    )}
                  </div>
                </div>

                {/* Expandable Sub-Items Table/List */}
                <div className="pt-2.5 border-t border-slate-200/70">
                  <button
                    type="button"
                    onClick={() => toggleExpand(req.id)}
                    aria-expanded={isExpanded}
                    className="w-full flex items-center justify-between gap-2 text-xs font-semibold text-[#0D7A6E] hover:text-[#0A6359] py-1"
                  >
                    <span>
                      {isExpanded
                        ? `ซ่อนรายการอุปกรณ์ย่อย (${summary.total} ชิ้น)`
                        : `ดูและจัดการอุปกรณ์รายชิ้น (${summary.total} ชิ้น)`}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="mt-3 space-y-2.5">
                      {req.items.map((item, idx) => {
                        const itemOverdue = isItemOverdue(req.dueDate, item.status, todayIso);
                        const needsConflictCheck =
                          item.status === BorrowItemStatus.PENDING ||
                          item.status === BorrowItemStatus.APPROVED;
                        const conflict = needsConflictCheck
                          ? checkEquipmentQueueConflict(
                              equipment,
                              requests,
                              item.equipmentId,
                              req.borrowDate,
                              req.dueDate,
                              item.id
                            )
                          : { hasConflict: false };

                        return (
                          <div
                            key={item.id}
                            className={`p-3.5 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                              conflict.hasConflict
                                ? 'bg-rose-50/50 border-rose-200'
                                : 'bg-slate-50/70 border-slate-200/90'
                            }`}
                          >
                            <div className="flex items-start gap-3 min-w-0 flex-1">
                              <span className="text-xs font-bold text-slate-400 tabular-nums pt-1 w-4 shrink-0">
                                {idx + 1}.
                              </span>
                              <EquipmentIcon category={item.equipmentCategory} size="sm" />
                              <div className="min-w-0 space-y-1 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-semibold text-slate-900">
                                    {item.equipmentName}{' '}
                                    <span className="font-mono text-xs font-normal text-slate-500 tabular-nums">
                                      (รหัส {item.equipmentCode})
                                    </span>
                                  </span>
                                  <BorrowItemStatusLabel
                                    status={item.status}
                                    overdue={itemOverdue}
                                  />
                                </div>

                                {conflict.hasConflict && conflict.reason && (
                                  <div className="inline-flex items-start gap-1.5 text-[11px] font-medium text-rose-700 bg-white px-2.5 py-1 rounded-lg border border-rose-200">
                                    <AlertTriangle
                                      className="w-3.5 h-3.5 shrink-0 mt-0.5"
                                      aria-hidden="true"
                                    />
                                    <span>{conflict.reason}</span>
                                  </div>
                                )}

                                {item.status === BorrowItemStatus.REJECTED && item.rejectReason && (
                                  <div className="text-xs text-rose-700">
                                    เหตุผลไม่อนุมัติ: {item.rejectReason}
                                  </div>
                                )}

                                {item.status === BorrowItemStatus.RETURNED && (
                                  <div className="text-xs text-emerald-800 tabular-nums">
                                    คืนจริงเมื่อ {formatThaiDate(item.returnedDate)} · สภาพ:{' '}
                                    <strong>{item.returnCondition ?? '-'}</strong>
                                    {item.returnNote ? ` · ${item.returnNote}` : ''}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Item-Level 4-Step Action Buttons */}
                            <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
                              {item.status === BorrowItemStatus.PENDING && (
                                <>
                                  <button
                                    type="button"
                                    disabled={
                                      conflict.hasConflict ||
                                      busyActionKey === `approve-item-${item.id}`
                                    }
                                    onClick={() => onApproveItem(req, item)}
                                    className="h-8 px-3 rounded-lg bg-[#0D7A6E] hover:bg-[#0A6359] disabled:opacity-55 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                                  >
                                    {busyActionKey === `approve-item-${item.id}` ? (
                                      <>
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                                        กำลังอนุมัติ...
                                      </>
                                    ) : (
                                      <>
                                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                        อนุมัติ
                                      </>
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onRequestRejectItem(req, item)}
                                    className="h-8 px-2.5 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-xs font-semibold text-rose-700 inline-flex items-center gap-1 transition-colors"
                                  >
                                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                                    ไม่อนุมัติ
                                  </button>
                                </>
                              )}

                              {item.status === BorrowItemStatus.APPROVED && (
                                <button
                                  type="button"
                                  disabled={
                                    conflict.hasConflict ||
                                    busyActionKey === `dispatch-item-${item.id}`
                                  }
                                  onClick={() => onDispatchItem(req, item)}
                                  className="h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-55 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                                >
                                  {busyActionKey === `dispatch-item-${item.id}` ? (
                                    <>
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                                      กำลังบันทึก...
                                    </>
                                  ) : (
                                    <>
                                      <PackageCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                      จ่ายของแล้ว
                                    </>
                                  )}
                                </button>
                              )}

                              {item.status === BorrowItemStatus.DISPATCHED && (
                                <button
                                  type="button"
                                  onClick={() => onRequestReturnItem(req, item)}
                                  className="h-8 px-3 rounded-lg bg-[#EFFAF7] border border-[#B5E5DA] hover:bg-[#0D7A6E] hover:text-white text-xs font-semibold text-[#0D7A6E] inline-flex items-center gap-1.5 transition-colors"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                  รับคืนของ
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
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
