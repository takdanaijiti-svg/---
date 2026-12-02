import React, { useEffect, useRef, useState } from 'react';
import {
  Boxes,
  ChevronDown,
  ClipboardList,
  History,
  LayoutDashboard,
  LogOut,
  Plus,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { AdminTab, UserAccount } from '../types/equipment';

interface AdminLayoutProps {
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  user: UserAccount;
  pendingCount: number;
  onSwitchToUser: () => void;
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
    mobileLabel: 'คลังอุปกรณ์',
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
  onLogout,
  children,
}: AdminLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Desktop Top Navigation Bar (Consistent with User Navbar) */}
      <header className="hidden md:block sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Title */}
          <button
            type="button"
            onClick={() => onSelectTab('overview')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-xl bg-[#E6F6F3] text-[#0D7A6E] flex items-center justify-center">
              <Plus className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
            </span>
            <span className="text-base font-bold tracking-tight text-slate-900">
              โสตทัศนศึกษา · Admin
            </span>
          </button>

          {/* Zone 2: 5 Admin Top Bar Links */}
          <nav className="flex items-center gap-4 lg:gap-6" aria-label="เมนูผู้ดูแลระบบ">
            {ADMIN_NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                    isActive
                      ? 'text-[#0D7A6E] font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.id === 'requests' && pendingCount > 0 && (
                    <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#0D7A6E] text-white text-[11px] font-semibold inline-flex items-center justify-center tabular-nums">
                      {pendingCount}
                    </span>
                  )}
                  {isActive && (
                    <span
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0D7A6E] rounded-full"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Admin Account Menu */}
          <div className="relative shrink-0" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="flex items-center gap-2.5 h-10 pl-2 pr-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <span className="w-7 h-7 rounded-full bg-[#E6F6F3] text-[#0D7A6E] flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="text-sm font-medium text-slate-800 max-w-[140px] truncate">
                {user.name}
              </span>
              <ChevronDown className="w-4 h-4 text-slate-400" aria-hidden="true" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-2xl shadow-lg p-2 space-y-1 z-50"
              >
                <div className="px-3 py-2.5 border-b border-slate-100 space-y-0.5">
                  <div className="text-sm font-semibold text-slate-900">{user.name}</div>
                  <div className="text-xs text-[#0D7A6E] font-medium">
                    ผู้ดูแลระบบ · {user.department}
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    เบอร์โทร (ภายใน): {user.phone}
                  </div>
                  <div className="text-xs text-slate-400 truncate">{user.email}</div>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onSwitchToUser();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-700 hover:bg-[#EFFAF7] hover:text-[#0D7A6E] transition-colors text-left"
                >
                  <UserCheck className="w-4 h-4" aria-hidden="true" />
                  สลับเป็นมุมมองผู้ใช้งาน (User)
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors text-left"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  ออกจากระบบ
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Top Header for Admin */}
      <header className="md:hidden bg-white border-b border-slate-200 px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-[#E6F6F3] text-[#0D7A6E] flex items-center justify-center shrink-0">
            <Plus className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900 truncate">ผู้ดูแลระบบโสตฯ</div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onSwitchToUser}
            className="h-9 px-3 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            โหมดผู้ยืม
          </button>
          <button
            type="button"
            aria-label="ออกจากระบบ"
            onClick={onLogout}
            className="w-9 h-9 rounded-xl border border-rose-200 text-rose-600 flex items-center justify-center"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Viewport (Same max-w-7xl mx-auto px-6 width as User pages) */}
      <main className="flex-1 min-w-0 pb-24 md:pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-2 md:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Fixed Bottom Navigation Bar for Admin */}
      <nav
        aria-label="แถบนำทางผู้ดูแลระบบ"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {ADMIN_NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
                  isActive ? 'text-[#0D7A6E]' : 'text-slate-500'
                }`}
              >
                <span
                  className={`px-2.5 py-1 rounded-xl ${
                    isActive ? 'bg-[#E6F6F3]' : 'bg-transparent'
                  }`}
                >
                  {item.icon}
                </span>
                <span className="text-[10px] font-medium leading-none">{item.mobileLabel}</span>
                {item.id === 'requests' && pendingCount > 0 && (
                  <span className="absolute top-1.5 right-4 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
