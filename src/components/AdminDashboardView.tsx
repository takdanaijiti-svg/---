import React from 'react';
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  MapPin,
  Phone,
  TrendingUp,
  X,
} from 'lucide-react';
import { BorrowRecord, BorrowStatus, EquipmentItem } from '../types/equipment';
import {
  computeAdminStats,
  computeDashboardAnalytics,
  formatThaiDate,
  isOverdue,
} from '../utils/borrowLogic';
import { EquipmentIcon } from './EquipmentIcon';
import { BorrowStatusLabel } from './StatusBadge';

interface AdminDashboardViewProps {
  equipment: EquipmentItem[];
  records: BorrowRecord[];
  todayIso: string;
  onApprove: (recordId: string) => void;
  onReject: (recordId: string) => void;
  onRequestReturn: (record: BorrowRecord) => void;
  onGoRequests: () => void;
  onGoInventory: () => void;
}

export function AdminDashboardView({
  equipment,
  records,
  todayIso,
  onApprove,
  onReject,
  onRequestReturn,
  onGoRequests,
  onGoInventory,
}: AdminDashboardViewProps) {
  const stats = computeAdminStats(equipment, records, todayIso);
  const analytics = computeDashboardAnalytics(equipment, records, todayIso, 2);

  const pendingRecords = records.filter((r) => r.status === BorrowStatus.PENDING);
  const returnPendingRecords = records.filter(
    (r) => r.status === BorrowStatus.RETURN_PENDING
  );
  const activeRecords = [
    ...returnPendingRecords,
    ...records.filter((r) => r.status === BorrowStatus.ACTIVE),
  ];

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

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onGoInventory}
            className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
          >
            จัดการคลังอุปกรณ์
          </button>
          <button
            type="button"
            onClick={onGoRequests}
            className="h-10 px-4 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <ClipboardList className="w-4 h-4" aria-hidden="true" />
            <span>จัดการคำขอยืม-คืน</span>
            {stats.pendingRequests + stats.returnPendingCount > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-md bg-white/20 text-white text-[11px] font-bold inline-flex items-center justify-center tabular-nums">
                {stats.pendingRequests + stats.returnPendingCount}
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
          <span className="text-xs font-semibold text-amber-800">กำลังยืม / รออนุมัติ</span>
          <div className="text-2xl sm:text-3xl font-bold text-amber-700 tabular-nums">
            {stats.activeLoans + stats.pendingRequests}
          </div>
          <span className="text-xs text-amber-800/80 tabular-nums">
            กำลังยืม {stats.activeLoans} · รออนุมัติ {stats.pendingRequests}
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

      {/* Statistics Dashboard Section: Status Ratio + Due Alerts + Top 5 Most Borrowed */}
      <section aria-label="สถิติและการแจ้งเตือนอุปกรณ์" className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Equipment Status Proportion Card */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between gap-3">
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
          </div>

          {/* Stacked Proportion Bar */}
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
                <p className="text-xs text-slate-500">ติดตามอุปกรณ์ครบกำหนดภายใน 2 วัน</p>
              </div>
            </div>
            <span className="text-xs font-semibold text-slate-500 tabular-nums">
              {analytics.dueAlerts.length} รายการ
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
              {analytics.dueAlerts.map(({ record, severity, daysDiff }) => {
                const isOver = severity === 'overdue';
                const badgeText = isOver
                  ? `เกินกำหนด ${Math.abs(daysDiff)} วัน`
                  : daysDiff === 0
                    ? 'ครบกำหนดวันนี้'
                    : `เหลือ ${daysDiff} วัน`;
                return (
                  <div
                    key={record.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                      isOver
                        ? 'bg-rose-50/70 border-rose-200'
                        : 'bg-amber-50/70 border-amber-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-slate-900 truncate">
                          {record.equipmentName}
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
                      <div className="text-[11px] text-slate-600 truncate mt-0.5">
                        {record.borrowerName} · กำหนดคืน {formatThaiDate(record.dueDate)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRequestReturn(record)}
                      className="h-8 px-2.5 rounded-lg bg-white border border-slate-200 hover:border-[#0D7A6E] hover:text-[#0D7A6E] text-[11px] font-semibold text-slate-700 whitespace-nowrap shrink-0 transition-colors"
                    >
                      รับคืน
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top 5 Most Borrowed Equipment */}
        <div className="lg:col-span-12 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-[#EFFAF7] text-[#0D7A6E] flex items-center justify-center">
                <TrendingUp className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  อุปกรณ์ที่ถูกยืมบ่อยที่สุด 5 อันดับแรก
                </h2>
                <p className="text-xs text-slate-500">จัดอันดับจากสถิติจำนวนครั้งที่ถูกยืมสะสม</p>
              </div>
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

      {/* Return Pending Spotlight */}
      {returnPendingRecords.length > 0 && (
        <section aria-labelledby="admin-return-pending-heading" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2
              id="admin-return-pending-heading"
              className="text-base sm:text-lg font-bold text-indigo-950"
            >
              อุปกรณ์รอตรวจรับคืน
            </h2>
            <span className="text-xs sm:text-sm font-medium text-indigo-700 tabular-nums">
              {returnPendingRecords.length} รายการ
            </span>
          </div>

          <div
            className={`grid grid-cols-1 gap-4 ${
              returnPendingRecords.length === 1
                ? 'md:grid-cols-2'
                : 'md:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {returnPendingRecords.map((rec) => (
              <article
                key={rec.id}
                className="bg-indigo-50/50 border border-indigo-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <EquipmentIcon category={rec.equipmentCategory} size="sm" />
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 truncate">
                          {rec.equipmentName}
                        </h3>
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

                  <div className="bg-white/90 border border-indigo-100 rounded-xl p-3 space-y-1 text-xs text-slate-600">
                    <div className="font-semibold text-slate-800">
                      {rec.borrowerName} · {rec.department}
                    </div>
                    <div className="tabular-nums">
                      กำหนดคืน {formatThaiDate(rec.dueDate)} · โทร {rec.phone}
                    </div>
                    {rec.userReturnNote && (
                      <div className="text-indigo-800 pt-0.5">
                        หมายเหตุผู้ยืม: {rec.userReturnNote}
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onRequestReturn(rec)}
                  className="w-full h-10 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] text-white text-xs font-semibold transition-colors"
                >
                  ยืนยันรับคืน
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Pending Requests Grid */}
      <section aria-labelledby="admin-pending-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="admin-pending-heading" className="text-base sm:text-lg font-bold text-slate-900">
            คำขอยืมรออนุมัติ
          </h2>
          <span className="text-xs sm:text-sm text-slate-500 tabular-nums">
            {pendingRecords.length} รายการ
          </span>
        </div>

        {pendingRecords.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
            ไม่มีคำขอยืมที่รออนุมัติในขณะนี้
          </div>
        ) : (
          <div
            className={`grid grid-cols-1 gap-4 ${
              pendingRecords.length <= 2
                ? 'md:grid-cols-2'
                : 'md:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {pendingRecords.map((rec) => (
              <article
                key={rec.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <EquipmentIcon category={rec.equipmentCategory} size="sm" />
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 truncate">
                          {rec.equipmentName}
                        </h3>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">
                          {rec.requestCode} · {rec.equipmentCode}
                        </p>
                      </div>
                    </div>
                    <BorrowStatusLabel status={rec.status} />
                  </div>

                  <div className="bg-slate-50 rounded-xl p-3 space-y-1.5 text-xs text-slate-600">
                    <div className="font-semibold text-slate-800">
                      {rec.borrowerName} · {rec.department}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="tabular-nums">{rec.phone}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{rec.usageLocation}</span>
                    </div>
                    <div className="flex items-center gap-1.5 tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>
                        {formatThaiDate(rec.borrowDate)} – {formatThaiDate(rec.dueDate)}
                      </span>
                    </div>
                    <p className="text-slate-500 line-clamp-2 pt-0.5">{rec.purpose}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onReject(rec.id)}
                    className="h-9 rounded-xl border border-slate-200 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-xs font-semibold text-slate-600 inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                    ไม่อนุมัติ
                  </button>
                  <button
                    type="button"
                    onClick={() => onApprove(rec.id)}
                    className="h-9 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    อนุมัติ
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Active Loans: Mobile Card List (< md) + Full-Width Desktop Table (md+) */}
      <section aria-labelledby="admin-active-loans-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2
            id="admin-active-loans-heading"
            className="text-base sm:text-lg font-bold text-slate-900"
          >
            รายการที่กำลังถูกยืมอยู่
          </h2>
          <span className="text-xs sm:text-sm text-slate-500 tabular-nums">
            {activeRecords.length} รายการ
          </span>
        </div>

        {activeRecords.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
            ไม่มีรายการอุปกรณ์ที่กำลังถูกยืม
          </div>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="md:hidden space-y-3">
              {activeRecords.map((rec) => {
                const overdue = isOverdue(rec.dueDate, rec.status, todayIso);
                const isReturnPending = rec.status === BorrowStatus.RETURN_PENDING;
                return (
                  <article
                    key={rec.id}
                    className={`rounded-2xl border p-4 space-y-3 ${
                      overdue
                        ? 'bg-rose-50/40 border-rose-200'
                        : isReturnPending
                          ? 'bg-indigo-50/40 border-indigo-200'
                          : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <EquipmentIcon category={rec.equipmentCategory} size="sm" />
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-slate-900 truncate">
                            {rec.equipmentName}
                          </h3>
                          <p className="text-xs text-slate-500 font-mono tabular-nums">
                            {rec.requestCode} · {rec.equipmentCode}
                          </p>
                        </div>
                      </div>
                      <BorrowStatusLabel status={rec.status} overdue={overdue} />
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                      <div className="font-semibold text-slate-900">
                        {rec.borrowerName}{' '}
                        <span className="font-normal text-slate-500">· {rec.department}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                        <span className="tabular-nums">{rec.phone}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                        <span className="truncate">{rec.usageLocation}</span>
                      </div>
                      <div
                        className={`flex items-center gap-1.5 tabular-nums font-medium ${
                          overdue ? 'text-rose-700' : 'text-slate-700'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>กำหนดคืน {formatThaiDate(rec.dueDate)}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRequestReturn(rec)}
                      className={`w-full h-10 rounded-xl text-xs font-semibold transition-colors ${
                        isReturnPending
                          ? 'bg-[#0D7A6E] hover:bg-[#0A6359] text-white'
                          : 'bg-[#EFFAF7] border border-[#B5E5DA] hover:bg-[#0D7A6E] hover:text-white text-[#0D7A6E]'
                      }`}
                    >
                      {isReturnPending ? 'ยืนยันรับคืน' : 'รับคืนอุปกรณ์'}
                    </button>
                  </article>
                );
              })}
            </div>

            {/* Desktop Full-Width Readable Table */}
            <div className="hidden md:block bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                      <th className="py-3.5 px-4">รหัสคำขอ</th>
                      <th className="py-3.5 px-4">อุปกรณ์</th>
                      <th className="py-3.5 px-4">ผู้ยืม / หน่วยงาน</th>
                      <th className="py-3.5 px-4">สถานที่ใช้งาน</th>
                      <th className="py-3.5 px-4">กำหนดคืน</th>
                      <th className="py-3.5 px-4">สถานะ</th>
                      <th className="py-3.5 px-4 text-right">การจัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {activeRecords.map((rec) => {
                      const overdue = isOverdue(rec.dueDate, rec.status, todayIso);
                      const isReturnPending = rec.status === BorrowStatus.RETURN_PENDING;
                      return (
                        <tr
                          key={rec.id}
                          className={`transition-colors ${
                            overdue
                              ? 'bg-rose-50/35 hover:bg-rose-50/60'
                              : isReturnPending
                                ? 'bg-indigo-50/40 hover:bg-indigo-50/70'
                                : 'hover:bg-slate-50/60'
                          }`}
                        >
                          <td className="py-3.5 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                            {rec.requestCode}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-slate-900">{rec.equipmentName}</div>
                            <div className="text-xs text-slate-400 tabular-nums">
                              รหัส {rec.equipmentCode}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-medium text-slate-900">{rec.borrowerName}</div>
                            <div className="text-xs text-slate-500">
                              {rec.department} · {rec.phone}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600">
                            {rec.usageLocation}
                          </td>
                          <td
                            className={`py-3.5 px-4 text-xs font-medium tabular-nums whitespace-nowrap ${
                              overdue ? 'text-rose-700 font-semibold' : 'text-slate-700'
                            }`}
                          >
                            {formatThaiDate(rec.dueDate)}
                          </td>
                          <td className="py-3.5 px-4">
                            <BorrowStatusLabel status={rec.status} overdue={overdue} />
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => onRequestReturn(rec)}
                              className={`h-8 px-3.5 rounded-lg text-xs font-semibold transition-colors ${
                                isReturnPending
                                  ? 'bg-[#0D7A6E] hover:bg-[#0A6359] text-white'
                                  : 'bg-[#EFFAF7] border border-[#B5E5DA] hover:bg-[#0D7A6E] hover:text-white text-[#0D7A6E]'
                              }`}
                            >
                              {isReturnPending ? 'ยืนยันรับคืน' : 'รับคืนอุปกรณ์'}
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
