import React, { useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  Package,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Settings,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import {
  BorrowItemStatus,
  BorrowRequest,
  UserAccount,
  UserRole,
} from '../types/equipment';
import {
  computeUserStats,
  formatThaiDate,
  getRequestSummary,
  getUserActiveRequests,
  getUserHistoryRequests,
  isItemOverdue,
} from '../utils/borrowLogic';
import { EquipmentIcon } from './EquipmentIcon';
import { BorrowItemStatusLabel, BorrowRequestStatusBadge } from './StatusBadge';

interface UserHomeViewProps {
  user: UserAccount;
  requests: BorrowRequest[];
  todayIso: string;
  onGoBorrow: () => void;
  onGoHistory: () => void;
  onCancelRequest: (requestId: string) => void;
  onSwitchToAdmin: () => void;
  onOpenProfileSettings: () => void;
  onLogout: () => void;
  onPrintSlip?: (request: BorrowRequest) => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  busyActionKey?: string | null;
}

export function UserHomeView({
  user,
  requests,
  todayIso,
  onGoBorrow,
  onGoHistory,
  onCancelRequest,
  onSwitchToAdmin,
  onOpenProfileSettings,
  onLogout,
  onPrintSlip,
  onRefresh,
  isRefreshing = false,
  busyActionKey = null,
}: UserHomeViewProps) {
  const [profileSheetOpen, setProfileSheetOpen] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const activeRequests = getUserActiveRequests(requests, user.id, todayIso);
  const historyRequests = getUserHistoryRequests(requests, user.id, todayIso);
  const stats = computeUserStats(requests, user.id, todayIso);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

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

        {/* Mobile Quick Actions */}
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

      {/* Overview Hero Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
        <div className="lg:col-span-6 bg-[#EFFAF7] border border-[#C6EAE1] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#0D7A6E]">ภาพรวมใบคำขอยืมของคุณ</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
              ใบคำขอที่ดำเนินการอยู่ {activeRequests.length} ใบ
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              {stats.awaitingPickupItems > 0
                ? `มีอุปกรณ์อนุมัติแล้วรอรับของ ${stats.awaitingPickupItems} ชิ้น · ติดต่อรับของได้ที่ห้องโสตทัศนศึกษา`
                : 'ตรวจสอบสถานะใบคำขอได้ด้านล่าง และนำอุปกรณ์มาคืนที่ห้องโสตทัศนศึกษาเมื่อใช้งานเสร็จ'}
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

        {/* Semantic Status Cards */}
        <div className="lg:col-span-6 grid grid-cols-3 gap-3 sm:gap-4">
          <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
            <span className="text-xs font-semibold text-amber-800">รออนุมัติ / รอรับของ</span>
            <div className="text-2xl sm:text-3xl font-bold text-amber-700 tabular-nums mt-2">
              {stats.pendingItems + stats.awaitingPickupItems}
            </div>
            <span className="text-[11px] sm:text-xs text-amber-800/80 mt-1 tabular-nums">
              รอ {stats.pendingItems} · รอรับ {stats.awaitingPickupItems} ชิ้น
            </span>
          </div>

          <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
            <span className="text-xs font-semibold text-emerald-800">กำลังยืม / คืนแล้ว</span>
            <div className="text-2xl sm:text-3xl font-bold text-emerald-700 tabular-nums mt-2">
              {stats.activeDispatchedItems}
            </div>
            <span className="text-[11px] sm:text-xs text-emerald-700/80 mt-1 tabular-nums">
              คืนแล้ว {stats.returnedRequests} ใบ
            </span>
          </div>

          <div
            className={`border rounded-2xl p-4 sm:p-5 flex flex-col justify-between ${
              stats.overdueItems > 0
                ? 'bg-rose-50/70 border-rose-200'
                : 'bg-white border-slate-200'
            }`}
          >
            <span
              className={`text-xs font-semibold ${
                stats.overdueItems > 0 ? 'text-rose-800' : 'text-slate-500'
              }`}
            >
              เกินกำหนดคืน
            </span>
            <div
              className={`text-2xl sm:text-3xl font-bold tabular-nums mt-2 ${
                stats.overdueItems > 0 ? 'text-rose-700' : 'text-slate-900'
              }`}
            >
              {stats.overdueItems}
            </div>
            <span
              className={`text-[11px] sm:text-xs mt-1 ${
                stats.overdueItems > 0 ? 'text-rose-700/80' : 'text-slate-400'
              }`}
            >
              {stats.overdueItems > 0 ? 'โปรดนำส่งคืนด่วน' : 'ไม่มีค้างส่ง'}
            </span>
          </div>
        </div>
      </div>

      {/* Grouped Active Requests (1 Request = 1 Card, NO User Return Button) */}
      <section aria-labelledby="active-requests-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="active-requests-heading" className="text-base sm:text-lg font-bold text-slate-900">
            ใบคำขอยืมที่กำลังดำเนินการ
          </h2>
          <span className="text-xs sm:text-sm text-slate-500 tabular-nums">
            {activeRequests.length} ใบคำขอ
          </span>
        </div>

        {activeRequests.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700">
              ไม่มีใบคำขอยืมที่ค้างส่งคืนหรือรออนุมัติในขณะนี้
            </p>
            <p className="text-xs text-slate-500">
              คุณสามารถเลือกยืมอุปกรณ์โสตทัศนศึกษาหลายชิ้นรวมใน 1 ใบคำขอได้ทันที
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
          <div className="space-y-4">
            {activeRequests.map((req) => {
              const summary = getRequestSummary(req, todayIso);
              const isExpanded = Boolean(expandedIds[req.id]);
              return (
                <article
                  key={req.id}
                  className={`border rounded-2xl p-4 sm:p-5 space-y-4 transition-colors ${
                    summary.hasOverdue
                      ? 'bg-rose-50/40 border-rose-200'
                      : summary.approved > 0 && summary.dispatched === 0
                        ? 'bg-indigo-50/30 border-indigo-200'
                        : summary.pending > 0
                          ? 'bg-amber-50/25 border-amber-200'
                          : 'bg-white border-slate-200'
                  }`}
                >
                  {/* Request Header */}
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
                          overdue={summary.hasOverdue}
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                          {req.usageLocation}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 tabular-nums ${
                            summary.hasOverdue ? 'text-rose-700 font-semibold' : ''
                          }`}
                        >
                          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                          ยืม {formatThaiDate(req.borrowDate)} · กำหนดคืน {formatThaiDate(req.dueDate)}
                        </span>
                      </div>

                      <p className="text-xs text-slate-500 line-clamp-2">{req.purpose}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {summary.canUserCancel && (
                        <button
                          type="button"
                          disabled={busyActionKey === `cancel-${req.id}`}
                          onClick={() => onCancelRequest(req.id)}
                          className="h-9 px-3.5 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 disabled:opacity-60 text-xs font-semibold text-rose-700 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          {busyActionKey === `cancel-${req.id}` ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                              กำลังยกเลิก...
                            </>
                          ) : (
                            'ยกเลิกใบคำขอ'
                          )}
                        </button>
                      )}
                      {onPrintSlip && (
                        <button
                          type="button"
                          onClick={() => onPrintSlip(req)}
                          aria-label={`พิมพ์ใบยืม ${req.requestCode}`}
                          className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-[#EFFAF7] hover:border-[#B5E5DA] hover:text-[#0D7A6E] text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                          พิมพ์ใบยืม
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Pickup / Return Guidance Banners (Admin-driven dispatch & return) */}
                  {summary.approved > 0 && (
                    <div className="flex items-start gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-indigo-200 text-xs text-indigo-950 leading-relaxed">
                      <MapPin className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        มีอุปกรณ์ได้รับการอนุมัติแล้ว {summary.approved} ชิ้น กรุณาติดต่อรับของที่{' '}
                        <strong className="font-semibold">
                          ห้องงานเวชนิทัศน์และโสตทัศนศึกษา
                        </strong>{' '}
                        (เจ้าหน้าที่จะกดยืนยันจ่ายของให้เมื่อมารับจริง)
                      </span>
                    </div>
                  )}

                  {summary.dispatched > 0 && (
                    <div className="flex items-start gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-amber-200 text-xs text-slate-700 leading-relaxed">
                      <MapPin className="w-4 h-4 text-[#0D7A6E] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        กำลังใช้งาน {summary.dispatched} ชิ้น · เมื่อใช้งานเสร็จสิ้น กรุณานำอุปกรณ์มาส่งคืนที่{' '}
                        <strong className="font-semibold text-slate-900">
                          ห้องงานเวชนิทัศน์และโสตทัศนศึกษา
                        </strong>{' '}
                        เพื่อให้เจ้าหน้าที่ตรวจรับคืนเข้าระบบ
                      </span>
                    </div>
                  )}

                  {/* Toggle Sub-Items Drawer */}
                  <div className="pt-2 border-t border-slate-200/70">
                    <button
                      type="button"
                      onClick={() => toggleExpand(req.id)}
                      aria-expanded={isExpanded}
                      className="w-full flex items-center justify-between gap-2 text-xs font-semibold text-[#0D7A6E] hover:text-[#0A6359] py-1"
                    >
                      <span>
                        {isExpanded
                          ? `ซ่อนรายการอุปกรณ์ย่อย (${summary.total} ชิ้น)`
                          : `ดูรายละเอียดอุปกรณ์ในใบคำขอ (${summary.total} ชิ้น)`}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="mt-3 space-y-2">
                        {req.items.map((item, idx) => {
                          const itemOverdue = isItemOverdue(req.dueDate, item.status, todayIso);
                          return (
                            <div
                              key={item.id}
                              className="p-3 rounded-xl bg-white border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="text-xs font-bold text-slate-400 tabular-nums w-4 shrink-0">
                                  {idx + 1}.
                                </span>
                                <EquipmentIcon category={item.equipmentCategory} size="sm" />
                                <div className="min-w-0">
                                  <div className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                                    {item.equipmentName}
                                  </div>
                                  <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                                    รหัส {item.equipmentCode} · {item.equipmentCategory}
                                  </div>
                                  {item.status === BorrowItemStatus.REJECTED && item.rejectReason && (
                                    <div className="text-[11px] text-rose-700 mt-0.5">
                                      เหตุผลไม่อนุมัติ: {item.rejectReason}
                                    </div>
                                  )}
                                  {item.status === BorrowItemStatus.RETURNED && (
                                    <div className="text-[11px] text-emerald-700 mt-0.5 tabular-nums">
                                      คืนแล้วเมื่อ {formatThaiDate(item.returnedDate)}
                                      {item.returnCondition ? ` · สภาพ: ${item.returnCondition}` : ''}
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center justify-end shrink-0">
                                <BorrowItemStatusLabel
                                  status={item.status}
                                  overdue={itemOverdue}
                                />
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
      </section>

      {/* Desktop Recent Completed History */}
      <section className="hidden md:block space-y-3 pt-2" aria-labelledby="recent-history-heading">
        <div className="flex items-center justify-between">
          <h2 id="recent-history-heading" className="text-lg font-bold text-slate-900">
            ประวัติใบคำขอล่าสุด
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
          {historyRequests.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              ยังไม่มีประวัติใบคำขอที่เสร็จสิ้น
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                    <th className="py-3 px-4">เลขที่ใบยืม</th>
                    <th className="py-3 px-4">อุปกรณ์</th>
                    <th className="py-3 px-4">วันที่ขอยืม</th>
                    <th className="py-3 px-4">วันที่รับของ</th>
                    <th className="py-3 px-4">วันที่คืนจริง</th>
                    <th className="py-3 px-4">สถานะ</th>
                    {onPrintSlip && <th className="py-3 px-4 text-right">ใบยืม</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {historyRequests.slice(0, 5).map((req) => {
                    const summary = getRequestSummary(req, todayIso);
                    return (
                      <tr key={req.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-700 tabular-nums whitespace-nowrap">
                          {req.requestCode}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700">
                          <div className="font-semibold text-slate-900">
                            {summary.total} รายการ
                          </div>
                          <div className="text-slate-500 truncate max-w-[220px]">
                            {req.items.map((i) => i.equipmentName).join(', ')}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {formatThaiDate(req.borrowDate)}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {formatThaiDate(summary.dispatchedDate)}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {formatThaiDate(summary.returnedDate)}
                        </td>
                        <td className="py-3 px-4">
                          <BorrowRequestStatusBadge
                            status={summary.status}
                            text={summary.statusText}
                          />
                        </td>
                        {onPrintSlip && (
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => onPrintSlip(req)}
                              aria-label={`พิมพ์ใบยืม ${req.requestCode}`}
                              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-[#EFFAF7] hover:border-[#B5E5DA] hover:text-[#0D7A6E] text-xs font-medium text-slate-600 inline-flex items-center gap-1.5 transition-colors"
                            >
                              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                              พิมพ์
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Mobile Profile Drawer */}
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
