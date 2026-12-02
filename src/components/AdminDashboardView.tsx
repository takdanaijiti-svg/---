import React from 'react';
import { Calendar, Check, MapPin, Phone, X } from 'lucide-react';
import { BorrowRecord, BorrowStatus, EquipmentItem } from '../types/equipment';
import { computeAdminStats, formatThaiDate, isOverdue } from '../utils/borrowLogic';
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
  const pendingRecords = records.filter((r) => r.status === BorrowStatus.PENDING);
  const returnPendingRecords = records.filter(
    (r) => r.status === BorrowStatus.RETURN_PENDING
  );
  const activeRecords = [
    ...returnPendingRecords,
    ...records.filter((r) => r.status === BorrowStatus.ACTIVE),
  ];

  return (
    <div className="space-y-7">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0D7A6E]">
            งานโสตทัศนศึกษา · ภาพรวมการให้บริการ
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
            ภาพรวมระบบยืม-คืนอุปกรณ์
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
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
            className="h-10 px-4 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] text-white text-xs font-semibold transition-colors"
          >
            ดูคำขอทั้งหมด
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5">
          <span className="text-xs font-medium text-slate-500">อุปกรณ์ทั้งหมด</span>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
            {stats.totalEquipment}
          </div>
          <span className="text-xs text-slate-400">รายการในคลัง</span>
        </div>

        <div className="bg-[#EFFAF7] border border-[#C6EAE1] rounded-2xl p-5 space-y-1.5">
          <span className="text-xs font-medium text-[#0D7A6E]">พร้อมให้ยืม (ว่าง)</span>
          <div className="text-2xl sm:text-3xl font-bold text-[#0D7A6E] tabular-nums">
            {stats.availableEquipment}
          </div>
          <span className="text-xs text-[#0D7A6E]/80">พร้อมเบิกใช้งาน</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5">
          <span className="text-xs font-medium text-slate-500">กำลังถูกยืม</span>
          <div className="text-2xl sm:text-3xl font-bold text-amber-700 tabular-nums">
            {stats.activeLoans}
          </div>
          <span className="text-xs text-slate-400">
            รอตรวจรับคืน {stats.returnPendingCount} · เกินกำหนด {stats.overdueLoans}
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5">
          <span className="text-xs font-medium text-slate-500">คำขอรออนุมัติ</span>
          <div className="text-2xl sm:text-3xl font-bold text-sky-700 tabular-nums">
            {stats.pendingRequests}
          </div>
          <span className="text-xs text-slate-400">
            ซ่อมบำรุง/ชำรุด {stats.maintenanceEquipment} รายการ
          </span>
        </div>
      </div>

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
                  className="w-full h-9 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] text-white text-xs font-semibold transition-colors"
                >
                  ยืนยันรับคืน
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Pending Requests Grid (2-3 columns on Desktop) */}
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

      {/* Active Loans Full-Width Readable Table */}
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

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          {activeRecords.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              ไม่มีรายการอุปกรณ์ที่กำลังถูกยืม
            </div>
          ) : (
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
                          isReturnPending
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
                        <td className="py-3.5 px-4 text-xs text-slate-600">{rec.usageLocation}</td>
                        <td className="py-3.5 px-4 text-xs text-slate-700 font-medium tabular-nums whitespace-nowrap">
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
          )}
        </div>
      </section>
    </div>
  );
}
