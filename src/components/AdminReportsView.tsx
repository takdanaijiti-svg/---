import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Boxes,
  Calendar,
  CalendarRange,
  Check,
  Clock,
  Download,
  FileSpreadsheet,
  Loader2,
  PackageCheck,
  Phone,
  RotateCcw,
} from 'lucide-react';
import {
  BorrowItemStatus,
  BorrowRequest,
  BorrowRequestItem,
  EquipmentItem,
  EquipmentStatus,
} from '../types/equipment';
import {
  awaitingPickupReportToCsv,
  diffIsoDays,
  equipmentReportToCsv,
  formatThaiDate,
  isItemOverdue,
  outstandingLoansReportToCsv,
  periodRequestsReportToCsv,
} from '../utils/borrowLogic';
import { EquipmentIcon } from './EquipmentIcon';
import { BorrowItemStatusLabel, EquipmentStatusLabel } from './StatusBadge';

type ReportTab = 'equipment' | 'period' | 'pickup' | 'outstanding';

interface AdminReportsViewProps {
  equipment: EquipmentItem[];
  requests: BorrowRequest[];
  todayIso: string;
  busyActionKey?: string | null;
  onDispatchItem: (request: BorrowRequest, item: BorrowRequestItem) => void;
  onRequestReturnItem: (request: BorrowRequest, item: BorrowRequestItem) => void;
}

function getMonthStartIso(todayIso: string): string {
  const parts = todayIso.split('-');
  if (parts.length !== 3) return todayIso;
  return `${parts[0]}-${parts[1]}-01`;
}

