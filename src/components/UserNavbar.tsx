import React, { useEffect, useRef, useState } from 'react';
import { Box, ChevronDown, History, Home, LogOut, Plus, ShieldCheck, User } from 'lucide-react';
import { UserAccount, UserRole, UserTab } from '../types/equipment';

interface UserNavbarProps {
  activeTab: UserTab;
  onSelectTab: (tab: UserTab) => void;
  user: UserAccount;
  onSwitchToAdmin: () => void;
  onLogout: () => void;
  hideMobileBottomNav?: boolean;
}

export function UserNavbar({
  activeTab,
  onSelectTab,
  user,
  onSwitchToAdmin,
  onLogout,
  hideMobileBottomNav = false,
}: UserNavbarProps) {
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

  const navItems: { id: Exclude<UserTab, 'confirm'>; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'หน้าหลัก', icon: <Home className="w-5 h-5" /> },
    { id: 'borrow', label: 'ยืมอุปกรณ์', icon: <Box className="w-5 h-5" /> },
    { id: 'history', label: 'ประวัติ', icon: <History className="w-5 h-5" /> },
  ];

  const resolvedTab = activeTab === 'confirm' ? 'borrow' : activeTab;

  return (
    <>
      {/* Desktop Top Navbar (3-zone contract) */}
      <header className="hidden md:block sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Title (single line) */}
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-xl bg-[#E6F6F3] text-[#0D7A6E] flex items-center justify-center">
              <Plus className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
            </span>
            <span className="text-base font-bold tracking-tight text-slate-900">
              โสตทัศนศึกษา · รพ.สมเด็จพระเจ้าตากสินมหาราช
            </span>
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="flex items-center gap-7" aria-label="เมนูหลักผู้ใช้งาน">
            {navItems.map((item) => {
              const isActive = resolvedTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[#0D7A6E] font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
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

          {/* Zone 3: Primary Account Action */}
          <div className="relative shrink-0" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="flex items-center gap-2.5 h-10 pl-2 pr-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <span className="w-7 h-7 rounded-full bg-[#E6F6F3] text-[#0D7A6E] flex items-center justify-center">
                <User className="w-4 h-4" aria-hidden="true" />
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
                  <div className="text-xs text-slate-500 truncate">{user.department}</div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    เบอร์โทร (ภายใน): {user.phone}
                  </div>
                  <div className="text-xs text-slate-400 truncate">{user.email}</div>
                </div>
                {user.role === UserRole.ADMIN && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onSwitchToAdmin();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-700 hover:bg-[#EFFAF7] hover:text-[#0D7A6E] transition-colors text-left"
                  >
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    สลับเป็นมุมมองผู้ดูแลระบบ (Admin)
                  </button>
                )}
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

      {/* Mobile Fixed Bottom Navigation Bar */}
      {!hideMobileBottomNav && (
        <nav
          aria-label="แถบนำทางล่าง"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
        >
          <div className="grid grid-cols-3 h-16 items-center">
            {navItems.map((item) => {
              const isActive = resolvedTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
                    isActive ? 'text-[#0D7A6E]' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span
                    className={`px-3 py-1 rounded-xl transition-colors ${
                      isActive ? 'bg-[#E6F6F3]' : 'bg-transparent'
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span className="text-[11px] font-medium leading-none">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </>
  );
}
