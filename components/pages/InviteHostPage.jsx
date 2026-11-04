'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useIsMobile } from '@/lib/hooks/useIsMobile';
import { TopNav } from '@/components/layout/TopNav';
import { Sidebar } from '@/components/layout/Sidebar';
import { C } from '@/lib/constants';

const POLL_INTERVAL_MS = 2000;

export function InviteHostPage({
  navigate, category, title, matchId, roomName,
  userId, userName, onMatchFound,
}) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const isMobile = useIsMobile();

  const stateRef = useRef(null);
  const link = typeof window !== 'undefined' ? `${window.location.origin}/?join=${matchId}` : '';

  const safeNavigate = useCallback(async (target, props) => {
    const state = stateRef.current;
    if (state) {
      state.stopped = true;
      clearTimeout(state.pollTimer);
    }
    navigate(target, props);
  }, [navigate]);

  useEffect(() => {
    const state = { stopped: false, pollTimer: null };
    stateRef.current = state;

    async function connectToRoom() {
      const params = new URLSearchParams({ room: roomName, name: userName });
      const resp = await fetch(`/api/livekit/token?${params}`);
      if (!resp.ok) throw new Error('Failed to get token');
      const { token } = await resp.json();

      const { Room } = await import('livekit-client');
      const room = new Room({ adaptiveStream: true, dynacast: true });
      await room.connect(process.env.NEXT_PUBLIC_LIVEKIT_URL, token);
      return room;
    }

    async function tick() {
      if (state.stopped) return;
      try {
        const res = await fetch(`/api/matches/${matchId}`);
        if (!res.ok) throw new Error('Could not check invite status');
        const data = await res.json();
        if (state.stopped) return;

        if (data.status === 'active' && (data.guestId || data.guestName)) {
          // A duplicate/stale effect instance (e.g. React StrictMode's
          // dev-only double-invoke) could reach this same branch — only the
          // instance the ref still points to is allowed to actually connect.
          if (stateRef.current !== state) return;
          state.stopped = true;
          const room = await connectToRoom();
          if (stateRef.current !== state) { room.disconnect(); return; }

          // No-account guests (joined via the public invite-link flow) have
          // no opponentId — matchContext.opponentId stays null, which the
          // app uses to skip the post-call rating flow for this match.
          onMatchFound(room, data.guestName || 'Your guest', {
            matchId, opponentId: data.guestId || null, category,
          });
          navigate('debate', { category, statement: title });
          return;
        }

        state.pollTimer = setTimeout(tick, POLL_INTERVAL_MS);
      } catch (err) {
        if (!state.stopped) setError('Could not check invite status. Check your connection and try again.');
        console.error('[InviteHost]', err);
      }
    }

    tick();

    return () => {
      state.stopped = true;
      clearTimeout(state.pollTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchId]);

  async function handleCancel() {
    setCancelling(true);
    try {
      await fetch(`/api/matches/${matchId}/cancel`, { method: 'POST' });
    } catch (_) {}
    safeNavigate('statements', { category });
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (_) {}
  }

  function handleWhatsApp() {
    const text = `Join my conversation on Parleyz: "${title}" — ${link}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  }

  return (
    <div
      className="min-h-screen bg-p-bg"
      style={{ paddingTop: 58, paddingLeft: isMobile ? 0 : 220, paddingBottom: isMobile ? 70 : 0 }}
    >
      <TopNav navigate={safeNavigate} />
      <Sidebar navigate={safeNavigate} activePage="live" />

      <div className={`flex flex-col items-center ${isMobile ? 'p-5 px-4' : 'p-10 px-8'}`}>
        <div className="bg-p-card border border-p-border rounded-2xl w-full max-w-[520px] mb-8 p-7 animate-fade-up">
          <h3 className="text-p-white font-heading text-[18px] font-bold m-0 mb-5 text-center">Your Conversation</h3>
          {[
            { label: 'Topic', value: category },
            { label: 'Title', value: title },
          ].map(({ label, value }, i) => (
            <div
              key={i}
              className="flex justify-between items-start gap-5 py-3 font-sans"
              style={{ borderBottom: i < 1 ? `1px solid ${C.border}` : 'none' }}
            >
              <span className="text-p-gray text-[13px] shrink-0">{label}</span>
              <span className="text-[13px] font-semibold text-right text-p-white">{value}</span>
            </div>
          ))}
        </div>

        {/* Share link card */}
        <div className="bg-p-card border border-p-border rounded-2xl w-full max-w-[520px] mb-10 p-7 animate-fade-up">
          <p className="text-p-gray-light text-[13px] font-sans m-0 mb-3 text-center">
            Share this link with whoever you want to talk to
          </p>
          <div className="flex items-center gap-2 bg-p-input border border-p-border rounded-lg px-3 py-2.5 mb-4">
            <span className="flex-1 text-p-gray-light text-[12px] font-sans truncate">{link}</span>
            <button
              onClick={handleCopy}
              className="shrink-0 px-3 py-1.5 rounded-md text-[12px] font-semibold font-sans border-none cursor-pointer text-p-white"
              style={{ background: copied ? C.green : C.purple }}
            >
              {copied ? '✓ Copied' : 'Copy'}
            </button>
          </div>
          <button
            onClick={handleWhatsApp}
            className="w-full flex items-center justify-center gap-2 font-sans font-semibold text-sm py-3 rounded-[10px] border-none cursor-pointer text-white"
            style={{ background: '#25D366' }}
          >
            Share on WhatsApp
          </button>
        </div>

        {/* Status */}
        {error ? (
          <div className="flex flex-col items-center gap-4 animate-fade-up">
            <p className="text-p-red text-sm font-sans m-0">{error}</p>
            <button
              onClick={() => safeNavigate('statements', { category })}
              className="flex items-center justify-center font-sans font-semibold text-sm py-2.5 px-7 rounded-[10px] border-none cursor-pointer text-p-white bg-p-purple"
            >
              Go Back
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 animate-fade-up">
            <div
              className="w-[52px] h-[52px] rounded-full"
              style={{ border: `3px solid ${C.border}`, borderTopColor: C.purple, animation: 'spin 1s linear infinite' }}
            />
            <p className="text-p-gray-light text-[15px] font-sans m-0">Waiting for your friend to join…</p>
            <button
              onClick={handleCancel}
              disabled={cancelling}
              className="flex items-center justify-center font-sans font-semibold text-sm py-2.5 px-7 rounded-[10px] border-none cursor-pointer text-p-white bg-p-red mt-1 disabled:opacity-60"
            >
              {cancelling ? 'Cancelling…' : 'Cancel'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