function shiftIsoDays(iso: string, deltaDays: number): string {
  const ms = Date.parse(`${iso}T00:00:00Z`);
  if (Number.isNaN(ms)) return iso;
  const dt = new Date(ms + deltaDays * 86400000);
  const year = dt.getUTCFullYear();
  const month = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dt.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function downloadCsvFile(csvContent: string, filename: string) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function AdminReportsView({
  equipment,
  requests,
  todayIso,
  busyActionKey = null,
  onDispatchItem,
  onRequestReturnItem,
}: AdminReportsViewProps) {
  const [activeReport, setActiveReport] = useState<ReportTab>('equipment');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [startDate, setStartDate] = useState<string>(() => shiftIsoDays(todayIso, -30));
  const [endDate, setEndDate] = useState<string>(() => shiftIsoDays(todayIso, 30));
  const [exportState, setExportState] = useState<'idle' | 'exporting' | 'done'>('idle');

  // Report 1: Grouped equipment by category
  const equipmentByCategory = useMemo(() => {
    const groups = new Map<
      string,
      {
        category: string;
        items: EquipmentItem[];
        available: number;
        borrowed: number;
        unavailable: number;
      }
    >();

    const sorted = [...equipment].sort(
      (a, b) => a.category.localeCompare(b.category) || a.code.localeCompare(b.code)
    );

    for (const eq of sorted) {
      const existing = groups.get(eq.category) ?? {
        category: eq.category,
        items: [],
        available: 0,
        borrowed: 0,
        unavailable: 0,
      };
      existing.items.push(eq);
      if (eq.status === EquipmentStatus.AVAILABLE) existing.available += 1;
      else if (eq.status === EquipmentStatus.BORROWED) existing.borrowed += 1;
      else existing.unavailable += 1;
      groups.set(eq.category, existing);
    }

    return Array.from(groups.values());
  }, [equipment]);

  const filteredEquipment = useMemo(() => {
    if (selectedCategory === 'all') {
      return [...equipment].sort(
        (a, b) => a.category.localeCompare(b.category) || a.code.localeCompare(b.code)
      );
    }
    return equipment
      .filter((eq) => eq.category === selectedCategory)
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [equipment, selectedCategory]);

  // Report 2: Period requests
  const periodRequests = useMemo(() => {
    return requests.filter((req) => {
      const targetDate = req.borrowDate || req.createdAt || '';
      if (!targetDate) return true;
      if (startDate && targetDate < startDate) return false;
      if (endDate && targetDate > endDate) return false;
      return true;
    });
  }, [requests, startDate, endDate]);

  const periodStats = useMemo(() => {
    let totalItems = 0;
    let pendingItems = 0;
    let approvedOrBorrowedItems = 0;
    let returnedItems = 0;
    let rejectedItems = 0;

    for (const req of periodRequests) {
      for (const item of req.items) {
        totalItems += 1;
        if (item.status === BorrowItemStatus.PENDING) pendingItems += 1;
        else if (
          item.status === BorrowItemStatus.APPROVED ||
          item.status === BorrowItemStatus.DISPATCHED
        ) {
          approvedOrBorrowedItems += 1;
        } else if (item.status === BorrowItemStatus.RETURNED) {
          returnedItems += 1;
        } else if (item.status === BorrowItemStatus.REJECTED) {
          rejectedItems += 1;
        }
      }
    }

    return {
      totalRequests: periodRequests.length,
      totalItems,
      pendingItems,
      approvedTotal: approvedOrBorrowedItems + returnedItems,
      returnedItems,
      rejectedItems,
    };
  }, [periodRequests]);

  // Report 3: Awaiting pickup (APPROVED)
  const awaitingPickupRows = useMemo(() => {
    const rows: { request: BorrowRequest; item: BorrowRequestItem }[] = [];
    for (const req of requests) {
      for (const item of req.items) {
        if (item.status === BorrowItemStatus.APPROVED) {
          rows.push({ request: req, item });
        }
      }
    }
    return rows.sort((a, b) => a.request.borrowDate.localeCompare(b.request.borrowDate));
  }, [requests]);

  // Report 4: Outstanding loans (DISPATCHED)
  const outstandingRows = useMemo(() => {
    const rows: {
      request: BorrowRequest;
      item: BorrowRequestItem;
      overdue: boolean;
      daysDiff: number | null;
    }[] = [];

    for (const req of requests) {
      for (const item of req.items) {
        if (item.status === BorrowItemStatus.DISPATCHED) {
          const overdue = isItemOverdue(req.dueDate, item.status, todayIso);
          const daysDiff = diffIsoDays(req.dueDate, todayIso);
          rows.push({ request: req, item, overdue, daysDiff });
        }
      }
    }

    return rows.sort((a, b) => {
      if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
      return (a.daysDiff ?? 999) - (b.daysDiff ?? 999);
    });
  }, [requests, todayIso]);

  const overdueCount = outstandingRows.filter((row) => row.overdue).length;

  const reportTabs: {
    id: ReportTab;
    number: string;
    title: string;
    subtitle: string;
    count: number;
    accent?: 'rose' | 'indigo' | 'teal';
    icon: React.ReactNode;
  }[] = [
    {
      id: 'equipment',
      number: 'รายงาน 1',
      title: 'รายงานอุปกรณ์ทั้งหมด',
      subtitle: 'แยกตามหมวดหมู่ จำนวน และสเปก',
      count: equipment.length,
      accent: 'teal',
      icon: <Boxes className="w-4 h-4" aria-hidden="true" />,
    },
    {
      id: 'period',
      number: 'รายงาน 2',
      title: 'รายงานคำขอยืมตามช่วงเวลา',
      subtitle: 'ยอดขอใช้ อนุมัติ ไม่อนุมัติพร้อมเหตุผล',
      count: periodRequests.length,
      accent: 'teal',
      icon: <CalendarRange className="w-4 h-4" aria-hidden="true" />,
    },
    {
      id: 'pickup',
      number: 'รายงาน 3',
      title: 'รายงานรอรับของ',
      subtitle: 'อนุมัติแล้ว แต่ยังไม่จ่ายของ',
      count: awaitingPickupRows.length,
      accent: 'indigo',
      icon: <Clock className="w-4 h-4" aria-hidden="true" />,
    },
    {
      id: 'outstanding',
      number: 'รายงาน 4',
      title: 'รายงานยังไม่คืน / คืนล่าช้า',
      subtitle: 'จ่ายของแล้ว ยังไม่คืน / คืนล่าช้า',
      count: outstandingRows.length,
      accent: overdueCount > 0 ? 'rose' : 'teal',
      icon: <AlertTriangle className="w-4 h-4" aria-hidden="true" />,
    },
  ];

  const handleExportCurrentCsv = () => {
    if (exportState === 'exporting') return;
    setExportState('exporting');
    window.setTimeout(() => {
      if (activeReport === 'equipment') {
        downloadCsvFile(
          equipmentReportToCsv(filteredEquipment),
          `av-report-1-equipment-${todayIso}.csv`
        );
      } else if (activeReport === 'period') {
        downloadCsvFile(
          periodRequestsReportToCsv(periodRequests),
          `av-report-2-requests-${startDate || 'all'}-to-${endDate || 'all'}.csv`
        );
      } else if (activeReport === 'pickup') {
        downloadCsvFile(
          awaitingPickupReportToCsv(requests),
          `av-report-3-awaiting-pickup-${todayIso}.csv`
        );
      } else {
        downloadCsvFile(
          outstandingLoansReportToCsv(requests, todayIso),
          `av-report-4-outstanding-loans-${todayIso}.csv`
        );
      }
      setExportState('done');
      window.setTimeout(() => setExportState('idle'), 1600);
    }, 220);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D7A6E] mb-1">
            <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
            ศูนย์รายงานสำหรับผู้ดูแลระบบ
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            รายงานสรุปข้อมูล (4 รูปแบบ)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            ตรวจสอบคลังอุปกรณ์ สถิติคำขอยืมตามช่วงเวลา รายการรอรับของ และรายการยังไม่คืน / คืนล่าช้า พร้อมส่งออก CSV
          </p>
        </div>

        <button
          type="button"
          disabled={exportState === 'exporting'}
          onClick={handleExportCurrentCsv}
          className="h-10 px-4 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] disabled:opacity-75 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors shrink-0"
        >
          {exportState === 'exporting' ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              กำลังส่งออก...
            </>
          ) : exportState === 'done' ? (
            <>
              <Check className="w-4 h-4" aria-hidden="true" />
              ดาวน์โหลด CSV แล้ว
            </>
          ) : (
            <>
              <Download className="w-4 h-4" aria-hidden="true" />
              ส่งออกรายงานนี้ (CSV)
            </>
          )}
        </button>
      </div>

      {/* 4 Report Selector Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" role="tablist" aria-label="เลือกรูปแบบรายงาน">
        {reportTabs.map((tab) => {
          const isActive = activeReport === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveReport(tab.id)}
              className={`text-left p-4 rounded-2xl border transition-all ${
                isActive
                  ? 'bg-[#EFFAF7] border-[#0D7A6E] shadow-xs ring-1 ring-[#0D7A6E]/20'
                  : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] font-bold ${
                    isActive ? 'text-[#0D7A6E]' : 'text-slate-500'
                  }`}
                >
                  {tab.icon}
                  {tab.number}
                </span>
                <span
                  className={`min-w-[24px] h-5 px-1.5 rounded-md text-[11px] font-bold inline-flex items-center justify-center tabular-nums ${
                    tab.accent === 'rose'
                      ? 'bg-rose-100 text-rose-700'
                      : tab.accent === 'indigo' && tab.count > 0
                        ? 'bg-indigo-100 text-indigo-700'
                        : isActive
                          ? 'bg-[#0D7A6E] text-white'
                          : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {tab.count}
                </span>
              </div>
              <div className="text-sm font-bold text-slate-900 leading-snug">{tab.title}</div>
              <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">{tab.subtitle}</div>
            </button>
          );
        })}
      </div>

      {/* REPORT 1: All Equipment by Category */}
      {activeReport === 'equipment' && (
        <section className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {equipmentByCategory.map((group) => {
              const selected = selectedCategory === group.category;
              return (
                <button
                  key={group.category}
                  type="button"
                  onClick={() =>
                    setSelectedCategory((prev) =>
                      prev === group.category ? 'all' : group.category
                    )
                  }
                  className={`text-left p-4 rounded-2xl border transition-colors ${
                    selected
                      ? 'bg-[#EFFAF7] border-[#0D7A6E]'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <EquipmentIcon category={group.category} size="sm" />
                      <span className="text-sm font-bold text-slate-900 truncate">
                        {group.category}
                      </span>
                    </div>
                    <span className="text-base font-bold text-slate-900 tabular-nums shrink-0">
                      {group.items.length} ชิ้น
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums">
                    <span className="text-emerald-700 font-medium">ว่าง {group.available}</span>
                    <span className="text-sky-700 font-medium">ถูกยืม {group.borrowed}</span>
                    <span className="text-amber-700 font-medium">
                      ซ่อม/ชำรุด {group.unavailable}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  รายละเอียดอุปกรณ์โสตทัศนศึกษา
                  {selectedCategory !== 'all' ? ` · หมวดหมู่: ${selectedCategory}` : ' (ทุกหมวดหมู่)'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  แสดงทั้งหมด {filteredEquipment.length} รายการ (คลิกการ์ดหมวดหมู่ด้านบนเพื่อกรองเฉพาะหมวด)
                </p>
              </div>
              {selectedCategory !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className="text-xs font-semibold text-[#0D7A6E] hover:underline"
                >
                  แสดงทุกหมวดหมู่
                </button>
              )}
            </div>

            {filteredEquipment.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                ไม่พบรายการอุปกรณ์ในหมวดหมู่นี้
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      <th className="py-3 px-4">หมวดหมู่</th>
                      <th className="py-3 px-4">รหัส / ชื่ออุปกรณ์</th>
                      <th className="py-3 px-4">สเปกคร่าวๆ / อุปกรณ์ประกอบ</th>
                      <th className="py-3 px-4">สถานที่เก็บ</th>
                      <th className="py-3 px-4">สถานะ</th>
                      <th className="py-3 px-4 text-right">ยืมสะสม</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                    {filteredEquipment.map((eq) => (
                      <tr key={eq.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                          {eq.category}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">
                            {eq.name}{' '}
                            <span className="font-mono text-xs font-normal text-slate-500 tabular-nums">
                              (รหัส {eq.code})
                            </span>
                          </div>
                          {eq.serialNumber && (
                            <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                              S/N: {eq.serialNumber}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 max-w-xs">
                          <div>{eq.description || '-'}</div>
                          {eq.accessories && (
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              อุปกรณ์ประกอบ: {eq.accessories}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {eq.location}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <EquipmentStatusLabel status={eq.status} />
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-slate-800 tabular-nums whitespace-nowrap">
                          {eq.borrowCount ?? 0} ครั้ง
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}

      {/* REPORT 2: Requests by Date Range */}
      {activeReport === 'period' && (
        <section className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 max-w-xl">
                <div>
                  <label
                    htmlFor="report-start-date"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    วันที่เริ่มต้น (วันที่ขอยืม)
                  </label>
                  <input
                    id="report-start-date"
                    type="date"
                    autoComplete="off"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 tabular-nums focus:outline-none focus:border-[#0D7A6E]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="report-end-date"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    วันที่สิ้นสุด
                  </label>
                  <input
                    id="report-end-date"
                    type="date"
                    autoComplete="off"
                    min={startDate || undefined}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 tabular-nums focus:outline-none focus:border-[#0D7A6E]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setStartDate(getMonthStartIso(todayIso));
                    setEndDate(shiftIsoDays(todayIso, 30));
                  }}
                  className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700"
                >
                  เดือนนี้
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStartDate(shiftIsoDays(todayIso, -30));
                    setEndDate(shiftIsoDays(todayIso, 30));
                  }}
                  className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700"
                >
                  ± 30 วัน
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                  }}
                  className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700"
                >
                  ทุกช่วงเวลา
                </button>
              </div>
            </div>

            {/* Period KPI Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="text-[11px] font-medium text-slate-500">ใบคำขอทั้งหมด</div>
                <div className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                  {periodStats.totalRequests}{' '}
                  <span className="text-xs font-normal text-slate-500">
                    ({periodStats.totalItems} ชิ้น)
                  </span>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/70">
                <div className="text-[11px] font-medium text-emerald-700">อนุมัติแล้ว (สะสม)</div>
                <div className="text-xl font-bold text-emerald-800 tabular-nums mt-0.5">
                  {periodStats.approvedTotal} ชิ้น
                </div>
              </div>
              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/70">
                <div className="text-[11px] font-medium text-amber-700">รออนุมัติ</div>
                <div className="text-xl font-bold text-amber-800 tabular-nums mt-0.5">
                  {periodStats.pendingItems} ชิ้น
                </div>
              </div>
              <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200/70">
                <div className="text-[11px] font-medium text-rose-700">ไม่อนุมัติ</div>
                <div className="text-xl font-bold text-rose-700 tabular-nums mt-0.5">
                  {periodStats.rejectedItems} ชิ้น
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            {periodRequests.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                ไม่พบคำขอยืมในช่วงวันที่ที่เลือก
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      <th className="py-3 px-4">เลขที่ใบคำขอ</th>
                      <th className="py-3 px-4">ผู้ยืม / หน่วยงาน</th>
                      <th className="py-3 px-4">อุปกรณ์</th>
                      <th className="py-3 px-4">วันที่ขอยืม–กำหนดคืน</th>
                      <th className="py-3 px-4">สถานะ</th>
                      <th className="py-3 px-4">เหตุผลไม่อนุมัติ / หมายเหตุ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                    {periodRequests.flatMap((req) =>
                      req.items.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap tabular-nums">
                            {req.requestCode}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-900">{req.borrowerName}</div>
                            <div className="text-[11px] text-slate-500">{req.department}</div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-medium text-slate-900">
                              {item.equipmentName}{' '}
                              <span className="font-mono text-xs font-normal text-slate-500">
                                (รหัส {item.equipmentCode})
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap tabular-nums">
                            {formatThaiDate(req.borrowDate)} – {formatThaiDate(req.dueDate)}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <BorrowItemStatusLabel
                              status={item.status}
                              overdue={isItemOverdue(req.dueDate, item.status, todayIso)}
                            />
                          </td>
                          <td className="py-3 px-4 text-xs max-w-xs">
                            {item.rejectReason ? (
                              <span className="text-rose-700 font-medium">
                                ไม่อนุมัติ: {item.rejectReason}
                              </span>
                            ) : item.returnNote ? (
                              <span className="text-slate-600">{item.returnNote}</span>
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}

      {/* REPORT 3: Awaiting Pickup */}
      {activeReport === 'pickup' && (
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                รายงานอุปกรณ์ที่อนุมัติแล้ว · รอผู้ยืมมารับของ ({awaitingPickupRows.length} ชิ้น)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                รายการที่ผ่านการอนุมัติแล้วแต่ยังไม่ได้กดยืนยัน &ldquo;จ่ายของแล้ว&rdquo;
              </p>
            </div>
          </div>

          {awaitingPickupRows.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              ไม่มีอุปกรณ์ที่รอรับของในขณะนี้
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <th className="py-3 px-4">เลขที่ใบคำขอ</th>
                    <th className="py-3 px-4">อุปกรณ์</th>
                    <th className="py-3 px-4">ผู้ยืม / เบอร์โทร</th>
                    <th className="py-3 px-4">วันที่ขอยืม / อนุมัติ</th>
                    <th className="py-3 px-4">กำหนดคืน</th>
                    <th className="py-3 px-4 text-right">ดำเนินการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                  {awaitingPickupRows.map(({ request, item }) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap tabular-nums">
                        {request.requestCode}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">
                          {item.equipmentName}{' '}
                          <span className="font-mono text-xs font-normal text-slate-500">
                            (รหัส {item.equipmentCode})
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          เก็บที่ {item.equipmentLocation}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{request.borrowerName}</div>
                        <div className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                          <Phone className="w-3 h-3" aria-hidden="true" />
                          {request.phone} · {request.department}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        <div>ยืม: {formatThaiDate(request.borrowDate)}</div>
                        <div className="text-indigo-700">
                          อนุมัติ: {formatThaiDate(item.approvedDate ?? request.approvedDate)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-slate-800 tabular-nums whitespace-nowrap">
                        {formatThaiDate(request.dueDate)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={busyActionKey === `dispatch-item-${item.id}`}
                          onClick={() => onDispatchItem(request, item)}
                          className="h-8 px-3 rounded-lg bg-[#0D7A6E] hover:bg-[#0A6359] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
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
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* REPORT 4: Outstanding Loans (with Overdue Highlight) */}
      {activeReport === 'outstanding' && (
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                รายงานอุปกรณ์ที่ยังไม่คืน / คืนล่าช้า ({outstandingRows.length} ชิ้น)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                รายการที่จ่ายของไปแล้วและยังไม่ได้รับคืน (ไฮไลต์สีแดงสำหรับรายการที่คืนล่าช้า / เกินกำหนดคืน)
              </p>
            </div>
            {overdueCount > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-100 text-rose-700 text-xs font-bold tabular-nums">
                <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                คืนล่าช้า / เกินกำหนด {overdueCount} ชิ้น
              </span>
            )}
          </div>

          {outstandingRows.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              ไม่มีอุปกรณ์ที่ยังไม่คืนในขณะนี้
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <th className="py-3 px-4">เลขที่ใบคำขอ</th>
                    <th className="py-3 px-4">อุปกรณ์</th>
                    <th className="py-3 px-4">ผู้ยืม / ติดต่อ</th>
                    <th className="py-3 px-4">วันที่รับของ (จ่ายของ)</th>
                    <th className="py-3 px-4">กำหนดคืน / สถานะ</th>
                    <th className="py-3 px-4 text-right">ดำเนินการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                  {outstandingRows.map(({ request, item, overdue, daysDiff }) => (
                    <tr
                      key={item.id}
                      className={overdue ? 'bg-rose-50/70 hover:bg-rose-50' : 'hover:bg-slate-50/70'}
                    >
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap tabular-nums">
                        {request.requestCode}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">
                          {item.equipmentName}{' '}
                          <span className="font-mono text-xs font-normal text-slate-500">
                            (รหัส {item.equipmentCode})
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {request.usageLocation}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{request.borrowerName}</div>
                        <div className="text-[11px] text-slate-600 inline-flex items-center gap-1">
                          <Phone className="w-3 h-3" aria-hidden="true" />
                          {request.phone} · {request.department}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                          {formatThaiDate(item.dispatchedDate ?? request.dispatchedDate)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs tabular-nums whitespace-nowrap">
                        <div className={overdue ? 'font-bold text-rose-700' : 'font-medium text-slate-800'}>
                          {formatThaiDate(request.dueDate)}
                        </div>
                        {overdue && daysDiff !== null ? (
                          <span className="inline-flex items-center gap-1 mt-0.5 px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 text-[11px] font-bold">
                            เกินกำหนด {Math.abs(daysDiff)} วัน
                          </span>
                        ) : daysDiff === 0 ? (
                          <span className="inline-flex items-center mt-0.5 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[11px] font-semibold">
                            ครบกำหนดวันนี้
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-500">
                            เหลือ {daysDiff ?? '-'} วัน
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onRequestReturnItem(request, item)}
                          className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                            overdue
                              ? 'bg-rose-600 hover:bg-rose-700 text-white'
                              : 'border border-slate-200 bg-white hover:border-[#0D7A6E] hover:text-[#0D7A6E] text-slate-700'
                          }`}
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          รับคืนของ
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
