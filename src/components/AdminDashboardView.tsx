import React from 'react';
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileSpreadsheet,
  Loader2,
  MapPin,
  Package,
  PackageCheck,
  Phone,
  RotateCcw,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  BorrowItemStatus,
  BorrowRequest,
  BorrowRequestItem,
  EquipmentItem,
} from '../types/equipment';
import {
  computeAdminStats,
  computeDashboardAnalytics,
  formatThaiDate,
  getRequestSummary,
  isItemOverdue,
} from '../utils/borrowLogic';
import { EquipmentIcon } from './EquipmentIcon';
import { BorrowItemStatusLabel, BorrowRequestStatusBadge } from './StatusBadge';

interface AdminDashboardViewProps {
  equipment: EquipmentItem[];
  requests: BorrowRequest[];
  todayIso: string;
  busyActionKey?: string | null;
  onApproveEntireRequest: (request: BorrowRequest) => void;
  onRequestRejectEntire: (request: BorrowRequest) => void;
  onDispatchItem: (request: BorrowRequest, item: BorrowRequestItem) => void;
  onRequestReturnItem: (request: BorrowRequest, item: BorrowRequestItem) => void;
  onGoRequests: () => void;
  onGoInventory: () => void;
  onGoReports: () => void;
}

export function AdminDashboardView({
  equipment,
  requests,
  todayIso,
  busyActionKey = null,
  onApproveEntireRequest,
  onRequestRejectEntire,
  onDispatchItem,
  onRequestReturnItem,
  onGoRequests,
  onGoInventory,
  onGoReports,
}: AdminDashboardViewProps) {
  const stats = computeAdminStats(equipment, requests, todayIso);
  const analytics = computeDashboardAnalytics(equipment, requests, todayIso, 2);

  const pendingRequests = requests.filter(
    (req) => getRequestSummary(req, todayIso).pending > 0
  );

  const awaitingPickupRows: { request: BorrowRequest; item: BorrowRequestItem }[] = [];
  const activeLoanRows: { request: BorrowRequest; item: BorrowRequestItem }[] = [];

  for (const req of requests) {
    for (const item of req.items) {
      if (item.status === BorrowItemStatus.APPROVED) {
        awaitingPickupRows.push({ request: req, item });
      } else if (item.status === BorrowItemStatus.DISPATCHED) {
        activeLoanRows.push({ request: req, item });
      }
    }
  }

  const maxBorrowCount = Math.max(
    1,
    ...analytics.topBorrowed.map((item) => item.borrowCount ?? 0)
  );
  const alertTotalCount = stats.overdueLoans + stats.maintenanceEquipment;

  return (
    <div className="space-y-7">
      {/* Page Title & Primary CTA Hierarchy */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0D7A6E]">
            งานโสตทัศนศึกษา · ภาพรวมและสถิติการให้บริการ
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
            ภาพรวมระบบยืม-คืนอุปกรณ์
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onGoReports}
            className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#0D7A6E]" aria-hidden="true" />
            รายงาน 4 รูปแบบ
          </button>
          <button
            type="button"
            onClick={onGoInventory}
            className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
          >
            คลังอุปกรณ์
          </button>
          <button
            type="button"
            onClick={onGoRequests}
            className="h-10 px-4 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <ClipboardList className="w-4 h-4" aria-hidden="true" />
            <span>จัดการคำขอยืม-คืน</span>
            {stats.pendingRequests + stats.awaitingPickupCount > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-md bg-white/20 text-white text-[11px] font-bold inline-flex items-center justify-center tabular-nums">
                {stats.pendingRequests + stats.awaitingPickupCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* 4 Semantic Color-Grouped KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-1.5">
          <span className="text-xs font-medium text-slate-500">อุปกรณ์ทั้งหมด</span>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
            {stats.totalEquipment}
          </div>
          <span className="text-xs text-slate-400">รายการในคลัง</span>
        </div>

        <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 sm:p-5 space-y-1.5">
          <span className="text-xs font-semibold text-emerald-800">พร้อมให้ยืม (ว่าง)</span>
          <div className="text-2xl sm:text-3xl font-bold text-emerald-700 tabular-nums">
            {stats.availableEquipment}
          </div>
          <span className="text-xs text-emerald-700/80 tabular-nums">
            {analytics.statusBreakdown.available.percent}% พร้อมเบิกใช้งาน
          </span>
        </div>

        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 sm:p-5 space-y-1.5">
          <span className="text-xs font-semibold text-amber-800">รออนุมัติ / รอรับของ</span>
          <div className="text-2xl sm:text-3xl font-bold text-amber-700 tabular-nums">
            {stats.pendingRequests + stats.awaitingPickupCount}
          </div>
          <span className="text-xs text-amber-800/80 tabular-nums">
            รอ {stats.pendingRequests} ใบ · รอรับ {stats.awaitingPickupCount} ชิ้น
          </span>
        </div>

        <div
          className={`border rounded-2xl p-4 sm:p-5 space-y-1.5 ${
            alertTotalCount > 0
              ? 'bg-rose-50/70 border-rose-200'
              : 'bg-white border-slate-200'
          }`}
        >
          <span
            className={`text-xs font-semibold ${
              alertTotalCount > 0 ? 'text-rose-800' : 'text-slate-500'
            }`}
          >
            เกินกำหนด / ชำรุด
          </span>
          <div
            className={`text-2xl sm:text-3xl font-bold tabular-nums ${
              alertTotalCount > 0 ? 'text-rose-700' : 'text-slate-900'
            }`}
          >
            {alertTotalCount}
          </div>
          <span
            className={`text-xs tabular-nums ${
              alertTotalCount > 0 ? 'text-rose-700/80' : 'text-slate-400'
            }`}
          >
            เกินกำหนด {stats.overdueLoans} · ชำรุด/ซ่อม {stats.maintenanceEquipment}
          </span>
        </div>
      </div>

      {/* Statistics Dashboard Section */}
      <section aria-label="สถิติและการแจ้งเตือนอุปกรณ์" className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Equipment Status Proportion Card */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-5">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#EFFAF7] text-[#0D7A6E] flex items-center justify-center">
              <BarChart3 className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                สัดส่วนสถานะอุปกรณ์ในคลัง
              </h2>
              <p className="text-xs text-slate-500">
                ภาพรวมความพร้อมใช้งานจากทั้งหมด {analytics.statusBreakdown.total} รายการ
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div
              className="w-full h-3.5 rounded-full bg-slate-100 overflow-hidden"
              role="img"
              aria-label={`ว่าง ${analytics.statusBreakdown.available.percent}% กำลังถูกยืม ${analytics.statusBreakdown.borrowed.percent}% ซ่อมบำรุงหรือชำรุด ${analytics.statusBreakdown.unavailable.percent}%`}
            >
              <svg
                viewBox="0 0 100 10"
                preserveAspectRatio="none"
                className="w-full h-full block"
                aria-hidden="true"
              >
                {analytics.statusBreakdown.available.percent > 0 && (
                  <rect
                    x={0}
                    y={0}
                    width={analytics.statusBreakdown.available.percent}
                    height={10}
                    className="fill-emerald-500"
                  />
                )}
                {analytics.statusBreakdown.borrowed.percent > 0 && (
                  <rect
                    x={analytics.statusBreakdown.available.percent}
                    y={0}
                    width={analytics.statusBreakdown.borrowed.percent}
                    height={10}
                    className="fill-amber-500"
                  />
                )}
                {analytics.statusBreakdown.unavailable.percent > 0 && (
                  <rect
                    x={
                      analytics.statusBreakdown.available.percent +
                      analytics.statusBreakdown.borrowed.percent
                    }
                    y={0}
                    width={analytics.statusBreakdown.unavailable.percent}
                    height={10}
                    className="fill-rose-500"
                  />
                )}
              </svg>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
                <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
                  <span>ว่าง</span>
                </div>
                <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-lg font-bold text-emerald-700">
                    {analytics.statusBreakdown.available.count}
                  </span>
                  <span className="text-xs text-emerald-700/80">
                    ({analytics.statusBreakdown.available.percent}%)
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/80">
                <div className="flex items-center gap-1.5 text-xs font-medium text-amber-800">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" aria-hidden="true" />
                  <span>ถูกยืม</span>
                </div>
                <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-lg font-bold text-amber-700">
                    {analytics.statusBreakdown.borrowed.count}
                  </span>
                  <span className="text-xs text-amber-700/80">
                    ({analytics.statusBreakdown.borrowed.percent}%)
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200/80">
                <div className="flex items-center gap-1.5 text-xs font-medium text-rose-800">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" aria-hidden="true" />
                  <span>ชำรุด/ซ่อม</span>
                </div>
                <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-lg font-bold text-rose-700">
                    {analytics.statusBreakdown.unavailable.count}
                  </span>
                  <span className="text-xs text-rose-700/80">
                    ({analytics.statusBreakdown.unavailable.percent}%)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Due Soon & Overdue Alerts Card */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span
                className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                  analytics.dueAlerts.some((a) => a.severity === 'overdue')
                    ? 'bg-rose-50 text-rose-600'
                    : 'bg-amber-50 text-amber-600'
                }`}
              >
                <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  แจ้งเตือนใกล้ครบกำหนด / เกินกำหนด
                </h2>
                <p className="text-xs text-slate-500">
                  ติดตามอุปกรณ์ที่ยังไม่คืนและใกล้ครบกำหนดภายใน 2 วัน
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-slate-500 tabular-nums">
              {analytics.dueAlerts.length} ชิ้น
            </span>
          </div>

          {analytics.dueAlerts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-6 px-4 rounded-xl bg-emerald-50/50 border border-emerald-100 text-center gap-1.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" aria-hidden="true" />
              <p className="text-xs font-semibold text-emerald-800">
                ไม่มีอุปกรณ์ที่ใกล้ถึงกำหนดหรือเกินกำหนดคืน
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-0.5">
              {analytics.dueAlerts.map(({ request, item, severity, daysDiff }) => {
                const isOver = severity === 'overdue';
                const badgeText = isOver
                  ? `เกินกำหนด ${Math.abs(daysDiff)} วัน`
                  : daysDiff === 0
                    ? 'ครบกำหนดวันนี้'
                    : `เหลือ ${daysDiff} วัน`;
                return (
                  <div
                    key={item.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                      isOver
                        ? 'bg-rose-50/70 border-rose-200'
                        : 'bg-amber-50/70 border-amber-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-slate-900 truncate">
                          {item.equipmentName}{' '}
                          <span className="font-mono font-normal text-slate-500">
                            (รหัส {item.equipmentCode})
                          </span>
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-semibold whitespace-nowrap ${
                            isOver
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {badgeText}
                        </span>
                      </div>
                      <div className="text-xs text-slate-700 truncate mt-0.5">
                        <strong className="font-semibold text-slate-900">{request.borrowerName}</strong>{' '}
                        · {request.requestCode} · คืน {formatThaiDate(request.dueDate)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRequestReturnItem(request, item)}
                      className="h-8 px-2.5 rounded-lg bg-white border border-slate-200 hover:border-[#0D7A6E] hover:text-[#0D7A6E] text-[11px] font-semibold text-slate-700 whitespace-nowrap shrink-0 transition-colors"
                    >
                      รับคืนของ
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top 5 Most Borrowed Equipment */}
        <div className="lg:col-span-12 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#EFFAF7] text-[#0D7A6E] flex items-center justify-center">
              <TrendingUp className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                อุปกรณ์ที่ถูกยืมบ่อยที่สุด 5 อันดับแรก
              </h2>
              <p className="text-xs text-slate-500">จัดอันดับจากสถิติจำนวนครั้งที่จ่ายออกไปใช้งานจริง</p>
            </div>
          </div>

          {analytics.topBorrowed.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500">
              ยังไม่มีข้อมูลอุปกรณ์ในระบบ
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              {analytics.topBorrowed.map((item, idx) => {
                const count = item.borrowCount ?? 0;
                const widthPct =
                  count > 0
                    ? Math.max(12, Math.round((count / maxBorrowCount) * 100))
                    : 0;
                return (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 flex flex-col justify-between gap-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="w-6 h-6 rounded-lg bg-[#E6F6F3] text-[#0D7A6E] text-xs font-bold inline-flex items-center justify-center tabular-nums shrink-0">
                        {idx + 1}
                      </span>
                      <span className="text-xs font-bold text-[#0D7A6E] tabular-nums whitespace-nowrap">
                        {count} ครั้ง
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate" title={item.name}>
                        {item.name}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono truncate mt-0.5">
                        {item.code}
                      </div>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                      <svg
                        viewBox="0 0 100 6"
                        preserveAspectRatio="none"
                        className="w-full h-full block"
                        aria-hidden="true"
                      >
                        <rect
                          x={0}
                          y={0}
                          width={widthPct}
                          height={6}
                          className="fill-[#0D7A6E]"
                        />
                      </svg>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Awaiting Pickup Spotlight (Step 2: Approved -> Waiting Dispatch) */}
      {awaitingPickupRows.length > 0 && (
        <section aria-labelledby="admin-awaiting-pickup-heading" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2
              id="admin-awaiting-pickup-heading"
              className="text-base sm:text-lg font-bold text-indigo-950"
            >
              อนุมัติแล้ว · รอผู้ยืมมารับของ
            </h2>
            <span className="text-xs sm:text-sm font-medium text-indigo-700 tabular-nums">
              {awaitingPickupRows.length} ชิ้น
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {awaitingPickupRows.map(({ request, item }) => (
              <article
                key={item.id}
                className="bg-indigo-50/50 border border-indigo-200 rounded-2xl p-4 flex flex-col justify-between gap-3.5"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <EquipmentIcon category={item.equipmentCategory} size="sm" />
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 truncate">
                          {item.equipmentName}{' '}
                          <span className="font-mono text-xs font-normal text-slate-500">
                            (รหัส {item.equipmentCode})
                          </span>
                        </h3>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">
                          ใบยืม {request.requestCode}
                        </p>
                      </div>
                    </div>
                    <BorrowItemStatusLabel status={item.status} />
                  </div>

                  <div className="bg-white/90 border border-indigo-100 rounded-xl p-3 space-y-1 text-xs text-slate-600">
                    <div className="text-sm font-bold text-slate-900">
                      {request.borrowerName}{' '}
                      <span className="text-xs font-normal text-slate-500">
                        · {request.department}
                      </span>
                    </div>
                    <div className="tabular-nums">
                      เริ่มยืม {formatThaiDate(request.borrowDate)} · โทร {request.phone}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={busyActionKey === `dispatch-item-${item.id}`}
                  onClick={() => onDispatchItem(request, item)}
                  className="w-full h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  {busyActionKey === `dispatch-item-${item.id}` ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      กำลังบันทึก...
                    </>
                  ) : (
                    <>
                      <PackageCheck className="w-4 h-4" aria-hidden="true" />
                      จ่ายของแล้ว
                    </>
                  )}
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Pending Grouped Requests Grid */}
      <section aria-labelledby="admin-pending-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="admin-pending-heading" className="text-base sm:text-lg font-bold text-slate-900">
            ใบคำขอยืมรออนุมัติ
          </h2>
          <span className="text-xs sm:text-sm text-slate-500 tabular-nums">
            {pendingRequests.length} ใบคำขอ
          </span>
        </div>

        {pendingRequests.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
            ไม่มีใบคำขอยืมที่รออนุมัติในขณะนี้
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pendingRequests.map((req) => {
              const summary = getRequestSummary(req, todayIso);
              return (
                <article
                  key={req.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                            {req.requestCode}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                            <Package className="w-3 h-3 text-[#0D7A6E]" aria-hidden="true" />
                            {summary.total} ชิ้น
                          </span>
                        </div>
                        <BorrowRequestStatusBadge
                          status={summary.status}
                          text={summary.statusText}
                        />
                      </div>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-3 space-y-1.5 text-xs text-slate-600">
                      <div className="text-sm font-bold text-slate-900">
                        {req.borrowerName}{' '}
                        <span className="text-xs font-normal text-slate-500">
                          · {req.department}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="tabular-nums">{req.phone}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{req.usageLocation}</span>
                      </div>
                      <div className="flex items-center gap-1.5 tabular-nums">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          {formatThaiDate(req.borrowDate)} – {formatThaiDate(req.dueDate)}
                        </span>
                      </div>
                      <div className="pt-1 border-t border-slate-200/70 text-xs text-slate-700 space-y-0.5">
                        {req.items.slice(0, 3).map((item) => (
                          <div key={item.id} className="truncate">
                            • {item.equipmentName}{' '}
                            <span className="font-mono text-[11px] text-slate-500">
                              (รหัส {item.equipmentCode})
                            </span>
                          </div>
                        ))}
                        {req.items.length > 3 && (
                          <div className="text-slate-400">
                            และอีก {req.items.length - 3} รายการ...
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onRequestRejectEntire(req)}
                        className="h-9 rounded-xl border border-slate-200 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-xs font-semibold text-slate-600 inline-flex items-center justify-center gap-1 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                        ไม่อนุมัติ
                      </button>
                      <button
                        type="button"
                        disabled={busyActionKey === `approve-req-${req.id}`}
                        onClick={() => onApproveEntireRequest(req)}
                        className="h-9 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors"
                      >
                        {busyActionKey === `approve-req-${req.id}` ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                            กำลังอนุมัติ...
                          </>
                        ) : (
                          <>
                            <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            อนุมัติทั้งใบ
                          </>
                        )}
                      </button>
                    </div>
                    {req.items.length > 1 && (
                      <button
                        type="button"
                        onClick={onGoRequests}
                        className="w-full h-8 rounded-lg text-[11px] font-semibold text-[#0D7A6E] hover:bg-[#EFFAF7] transition-colors"
                      >
                        พิจารณาอนุมัติแยกเป็นรายชิ้น →
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Active Dispatched Loans */}
      <section aria-labelledby="admin-active-loans-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2
            id="admin-active-loans-heading"
            className="text-base sm:text-lg font-bold text-slate-900"
          >
            อุปกรณ์ที่จ่ายออกไปแล้ว (กำลังถูกยืมอยู่)
          </h2>
          <span className="text-xs sm:text-sm text-slate-500 tabular-nums">
            {activeLoanRows.length} ชิ้น
          </span>
        </div>

        {activeLoanRows.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
            ไม่มีอุปกรณ์ที่กำลังถูกยืมใช้งานอยู่
          </div>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="md:hidden space-y-3">
              {activeLoanRows.map(({ request, item }) => {
                const overdue = isItemOverdue(request.dueDate, item.status, todayIso);
                return (
                  <article
                    key={item.id}
                    className={`rounded-2xl border p-4 space-y-3 ${
                      overdue
                        ? 'bg-rose-50/40 border-rose-200'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <EquipmentIcon category={item.equipmentCategory} size="sm" />
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-slate-900 truncate">
                            {item.equipmentName}{' '}
                            <span className="font-mono text-xs font-normal text-slate-500">
                              (รหัส {item.equipmentCode})
                            </span>
                          </h3>
                          <p className="text-xs text-slate-500 font-mono tabular-nums">
                            ใบยืม {request.requestCode}
                          </p>
                        </div>
                      </div>
                      <BorrowItemStatusLabel status={item.status} overdue={overdue} />
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                      <div className="text-sm font-bold text-slate-900">
                        {request.borrowerName}{' '}
                        <span className="text-xs font-normal text-slate-500">
                          · {request.department}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 tabular-nums">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                        <span>{request.phone}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                        <span className="truncate">{request.usageLocation}</span>
                      </div>
                      <div
                        className={`flex items-center gap-1.5 tabular-nums font-medium ${
                          overdue ? 'text-rose-700' : 'text-slate-700'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          รับของ {formatThaiDate(item.dispatchedDate)} · กำหนดคืน{' '}
                          {formatThaiDate(request.dueDate)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRequestReturnItem(request, item)}
                      className="w-full h-10 rounded-xl bg-[#EFFAF7] border border-[#B5E5DA] hover:bg-[#0D7A6E] hover:text-white text-xs font-semibold text-[#0D7A6E] inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      รับคืนของ
                    </button>
                  </article>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                      <th className="py-3.5 px-4">เลขที่ใบยืม</th>
                      <th className="py-3.5 px-4">อุปกรณ์</th>
                      <th className="py-3.5 px-4">ผู้ยืม / หน่วยงาน</th>
                      <th className="py-3.5 px-4">วันที่รับของ</th>
                      <th className="py-3.5 px-4">กำหนดคืน</th>
                      <th className="py-3.5 px-4">สถานะ</th>
                      <th className="py-3.5 px-4 text-right">การจัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {activeLoanRows.map(({ request, item }) => {
                      const overdue = isItemOverdue(request.dueDate, item.status, todayIso);
                      return (
                        <tr
                          key={item.id}
                          className={`transition-colors ${
                            overdue
                              ? 'bg-rose-50/35 hover:bg-rose-50/60'
                              : 'hover:bg-slate-50/60'
                          }`}
                        >
                          <td className="py-3.5 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                            {request.requestCode}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-slate-900">
                              {item.equipmentName}{' '}
                              <span className="font-mono text-xs font-normal text-slate-500 tabular-nums">
                                (รหัส {item.equipmentCode})
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="text-sm font-bold text-slate-900">
                              {request.borrowerName}
                            </div>
                            <div className="text-xs text-slate-500">
                              {request.department} · {request.phone}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                            {formatThaiDate(item.dispatchedDate)}
                          </td>
                          <td
                            className={`py-3.5 px-4 text-xs font-medium tabular-nums whitespace-nowrap ${
                              overdue ? 'text-rose-700 font-semibold' : 'text-slate-700'
                            }`}
                          >
                            {formatThaiDate(request.dueDate)}
                          </td>
                          <td className="py-3.5 px-4">
                            <BorrowItemStatusLabel status={item.status} overdue={overdue} />
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => onRequestReturnItem(request, item)}
                              className="h-8 px-3 rounded-lg bg-[#EFFAF7] border border-[#B5E5DA] hover:bg-[#0D7A6E] hover:text-white text-xs font-semibold text-[#0D7A6E] inline-flex items-center gap-1.5 transition-colors"
                            >
                              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                              รับคืนของ
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
