import React, { useState } from 'react';
import { Search, ShieldCheck, UserCheck } from 'lucide-react';
import { UserAccount, UserRole } from '../types/equipment';
import { filterUsers } from '../utils/borrowLogic';

interface AdminUsersViewProps {
  users: UserAccount[];
  currentUser: UserAccount;
  onChangeUserRole: (targetUserId: string, nextRole: UserRole) => void;
}

const ROLE_TABS: { id: UserRole | 'all'; label: string }[] = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: UserRole.USER, label: 'ผู้ใช้งานทั่วไป' },
  { id: UserRole.ADMIN, label: 'ผู้ดูแลระบบ' },
];

export function AdminUsersView({
  users,
  currentUser,
  onChangeUserRole,
}: AdminUsersViewProps) {
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');

  const filtered = filterUsers(users, query, roleFilter);
  const adminCount = users.filter((u) => u.role === UserRole.ADMIN).length;
  const userCount = users.filter((u) => u.role === UserRole.USER).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            จัดการผู้ใช้งาน
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            ตรวจสอบรายชื่อบุคลากรในระบบ และกำหนดสิทธิ์การเข้าถึงระหว่างผู้ใช้งานทั่วไปกับผู้ดูแลระบบ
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
            aria-label="ค้นหาชื่อหรือหน่วยงานผู้ใช้งาน"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาชื่อ-นามสกุล หน่วยงาน อีเมล..."
            className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
          />
        </div>
      </div>

      {/* Role Filter Tabs + Summary Counts */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
          role="tablist"
          aria-label="กรองตามสิทธิ์การใช้งาน"
        >
          {ROLE_TABS.map((tab) => {
            const active = roleFilter === tab.id;
            const count =
              tab.id === 'all'
                ? users.length
                : tab.id === UserRole.ADMIN
                  ? adminCount
                  : userCount;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setRoleFilter(tab.id)}
                className={`px-4 py-2 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 border inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#0D7A6E] text-white border-[#0D7A6E]'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <span className="text-xs text-slate-500 tabular-nums">
          แสดง {filtered.length} จาก {users.length} บัญชี
        </span>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
            ไม่พบรายชื่อผู้ใช้งานที่ตรงกับเงื่อนไข
          </div>
        ) : (
          filtered.map((account) => {
            const isSelf = account.id === currentUser.id;
            const isAdmin = account.role === UserRole.ADMIN;
            return (
              <article
                key={account.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${
                        isAdmin
                          ? 'bg-[#E6F6F3] text-[#0D7A6E]'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {account.name.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm font-bold text-slate-900 truncate">
                        {account.name}
                      </h2>
                      <p className="text-xs text-slate-500 truncate">{account.email}</p>
                    </div>
                  </div>
                  {isSelf && (
                    <span className="px-2 py-0.5 rounded-full bg-[#EFFAF7] text-[#0D7A6E] text-[10px] font-semibold shrink-0">
                      บัญชีของคุณ
                    </span>
                  )}
                </div>

                <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-100">
                  <div>หน่วยงาน: {account.department}</div>
                  <div className="tabular-nums">เบอร์โทร (ภายใน): {account.phone}</div>
                </div>

                <div className="pt-1">
                  <label
                    htmlFor={`mobile-role-${account.id}`}
                    className="block text-[11px] font-medium text-slate-500 mb-1"
                  >
                    สิทธิ์การใช้งาน
                  </label>
                  <select
                    id={`mobile-role-${account.id}`}
                    aria-label={`เปลี่ยนสิทธิ์ของ ${account.name}`}
                    value={account.role}
                    disabled={isSelf}
                    onChange={(e) =>
                      onChangeUserRole(account.id, e.target.value as UserRole)
                    }
                    className={`w-full h-10 px-3 rounded-xl border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E] ${
                      isSelf
                        ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-white border-slate-200 text-slate-800'
                    }`}
                  >
                    <option value={UserRole.USER}>ผู้ใช้งานทั่วไป (user)</option>
                    <option value={UserRole.ADMIN}>ผู้ดูแลระบบ (admin)</option>
                  </select>
                  {isSelf && (
                    <p className="text-[11px] text-slate-400 mt-1">
                      ไม่สามารถลดสิทธิ์บัญชีผู้ดูแลระบบที่กำลังใช้งานอยู่ได้
                    </p>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Desktop Full-Screen Table */}
      <div className="hidden md:block bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            ไม่พบรายชื่อผู้ใช้งานที่ตรงกับเงื่อนไข
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">ชื่อ-นามสกุล</th>
                  <th className="py-3 px-4">อีเมล</th>
                  <th className="py-3 px-4">หน่วยงาน</th>
                  <th className="py-3 px-4 whitespace-nowrap">เบอร์โทร (ภายใน)</th>
                  <th className="py-3 px-4 whitespace-nowrap">สิทธิ์การใช้งาน</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {filtered.map((account) => {
                  const isSelf = account.id === currentUser.id;
                  const isAdmin = account.role === UserRole.ADMIN;
                  return (
                    <tr key={account.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                              isAdmin
                                ? 'bg-[#E6F6F3] text-[#0D7A6E]'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {account.name.charAt(0)}
                          </div>
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-semibold text-slate-900 truncate">
                              {account.name}
                            </span>
                            {isSelf && (
                              <span className="px-2 py-0.5 rounded-full bg-[#EFFAF7] text-[#0D7A6E] text-[10px] font-semibold whitespace-nowrap">
                                บัญชีของคุณ
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">{account.email}</td>
                      <td className="py-3.5 px-4 text-xs text-slate-700">{account.department}</td>
                      <td className="py-3.5 px-4 text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {account.phone}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-2.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
                              isAdmin
                                ? 'bg-[#E6F6F3] text-[#0D7A6E]'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {isAdmin ? (
                              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            {isAdmin ? 'ผู้ดูแลระบบ' : 'ผู้ใช้งานทั่วไป'}
                          </span>
                          <select
                            aria-label={`สิทธิ์การใช้งานของ ${account.name}`}
                            value={account.role}
                            disabled={isSelf}
                            title={
                              isSelf
                                ? 'ไม่สามารถลดสิทธิ์บัญชีผู้ดูแลระบบของตนเองได้'
                                : 'เปลี่ยนสิทธิ์การใช้งาน'
                            }
                            onChange={(e) =>
                              onChangeUserRole(account.id, e.target.value as UserRole)
                            }
                            className={`h-8 px-2.5 rounded-lg border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E] ${
                              isSelf
                                ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                            }`}
                          >
                            <option value={UserRole.USER}>user (ผู้ใช้งานทั่วไป)</option>
                            <option value={UserRole.ADMIN}>admin (ผู้ดูแลระบบ)</option>
                          </select>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
