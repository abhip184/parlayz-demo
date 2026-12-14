'use client';

import { C } from '@/lib/constants';
import { performLogout } from '@/lib/auth/performLogout';
import { useAppAuth } from '@/lib/context/AuthContext';

const ITEMS = [
  {
    label: 'Home', page: 'categories',
    icon: <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
  },
  {
    label: 'Live', page: 'live',
    icon: <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>,
  },
];

const ADMIN_ITEM = {
  label: 'Admin', page: 'admin',
  icon: <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M12 2 2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>,
};

const LOGOUT_ICON = (
  <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
  </svg>
);

export function MobileBottomNav({ navigate, activePage, beforeAction }) {
  const { profile } = useAppAuth();
  const items = profile?.is_admin ? [...ITEMS, ADMIN_ITEM] : ITEMS;

  async function go(page) {
    if (beforeAction && !(await beforeAction())) return;
    navigate(page);
  }

  async function handleLogout() {
    if (beforeAction && !(await beforeAction())) return;
    await performLogout();
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[100] flex items-center border-t border-p-border bg-p-sidebar"
      style={{ height: 58, paddingBottom: 'env(safe-area-inset-bottom)' }}>
      {items.map(({ label, page, icon }) => {
        const active = activePage === page;
        return (
          <button
            key={page}
            onClick={() => go(page)}
            className="flex flex-1 flex-col items-center justify-center gap-[3px] h-full bg-transparent border-none cursor-pointer"
            style={{ color: active ? C.purpleLight : C.gray }}
          >
            <span style={{ color: 'inherit' }}>{icon}</span>
            <span className="text-[10px] font-semibold font-sans" style={{ color: 'inherit' }}>{label}</span>
          </button>
        );
      })}
      <button
        onClick={handleLogout}
        className="flex flex-1 flex-col items-center justify-center gap-[3px] h-full bg-transparent border-none cursor-pointer"
        style={{ color: C.purpleLight }}
      >
        <span style={{ color: 'inherit' }}>{LOGOUT_ICON}</span>
        <span className="text-[10px] font-semibold font-sans" style={{ color: 'inherit' }}>Logout</span>
      </button>
    </div>
  );
}
