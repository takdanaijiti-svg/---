import React, { useEffect, useRef, useState } from 'react';
import {
  Boxes,
  ChevronDown,
  ClipboardList,
  History,
  LayoutDashboard,
  LogOut,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { AdminTab, UserAccount } from '../types/equipment';
import { MobileBottomDock } from './MobileBottomDock';

interface AdminLayoutProps {
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  user: UserAccount;
  pendingCount: number;
  onSwitchToUser: () => void;
  onOpenProfileSettings: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  onLogout: () => void;
  children: React.ReactNode;
}

const ADMIN_NAV_ITEMS: {
  id: AdminTab;
  label: string;
  mobileLabel: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'overview',
    label: 'ภาพรวมระบบ',
    mobileLabel: 'ภาพรวม',
    icon: <LayoutDashboard className="w-5 h-5" />,
  },
  {
    id: 'requests',
    label: 'จัดการคำขอยืม-คืน',
    mobileLabel: 'คำขอยืม',
    icon: <ClipboardList className="w-5 h-5" />,
  },
  {
    id: 'inventory',
    label: 'คลังอุปกรณ์โสตฯ',
    mobileLabel: 'คลัง',
    icon: <Boxes className="w-5 h-5" />,
  },
  {
    id: 'history',
    label: 'ประวัติและรายงาน',
    mobileLabel: 'ประวัติ',
    icon: <History className="w-5 h-5" />,
  },
  {
    id: 'users',
    label: 'จัดการผู้ใช้งาน',
    mobileLabel: 'ผู้ใช้งาน',
    icon: <Users className="w-5 h-5" />,
  },
];

