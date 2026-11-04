'use client';

import { useIsMobile } from '@/lib/hooks/useIsMobile';
import { Logo } from './Logo';
import { C } from '@/lib/constants';
import { useAppAuth } from '@/lib/context/AuthContext';

export function TopNav({ navigate: navProp }) {
  const isMobile = useIsMobile();
  const { user, profile, navigate: ctxNav } = useAppAuth();
  const navigate = navProp ?? ctxNav;

  const initial = (profile?.username ?? user?.email ?? 'U')[0].toUpperCase();
  const avatarUrl = profile?.avatar_url;

  return (
    <div className="fixed top-0 left-0 right-0 z-[100] flex items-center gap-4 px-5 border-b border-p-border bg-p-sidebar"
      style={{ height: 58 }}>

      {/* Brand */}
      <div
        className="clickable shrink-0 cursor-pointer"
        style={{ minWidth: isMobile ? 'auto' : 160 }}
        onClick={() => navigate('categories')}
      >
        <Logo size={26} textSize={isMobile ? 15 : 17} />
      </div>

      {/* Search bar — desktop only */}
      {!isMobile && (
        <div className="flex flex-1 justify-center">
          <div className="flex items-center gap-2.5 bg-p-input rounded-lg px-3.5 py-2 border border-p-border w-full max-w-[440px]">
            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#6b7280" strokeWidth="2">
              <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
            </svg>
            <input
              placeholder="Search topics, conversations, users..."
              className="bg-transparent border-none outline-none text-p-gray-light text-[13px] font-sans w-full"
            />
          </div>
        </div>
      )}

      {isMobile && <div className="flex-1" />}

      {/* Right actions */}
      <div className={`flex items-center ${isMobile ? 'gap-1.5' : 'gap-2.5'} justify-end`}>
        {!isMobile && (
          <>
            {[
              { key: 'bell',     onClick: undefined,                    icon: <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke={C.gray} strokeWidth="1.8"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg> },
              { key: 'settings', onClick: () => navigate('settings'),   icon: <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke={C.gray} strokeWidth="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg> },
              { key: 'users',    onClick: undefined,                    icon: <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke={C.gray} strokeWidth="1.8"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg> },
            ].map(({ key, onClick, icon }) => (
              <button
                key={key}
                onClick={onClick}
                className="flex items-center justify-center w-[34px] h-[34px] bg-p-input border border-p-border rounded-lg cursor-pointer"
              >
                {icon}
              </button>
            ))}
          </>
        )}

        {/* Avatar — navigates to profile */}
        <button
          onClick={() => navigate('profile')}
          className="flex items-center justify-center w-[34px] h-[34px] rounded-full overflow-hidden border border-p-border cursor-pointer bg-transparent p-0"
          title={profile?.username ?? 'Profile'}
        >
          {avatarUrl ? (
            <img src={avatarUrl} alt="avatar" className="w-full h-full object-cover" />
          ) : (
            <div
              className="w-full h-full flex items-center justify-center text-[13px] font-bold text-p-white"
              style={{ background: `linear-gradient(135deg, #7c3aed, #065f46)` }}
            >
              {initial}
            </div>
          )}
        </button>
      </div>
    </div>
  );
}
