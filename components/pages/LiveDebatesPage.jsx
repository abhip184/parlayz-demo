'use client';

import { useIsMobile } from '@/lib/hooks/useIsMobile';
import { TopNav } from '@/components/layout/TopNav';
import { Sidebar } from '@/components/layout/Sidebar';
import { C, LIVE_DEBATES } from '@/lib/constants';

const ACCENT_COLORS = ['#7c3aed', '#065f46', '#1e3a5f'];

export function LiveDebatesPage({ navigate }) {
  const isMobile = useIsMobile();

  return (
    <div
      className="min-h-screen bg-p-bg"
      style={{ paddingTop: 58, paddingLeft: isMobile ? 0 : 220, paddingBottom: isMobile ? 70 : 0 }}
    >
      <TopNav navigate={navigate} />
      <Sidebar navigate={navigate} activePage="live" />

      <div className={isMobile ? 'p-5 px-4' : 'p-9 px-8'}>
        <h1
          className="text-p-white font-heading font-bold m-0 mb-2 animate-fade-up"
          style={{ fontSize: isMobile ? 20 : 26 }}
        >
          Live Conversations
        </h1>
        <p className="text-p-gray text-sm font-sans m-0 mb-7 animate-fade-up" style={{ animationDelay: '0.05s' }}>
          Spectating live conversations is coming soon. Here's a preview of what's live right now.
        </p>

        <div
          className="flex flex-col gap-3 animate-fade-up"
          style={{ maxWidth: 560, animationDelay: '0.1s' }}
        >
          {LIVE_DEBATES.map((d, i) => (
            <div
              key={i}
              className="flex items-center gap-3.5 p-4 rounded-2xl border border-p-border"
              style={{ background: C.bgCard }}
            >
              <div
                className="relative flex items-center justify-center shrink-0 text-base font-bold text-p-white rounded-xl"
                style={{ width: 44, height: 44, background: `linear-gradient(135deg, ${ACCENT_COLORS[i % ACCENT_COLORS.length]}, #111)` }}
              >
                {d.name[0]}
                <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-p-red rounded-full border-2" style={{ borderColor: C.bgCard }} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-p-white font-semibold text-sm font-sans truncate">{d.name}</div>
                <div className="text-p-gray text-xs font-sans truncate">{d.sub}</div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0 text-xs text-p-gray-light font-semibold font-sans">
                <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                </svg>
                {d.viewers}
              </div>
            </div>
          ))}
        </div>

        <button
          onClick={() => navigate('categories')}
          className="mt-7 px-5 py-3 rounded-lg bg-p-purple text-p-white text-sm font-semibold font-sans border-none cursor-pointer animate-fade-up"
          style={{ boxShadow: `0 0 16px ${C.purple}44`, animationDelay: '0.15s' }}
        >
          Start your own conversation
        </button>
      </div>
    </div>
  );
}