export function AdminLayout({
  activeTab,
  onSelectTab,
  user,
  pendingCount,
  onSwitchToUser,
  onOpenProfileSettings,
  onRefresh,
  isRefreshing = false,
  onLogout,
  children,
}: AdminLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col md:flex-row">
      {/* Desktop Left Sidebar (Modern SaaS Admin Dashboard) */}
      <aside
        aria-label="แถบเมนูด้านข้างผู้ดูแลระบบ"
        className="hidden md:flex md:flex-col md:justify-between w-64 shrink-0 bg-white border-r border-slate-200 h-screen sticky top-0"
      >
        <div className="flex flex-col min-h-0">
          {/* Brand Header + Refresh */}
          <div className="px-5 py-5 border-b border-slate-100 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onSelectTab('overview')}
              className="flex items-center gap-3 text-left min-w-0 flex-1"
            >
              <span className="w-9 h-9 rounded-xl bg-[#0D7A6E] text-white flex items-center justify-center shrink-0">
                <Plus className="w-5 h-5" strokeWidth={2.5} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold tracking-tight text-slate-900 truncate">
                  โสตทัศนศึกษา
                </div>
                <div className="text-[11px] font-medium text-[#0D7A6E] truncate">
                  ศูนย์จัดการระบบ (Admin)
                </div>
              </div>
            </button>
            {onRefresh && (
              <button
                type="button"
                aria-label="รีเฟรชข้อมูลล่าสุด"
                title="รีเฟรชข้อมูลล่าสุด"
                disabled={isRefreshing}
                onClick={onRefresh}
                className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-[#0D7A6E] flex items-center justify-center shrink-0 transition-colors disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#0D7A6E]' : ''}`}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>

          {/* Vertical Navigation Links */}
          <nav className="px-3 py-4 space-y-1 overflow-y-auto" aria-label="เมนูผู้ดูแลระบบ">
            {ADMIN_NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm transition-colors text-left ${
                    isActive
                      ? 'bg-[#EFFAF7] text-[#0D7A6E] font-semibold'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className={isActive ? 'text-[#0D7A6E]' : 'text-slate-400'}>
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'requests' && pendingCount > 0 && (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-md bg-amber-100 text-amber-800 text-[11px] font-bold inline-flex items-center justify-center tabular-nums shrink-0">
                      {pendingCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Admin Profile & Role Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50/50 space-y-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#E6F6F3] text-[#0D7A6E] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-slate-900 truncate">{user.name}</div>
              <div className="text-[11px] font-medium text-[#0D7A6E] truncate">
                ผู้ดูแลระบบ (Admin)
              </div>
              <div className="text-[11px] text-slate-500 truncate">{user.department}</div>
            </div>
          </div>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={onOpenProfileSettings}
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-2 transition-colors"
            >
              <Settings className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
              <span className="truncate">ตั้งค่าโปรไฟล์ / หน่วยงาน</span>
            </button>

            <button
              type="button"
              onClick={onSwitchToUser}
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-[#EFFAF7] hover:border-[#C6EAE1] hover:text-[#0D7A6E] text-xs font-medium text-slate-700 inline-flex items-center gap-2 transition-colors"
            >
              <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">สลับเป็นโหมดผู้ใช้งาน (User)</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-xs font-medium text-slate-600 inline-flex items-center gap-2 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>ออกจากระบบ</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header for Admin */}
      <header className="md:hidden bg-white border-b border-slate-200 px-4 h-14 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-[#0D7A6E] text-white flex items-center justify-center shrink-0">
            <Plus className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900 truncate">ผู้ดูแลระบบโสตฯ</div>
          </div>
        </div>

        {/* Consolidated Mobile Profile Dropdown Menu */}
        <div className="relative shrink-0" ref={mobileMenuRef}>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-haspopup="menu"
            aria-label="เปิดเมนูโปรไฟล์ผู้ดูแลระบบ"
            className="h-9 pl-1.5 pr-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 inline-flex items-center gap-2 transition-colors"
          >
            <span className="w-6 h-6 rounded-lg bg-[#E6F6F3] text-[#0D7A6E] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <span className="text-xs font-semibold text-slate-800 max-w-[100px] truncate">
              {user.name.split(' ')[0]}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                mobileMenuOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {mobileMenuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-2xl shadow-lg p-2 space-y-1 z-50"
            >
              <div className="px-3 py-2.5 border-b border-slate-100 space-y-0.5">
                <div className="text-sm font-semibold text-slate-900 truncate">{user.name}</div>
                <div className="text-xs font-medium text-[#0D7A6E] truncate">
                  ผู้ดูแลระบบ · {user.department}
                </div>
                <div className="text-[11px] text-slate-400 truncate">{user.email}</div>
              </div>

              {onRefresh && (
                <button
                  type="button"
                  role="menuitem"
                  disabled={isRefreshing}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onRefresh();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors text-left disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-4 h-4 text-slate-500 shrink-0 ${
                      isRefreshing ? 'animate-spin text-[#0D7A6E]' : ''
                    }`}
                    aria-hidden="true"
                  />
                  <span>รีเฟรชข้อมูลล่าสุด</span>
                </button>
              )}

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenProfileSettings();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors text-left"
              >
                <Settings className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                <span>ตั้งค่าโปรไฟล์ / หน่วยงาน</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSwitchToUser();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-700 hover:bg-[#EFFAF7] hover:text-[#0D7A6E] transition-colors text-left"
              >
                <UserCheck className="w-4 h-4 text-[#0D7A6E] shrink-0" aria-hidden="true" />
                <span>สลับเป็นโหมดผู้ยืม (User)</span>
              </button>

              <div className="pt-1 mt-1 border-t border-slate-100">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onLogout();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors text-left"
                >
                  <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>ออกจากระบบ</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Content Viewport */}
      <main className="flex-1 min-w-0 pb-28 md:pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-2 md:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Floating Pill Bottom Navigation Dock for Admin */}
      <MobileBottomDock
        name="admin-mobile-dock"
        ariaLabel="แถบนำทางผู้ดูแลระบบ"
        activeId={activeTab}
        onSelect={(id) => onSelectTab(id as AdminTab)}
        items={ADMIN_NAV_ITEMS.map((item) => ({
          id: item.id,
          label: item.mobileLabel,
          icon: item.icon,
          badgeCount: item.id === 'requests' ? pendingCount : undefined,
        }))}
      />
    </div>
  );
}
