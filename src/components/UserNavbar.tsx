import React from 'react';
import {
  Box,
  History,
  Home,
  LogOut,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { UserAccount, UserRole, UserTab } from '../types/equipment';
import { MobileBottomDock } from './MobileBottomDock';

interface UserNavbarProps {
  activeTab: UserTab;
  onSelectTab: (tab: UserTab) => void;
  user: UserAccount;
  onSwitchToAdmin: () => void;
  onOpenProfileSettings: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  onLogout: () => void;
  hideMobileBottomNav?: boolean;
  children: React.ReactNode;
}

export function UserNavbar({
  activeTab,
  onSelectTab,
  user,
  onSwitchToAdmin,
  onOpenProfileSettings,
  onRefresh,
  isRefreshing = false,
  onLogout,
  hideMobileBottomNav = false,
  children,
}: UserNavbarProps) {
  const navItems: { id: Exclude<UserTab, 'confirm'>; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'หน้าหลัก', icon: <Home className="w-5 h-5" /> },
    { id: 'borrow', label: 'ยืมอุปกรณ์', icon: <Box className="w-5 h-5" /> },
    { id: 'history', label: 'ประวัติการยืม-คืน', icon: <History className="w-5 h-5" /> },
  ];

  const mobileNavItems: { id: Exclude<UserTab, 'confirm'>; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'หน้าหลัก', icon: <Home className="w-5 h-5" /> },
    { id: 'borrow', label: 'ยืมอุปกรณ์', icon: <Box className="w-5 h-5" /> },
    { id: 'history', label: 'ประวัติ', icon: <History className="w-5 h-5" /> },
  ];

  const resolvedTab = activeTab === 'confirm' ? 'borrow' : activeTab;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col md:flex-row">
      {/* Desktop Left Sidebar (Modern SaaS Dashboard) */}
      <aside
        aria-label="แถบเมนูด้านข้างผู้ใช้งาน"
        className="hidden md:flex md:flex-col md:justify-between w-64 shrink-0 bg-white border-r border-slate-200 h-screen sticky top-0"
      >
        <div className="flex flex-col min-h-0">
          {/* Brand Header + Refresh */}
          <div className="px-5 py-5 border-b border-slate-100 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onSelectTab('home')}
              className="flex items-center gap-3 text-left min-w-0 flex-1 group"
            >
              <span className="w-9 h-9 rounded-xl bg-[#0D7A6E] text-white flex items-center justify-center shrink-0">
                <Plus className="w-5 h-5" strokeWidth={2.5} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold tracking-tight text-slate-900 truncate">
                  โสตทัศนศึกษา
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  รพ.สมเด็จพระเจ้าตากสินมหาราช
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

          {/* Primary Action Button */}
          <div className="px-4 pt-4 pb-2">
            <button
              type="button"
              onClick={() => onSelectTab('borrow')}
              className="w-full h-10 px-3.5 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              ทำรายการยืมอุปกรณ์
            </button>
          </div>

          {/* Vertical Navigation */}
          <nav className="px-3 py-3 space-y-1" aria-label="เมนูหลักผู้ใช้งาน">
            {navItems.map((item) => {
              const isActive = resolvedTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors text-left ${
                    isActive
                      ? 'bg-[#EFFAF7] text-[#0D7A6E] font-semibold'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium'
                  }`}
                >
                  <span className={isActive ? 'text-[#0D7A6E]' : 'text-slate-400'}>
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom User Profile & Role Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50/50 space-y-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#E6F6F3] text-[#0D7A6E] flex items-center justify-center font-bold text-sm shrink-0">
              {user.name.charAt(0)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-slate-900 truncate">{user.name}</div>
              <div className="text-[11px] font-medium text-[#0D7A6E] truncate">
                {user.role === UserRole.ADMIN ? 'ผู้ดูแลระบบ (Admin)' : 'ผู้ใช้งานทั่วไป (User)'}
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

            {user.role === UserRole.ADMIN && (
              <button
                type="button"
                onClick={onSwitchToAdmin}
                className="w-full h-9 px-3 rounded-xl border border-[#C6EAE1] bg-[#EFFAF7] hover:bg-[#E1F5EF] text-xs font-semibold text-[#0D7A6E] inline-flex items-center gap-2 transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">สลับเป็นโหมดผู้ดูแลระบบ</span>
              </button>
            )}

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

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 pb-28 md:pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-2 md:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Floating Pill Bottom Navigation Dock for User */}
      {!hideMobileBottomNav && (
        <MobileBottomDock
          name="user-mobile-dock"
          ariaLabel="แถบนำทางล่าง"
          activeId={resolvedTab}
          onSelect={(id) => onSelectTab(id as UserTab)}
          items={mobileNavItems}
        />
      )}
    </div>
  );
}
