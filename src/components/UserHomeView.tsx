import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Settings,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { BorrowRecord, BorrowStatus, UserAccount, UserRole } from '../types/equipment';
import { computeUserStats, formatThaiDate, isOverdue } from '../utils/borrowLogic';
import { EquipmentIcon } from './EquipmentIcon';
import { BorrowStatusLabel } from './StatusBadge';

interface UserHomeViewProps {
  user: UserAccount;
  records: BorrowRecord[];
  todayIso: string;
  onGoBorrow: () => void;
  onGoHistory: () => void;
  onRequestReturn: (record: BorrowRecord) => void;
  onCancelRequest: (recordId: string) => void;
  onSwitchToAdmin: () => void;
  onOpenProfileSettings: () => void;
  onLogout: () => void;
  onPrintSlip?: (record: BorrowRecord) => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export function UserHomeView({
  user,
  records,
  todayIso,
  onGoBorrow,
  onGoHistory,
  onRequestReturn,
  onCancelRequest,
  onSwitchToAdmin,
  onOpenProfileSettings,
  onLogout,
  onPrintSlip,
  onRefresh,
  isRefreshing = false,
}: UserHomeViewProps) {
  const [profileSheetOpen, setProfileSheetOpen] = useState(false);

  const userRecords = records.filter((r) => r.borrowerId === user.id);
  const currentRecords = userRecords.filter(
    (r) =>
      r.status === BorrowStatus.PENDING ||
      r.status === BorrowStatus.ACTIVE ||
      r.status === BorrowStatus.RETURN_PENDING
  );
  const stats = computeUserStats(records, user.id);
  const overdueCount = currentRecords.filter((r) =>
    isOverdue(r.dueDate, r.status, todayIso)
  ).length;

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Greeting Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#0D7A6E]">งานโสตทัศนศึกษา</p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            สวัสดี, คุณ{user.name.split(' ')[0]}
          </h1>
          <div className="inline-block px-3 py-1 rounded-lg bg-slate-100 text-xs font-medium text-slate-600">
            {user.department}
          </div>
        </div>

        {/* Mobile Quick Actions (Desktop uses Left Sidebar) */}
        <div className="md:hidden flex items-center gap-2 shrink-0">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label="รีเฟรชข้อมูลล่าสุด"
              title="รีเฟรชข้อมูลล่าสุด"
              className="w-11 h-11 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:text-[#0D7A6E] disabled:opacity-60 transition-colors"
            >
              <RefreshCw
                className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[#0D7A6E]' : ''}`}
                aria-hidden="true"
              />
            </button>
          )}
          <button
            type="button"
            onClick={() => setProfileSheetOpen(true)}
            aria-label="เปิดข้อมูลบัญชีผู้ใช้"
            className="w-11 h-11 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:text-slate-900"
          >
            <User className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Overview Hero Section with Clear Visual Hierarchy */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
        <div className="lg:col-span-6 bg-[#EFFAF7] border border-[#C6EAE1] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#0D7A6E]">ภาพรวมการยืมของคุณ</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
              กำลังยืมอยู่ {stats.activeCount} รายการ
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              {stats.pendingCount > 0
                ? `มีคำขอรออนุมัติ ${stats.pendingCount} รายการ · ตรวจสอบกำหนดคืนและสถานะได้ด้านล่าง`
                : 'ตรวจสอบกำหนดคืนได้ด้านล่าง และแจ้งคืนเมื่อใช้งานเสร็จสิ้น'}
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={onGoBorrow}
              className="w-full sm:w-auto sm:min-w-[240px] h-12 px-6 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors shadow-xs"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              ทำรายการยืมอุปกรณ์
            </button>
          </div>
        </div>

