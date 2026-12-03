/* From Uiverse.io by cf2-exe - https://uiverse.io/cf2-exe/silly-panda-87 | MIT License, Copyright (c) 3bdel3ziz-T (3bdel3zizT), cf2-exe */
import React from 'react';

export interface MobileDockItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badgeCount?: number;
}

interface MobileBottomDockProps {
  name: string;
  ariaLabel: string;
  items: MobileDockItem[];
  activeId: string;
  onSelect: (id: string) => void;
}

export function MobileBottomDock({
  name,
  ariaLabel,
  items,
  activeId,
  onSelect,
}: MobileBottomDockProps) {
  return (
    <nav
      aria-label={ariaLabel}
      className="md:hidden fixed bottom-3 left-3 right-3 z-40 pb-safe pointer-events-none"
    >
      <div className="pointer-events-auto max-w-md mx-auto flex justify-center items-center relative transition-all duration-[450ms] ease-in-out w-full">
        <div className="border border-solid border-[#0D7A6E]/25 w-full ease-in-out duration-500 rounded-2xl flex items-center p-1 gap-0.5 shadow-lg shadow-[#0D7A6E]/15 bg-white/95 backdrop-blur-md">
          {items.map((item) => {
            const isActive = activeId === item.id;
            const inputId = `${name}-${item.id}`;
            return (
              <label
                key={item.id}
                htmlFor={inputId}
                className="has-[:checked]:shadow-md has-[:checked]:shadow-[#0D7A6E]/15 has-[:checked]:bg-[#EFFAF7] has-[:checked]:border-[#0D7A6E]/30 has-[:checked]:border relative flex-1 min-w-0 h-15 px-0.5 py-2 ease-in-out duration-300 border border-transparent group flex flex-col gap-1 items-center justify-center text-slate-500 rounded-xl cursor-pointer select-none"
              >
                <input
                  id={inputId}
                  name={name}
                  type="radio"
                  checked={isActive}
                  onChange={() => onSelect(item.id)}
                  className="sr-only peer/expand"
                />
                <span className="relative flex items-center justify-center text-slate-500 group-hover:scale-110 group-hover:text-[#0D7A6E] peer-checked/expand:text-[#0D7A6E] peer-checked/expand:scale-110 ease-in-out duration-300">
                  {item.icon}
                </span>
                <span className="text-[10px] leading-none whitespace-nowrap font-medium text-slate-500 group-hover:text-[#0D7A6E] peer-checked/expand:text-[#0D7A6E] peer-checked/expand:font-semibold transition-colors duration-300 truncate max-w-full">
                  {item.label}
                </span>
                {item.badgeCount !== undefined && item.badgeCount > 0 && (
                  <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums shadow-xs">
                    {item.badgeCount}
                  </span>
                )}
              </label>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
