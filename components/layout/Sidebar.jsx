'use client';

import { useIsMobile } from '@/lib/hooks/useIsMobile';
import { MobileBottomNav } from './MobileBottomNav';
import { C, LIVE_DEBATES } from '@/lib/constants';
import { performLogout } from '@/lib/auth/performLogout';
import { useAppAuth } from '@/lib/context/AuthContext';

const NAV_ITEMS = [
  {
    label: 'Home', page: 'categories',
    icon: <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
  },
  {
    label: 'Live Conversations', page: 'live',
    icon: <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>,
  },
];

const ACCENT_COLORS = ['#7c3aed', '#065f46', '#1e3a5f'];

export function Sidebar({ navigate, activePage, beforeAction }) {
  const isMobile = useIsMobile();
  const { profile } = useAppAuth();
  if (isMobile) return <MobileBottomNav navigate={navigate} activePage={activePage} beforeAction={beforeAction} />;

  const navItems = profile?.is_admin
    ? [...NAV_ITEMS, {
        label: 'Admin', page: 'admin',
        icon: <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M12 2 2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>,
      }]
    : NAV_ITEMS;

  // beforeAction lets a page (e.g. an active Debate Room) gate navigation and
  // logout behind its own confirmation modal — resolves false to abort.
  async function go(page) {
    if (beforeAction && !(await beforeAction())) return;
    navigate(page);
  }

  async function handleLogout() {
    if (beforeAction && !(await beforeAction())) return;
    await performLogout();
  }

  return (
    <div className="fixed top-[58px] left-0 bottom-0 flex flex-col py-5 z-50 border-r border-p-border bg-p-sidebar"
      style={{ width: 220 }}>

      {/* Main nav */}
      <div className="flex flex-col gap-1 px-3.5">
        {navItems.map(({ label, page, icon }) => {
          const active = activePage === page;
          return (
            <button
              key={label}
              onClick={() => go(page)}
              className="flex items-center gap-2.5 px-3 py-[9px] rounded-lg text-[13px] font-sans border-none cursor-pointer transition-colors"
              style={{
                background: active ? `${C.purple}22` : 'transparent',
                color:      active ? C.purpleLight : C.grayLight,
              }}
            >
              <span style={{ color: 'inherit' }}>{icon}</span>
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Live now section */}
      <div className="mx-3.5 mt-5 mb-2.5 pt-4 border-t border-p-border">
        <div className="text-[10px] font-bold text-p-gray tracking-[0.1em] mb-3 pl-1">
          TOP LIVE NOW
        </div>
        {LIVE_DEBATES.map((d, i) => (
          <div
            key={i}
            onClick={() => go('live')}
            className="flex items-center gap-2.5 p-2 rounded-lg cursor-pointer mb-1 transition-colors hover:bg-white/5"
          >
            <div
              className="relative flex items-center justify-center shrink-0 text-[11px] font-bold text-p-white rounded-lg"
              style={{ width: 32, height: 32, background: `linear-gradient(135deg, ${ACCENT_COLORS[i]}, #111)` }}
            >
              {d.name[0]}
              <div className="absolute -top-[3px] -right-[3px] w-2 h-2 bg-p-red rounded-full border-[1.5px]"
                style={{ borderColor: C.bgSidebar }} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[11px] font-semibold text-p-white truncate">{d.name}</div>
              <div className="text-[10px] text-p-gray truncate">{d.sub}</div>
            </div>
            <div className="flex items-center gap-1 shrink-0 text-[10px] text-p-gray-light font-semibold">
              <svg width="10" height="10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
              </svg>
              {d.viewers}
            </div>
          </div>
        ))}
      </div>

      <div className="flex-1" />

      {/* Logout */}
      <div className="px-3.5">
        <button
          onClick={handleLogout}
          className="flex items-center justify-center gap-2.5 px-3 py-[9px] rounded-lg text-[13px] font-sans font-semibold text-p-white bg-p-purple border-none cursor-pointer w-full"
          style={{ boxShadow: `0 0 16px ${C.purple}44` }}
        >
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
}