        {/* Semantic Color-Grouped Status Summary Cards (Mobile & Desktop) */}
        <div className="lg:col-span-6 grid grid-cols-3 gap-3 sm:gap-4">
          <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
            <span className="text-xs font-semibold text-amber-800">กำลังยืม / รออนุมัติ</span>
            <div className="text-2xl sm:text-3xl font-bold text-amber-700 tabular-nums mt-2">
              {stats.activeCount + stats.pendingCount}
            </div>
            <span className="text-[11px] sm:text-xs text-amber-800/80 mt-1 tabular-nums">
              ยืม {stats.activeCount} · รอ {stats.pendingCount}
            </span>
          </div>

          <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
            <span className="text-xs font-semibold text-emerald-800">คืนแล้ว (สำเร็จ)</span>
            <div className="text-2xl sm:text-3xl font-bold text-emerald-700 tabular-nums mt-2">
              {stats.returnedCount}
            </div>
            <span className="text-[11px] sm:text-xs text-emerald-700/80 mt-1">ประวัติสำเร็จ</span>
          </div>

          <div
            className={`border rounded-2xl p-4 sm:p-5 flex flex-col justify-between ${
              overdueCount > 0
                ? 'bg-rose-50/70 border-rose-200'
                : 'bg-white border-slate-200'
            }`}
          >
            <span
              className={`text-xs font-semibold ${
                overdueCount > 0 ? 'text-rose-800' : 'text-slate-500'
              }`}
            >
              เกินกำหนดคืน
            </span>
            <div
              className={`text-2xl sm:text-3xl font-bold tabular-nums mt-2 ${
                overdueCount > 0 ? 'text-rose-700' : 'text-slate-900'
              }`}
            >
              {overdueCount}
            </div>
            <span
              className={`text-[11px] sm:text-xs mt-1 ${
                overdueCount > 0 ? 'text-rose-700/80' : 'text-slate-400'
              }`}
            >
              {overdueCount > 0 ? 'โปรดส่งคืนด่วน' : 'ไม่มีค้างส่ง'}
            </span>
          </div>
        </div>
      </div>

      {/* Active Borrowed & Pending Equipment Grid */}
      <section aria-labelledby="active-equipment-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="active-equipment-heading" className="text-base sm:text-lg font-bold text-slate-900">
            {stats.pendingCount > 0
              ? 'อุปกรณ์ที่ยังไม่คืนและคำขอรออนุมัติ'
              : 'อุปกรณ์ที่ยังไม่คืน'}
          </h2>
          <span className="text-xs sm:text-sm text-slate-500 tabular-nums">
            {currentRecords.length} รายการ
          </span>
        </div>

        {currentRecords.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700">
              ไม่มีอุปกรณ์ที่ค้างส่งคืนหรือคำขอรออนุมัติในขณะนี้
            </p>
            <p className="text-xs text-slate-500">
              คุณสามารถเลือกดูอุปกรณ์โสตทัศนศึกษาที่พร้อมให้ยืมสำหรับงานถัดไปได้ทันที
            </p>
            <button
              type="button"
              onClick={onGoBorrow}
              className="inline-flex items-center justify-center h-10 px-5 rounded-xl bg-[#0D7A6E] text-white text-xs font-semibold hover:bg-[#0A6359]"
            >
              ทำรายการยืมอุปกรณ์
            </button>
          </div>
        ) : (
          <div
            className={`grid grid-cols-1 gap-4 ${
              currentRecords.length <= 2
                ? 'md:grid-cols-2'
                : 'md:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {currentRecords.map((rec) => {
              const overdue = isOverdue(rec.dueDate, rec.status, todayIso);
              const isReturnPending = rec.status === BorrowStatus.RETURN_PENDING;
              const isPending = rec.status === BorrowStatus.PENDING;
              return (
                <article
                  key={rec.id}
                  className={`border rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors ${
                    overdue
                      ? 'bg-rose-50/40 border-rose-200'
                      : isReturnPending
                        ? 'bg-indigo-50/40 border-indigo-200'
                        : isPending
                          ? 'bg-amber-50/35 border-amber-200'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <EquipmentIcon category={rec.equipmentCategory} />
                      <div className="min-w-0">
                        <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                          {rec.equipmentName}
                        </h3>
                        <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                          รหัสครุภัณฑ์ {rec.equipmentCode}
                        </p>
                      </div>
                    </div>

                    {isReturnPending ? (
                      <span
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-100/80 text-indigo-800 text-xs font-semibold whitespace-nowrap shrink-0"
                        aria-label="รอเจ้าหน้าที่ตรวจรับคืน"
                      >
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        รอเจ้าหน้าที่ตรวจรับคืน
                      </span>
                    ) : isPending ? (
                      <button
                        type="button"
                        onClick={() => onCancelRequest(rec.id)}
                        className="h-9 px-3.5 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-xs font-semibold text-rose-700 transition-colors whitespace-nowrap shrink-0"
                      >
                        ยกเลิกคำขอ
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onRequestReturn(rec)}
                        className="h-9 px-4 rounded-xl border border-slate-200 bg-white hover:bg-[#EFFAF7] hover:border-[#0D7A6E] hover:text-[#0D7A6E] text-xs font-semibold text-slate-700 transition-colors whitespace-nowrap shrink-0"
                      >
                        แจ้งคืน
                      </button>
                    )}
                  </div>

                  {isReturnPending && (
                    <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-white border border-indigo-100 text-xs text-slate-700 leading-relaxed">
                      <MapPin
                        className="w-3.5 h-3.5 text-[#0D7A6E] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>
                        กรุณานำอุปกรณ์มาส่งคืนที่{' '}
                        <strong className="font-semibold text-slate-900">
                          ห้องงานเวชนิทัศน์และโสตทัศนศึกษา
                        </strong>
                      </span>
                    </div>
                  )}

                  {isPending && (
                    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-amber-100 text-xs text-slate-600">
                      <span className="truncate">{rec.usageLocation}</span>
                      <BorrowStatusLabel status={rec.status} />
                    </div>
                  )}

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span
                      className={`inline-flex items-center gap-1.5 tabular-nums min-w-0 truncate ${
                        overdue ? 'text-rose-700 font-semibold' : ''
                      }`}
                    >
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        {isPending
                          ? `ยืม ${formatThaiDate(rec.borrowDate)} · คืน ${formatThaiDate(rec.dueDate)}`
                          : `กำหนดคืน ${formatThaiDate(rec.dueDate)}`}
                      </span>
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      {overdue && <BorrowStatusLabel status={rec.status} overdue />}
                      {onPrintSlip && (
                        <button
                          type="button"
                          onClick={() => onPrintSlip(rec)}
                          aria-label={`พิมพ์ใบยืม ${rec.requestCode}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 hover:text-[#0D7A6E] text-[11px] font-semibold text-slate-600 transition-colors"
                        >
                          <Printer className="w-3 h-3" aria-hidden="true" />
                          พิมพ์ใบยืม
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <p className="text-center text-xs text-slate-400 pt-2">
          กรุณาคืนอุปกรณ์ตามกำหนด เพื่อให้พร้อมใช้ต่อ
        </p>
      </section>

      {/* Desktop Recent History Table */}
      <section className="hidden md:block space-y-3 pt-2" aria-labelledby="recent-history-heading">
        <div className="flex items-center justify-between">
          <h2 id="recent-history-heading" className="text-lg font-bold text-slate-900">
            ประวัติการทำรายการล่าสุด
          </h2>
          <button
            type="button"
            onClick={onGoHistory}
            className="text-xs font-semibold text-[#0D7A6E] hover:underline"
          >
            ดูประวัติทั้งหมด →
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          {userRecords.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              ยังไม่มีประวัติการทำรายการยืม-คืน
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                    <th className="py-3 px-4">รหัสคำขอ</th>
                    <th className="py-3 px-4">อุปกรณ์</th>
                    <th className="py-3 px-4">สถานที่ใช้งาน</th>
                    <th className="py-3 px-4">วันที่ยืม</th>
                    <th className="py-3 px-4">กำหนดคืน</th>
                    <th className="py-3 px-4">สถานะ</th>
                    {onPrintSlip && <th className="py-3 px-4 text-right whitespace-nowrap">ใบยืม</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {userRecords.slice(0, 5).map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {rec.requestCode}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{rec.equipmentName}</div>
                        <div className="text-xs text-slate-400 tabular-nums">
                          รหัส {rec.equipmentCode}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">{rec.usageLocation}</td>
                      <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatThaiDate(rec.borrowDate)}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatThaiDate(rec.dueDate)}
                      </td>
                      <td className="py-3 px-4">
                        <BorrowStatusLabel
                          status={rec.status}
                          overdue={isOverdue(rec.dueDate, rec.status, todayIso)}
                        />
                      </td>
                      {onPrintSlip && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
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
          )}
        </div>
      </section>

      {/* Mobile Right Slide-over Profile Drawer */}
      {profileSheetOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-end md:hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-profile-title"
          onClick={() => setProfileSheetOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-80 max-w-[85vw] h-full border-l border-slate-200 shadow-2xl flex flex-col justify-between p-5"
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="text-sm font-bold text-slate-900">ข้อมูลผู้ใช้งาน</span>
                <button
                  type="button"
                  aria-label="ปิดหน้าต่างโปรไฟล์"
                  onClick={() => setProfileSheetOpen(false)}
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#E6F6F3] text-[#0D7A6E] flex items-center justify-center font-bold text-lg shrink-0">
                  {user.name.charAt(0)}
                </div>
                <div className="min-w-0">
                  <h2 id="mobile-profile-title" className="text-base font-bold text-slate-900 truncate">
                    {user.name}
                  </h2>
                  <span
                    className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                      user.role === UserRole.ADMIN
                        ? 'bg-[#E6F6F3] text-[#0D7A6E]'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {user.role === UserRole.ADMIN ? 'ผู้ดูแลระบบ (Admin)' : 'ผู้ใช้งานทั่วไป'}
                  </span>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-3 text-xs">
                <div>
                  <div className="text-slate-400">หน่วยงาน</div>
                  <div className="font-semibold text-slate-800 mt-0.5">{user.department}</div>
                </div>
                <div className="flex items-start gap-2 pt-2 border-t border-slate-200/70">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="text-slate-400">เบอร์โทร (ภายใน)</div>
                    <div className="font-semibold text-slate-800 tabular-nums mt-0.5">
                      {user.phone}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2 pt-2 border-t border-slate-200/70">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-slate-400">อีเมล</div>
                    <div className="font-medium text-slate-800 break-all mt-0.5">
                      {user.email}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setProfileSheetOpen(false);
                  onOpenProfileSettings();
                }}
                className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center gap-2.5 text-sm font-medium text-slate-700 transition-colors"
              >
                <Settings className="w-4 h-4 text-slate-500" />
                ตั้งค่าโปรไฟล์ / หน่วยงาน
              </button>

              {user.role === UserRole.ADMIN && (
                <button
                  type="button"
                  onClick={() => {
                    setProfileSheetOpen(false);
                    onSwitchToAdmin();
                  }}
                  className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-[#EFFAF7] hover:border-[#B5E5DA] hover:text-[#0D7A6E] flex items-center gap-2.5 text-sm font-medium text-slate-700 transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-[#0D7A6E]" />
                  สลับเป็นมุมมองผู้ดูแลระบบ (Admin)
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setProfileSheetOpen(false);
                  onLogout();
                }}
                className="w-full h-11 px-4 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100/70 flex items-center justify-center gap-2 text-sm font-semibold text-rose-700 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                ออกจากระบบ
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
