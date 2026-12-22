'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useIsMobile } from '@/lib/hooks/useIsMobile';
import { TopNav } from '@/components/layout/TopNav';
import { Sidebar } from '@/components/layout/Sidebar';
import { C, stanceColor, MAX_QUEUE_WAIT_SECONDS } from '@/lib/constants';

const POLL_INTERVAL_MS = 2000;

// Sends the leave-queue request, first awaiting any poll already in flight so
// a poll that lands at the server *after* this cancel can't revive the row
// back to 'waiting' (find_or_join_match treats any fresh poll as "rejoin").
// Used for in-app navigation (Cancel Search, Home/Sidebar, unmount) where the
// JS context stays alive — a real awaited fetch, so the caller can be sure
// the server has actually finished processing it before moving on.
async function leaveQueueRequest(statementId, inFlightPoll) {
  if (!statementId) return;
  if (inFlightPoll) await inFlightPoll.catch(() => {});
  await fetch('/api/matches/leave-queue', {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ statementId }),
    keepalive: true,
  }).catch(() => {});
}

// Fire-and-forget variant for real browser unload (beforeunload/pagehide),
// where the JS context can be torn down before a normal fetch completes.
// sendBeacon has no completion signal, so it's only safe here — never for
// the in-app paths above, where we need to know the request actually landed.
function leaveQueueBeacon(statementId) {
  if (!statementId || typeof navigator === 'undefined' || !navigator.sendBeacon) return;
  const payload = JSON.stringify({ statementId });
  navigator.sendBeacon('/api/matches/leave-queue', new Blob([payload], { type: 'application/json' }));
}

export function MatchmakingPage({
  navigate, category, statement, statementId, stance, language, timestamp,
  userId, userName, onMatchFound,
}) {
  const [dots, setDots] = useState('');
  const [statusMsg, setStatusMsg] = useState('Connecting to server');
  const [error, setError] = useState(null);
  const [timedOut, setTimedOut] = useState(false);
  const isMobile = useIsMobile();

  // Always points at the *currently active* effect generation's mutable
  // state. React StrictMode double-invokes this effect in dev (mount ->
  // cleanup -> mount again) on the same component instance; a shared ref
  // reset at the top of the effect body would still let a stale ("phantom")
  // generation's in-flight poll act on a flag the real generation just
  // reset. Giving each generation its own plain object via closure (instead
  // of one ref mutated in place) makes that cross-contamination impossible —
  // externally-triggered actions like Cancel Search always read whichever
  // generation is current through this ref.
  const stateRef = useRef(null);

  const safeNavigate = useCallback(async (target, props) => {
    const state = stateRef.current;
    if (state) {
      state.stopped = true;
      clearTimeout(state.pollTimer);
      if (!state.matched) {
        await leaveQueueRequest(statementId, state.inFlightPoll);
        if (state.room) {
          state.room.disconnect().catch(() => {});
          state.room = null;
        }
      }
    }
    navigate(target, props);
  }, [navigate, statementId]);

  useEffect(() => {
    const state = { stopped: false, matched: false, room: null, pollTimer: null, inFlightPoll: null, startedAt: Date.now() };
    stateRef.current = state;

    const dotsTimer = setInterval(() => setDots(d => d.length < 3 ? d + '.' : ''), 500);

    function pollOnce() {
      const promise = fetch('/api/matches/queue', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ statementId, stance: stance?.toLowerCase(), language }),
      }).then(res => {
        if (!res.ok) throw new Error('Matchmaking request failed');
        return res.json();
      });
      state.inFlightPoll = promise.finally(() => { state.inFlightPoll = null; });
      return promise;
    }

    async function connectToRoom(roomName) {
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

      if (Date.now() - state.startedAt > MAX_QUEUE_WAIT_SECONDS * 1000) {
        state.stopped = true;
        clearInterval(dotsTimer);
        await leaveQueueRequest(statementId, state.inFlightPoll);
        setTimedOut(true);
        return;
      }

      try {
        const result = await pollOnce();
        if (state.stopped) return;

        if (result.matched) {
          state.matched = true;
          setStatusMsg('Match found!');
          clearInterval(dotsTimer);

          const room = await connectToRoom(result.room_name);
          if (state.stopped) { room.disconnect(); return; }
          state.room = room;

          onMatchFound(room, result.opponent_username || 'Opponent', {
            matchId:        result.match_id,
            opponentId:     result.opponent_id,
            // DB returns lowercase ('agree'/'disagree'/'neutral') — the UI
            // convention everywhere else is capitalized ('Agree'/'Neutral').
            opponentStance: result.opponent_stance
              ? result.opponent_stance[0].toUpperCase() + result.opponent_stance.slice(1)
              : null,
            category,
          });

          setTimeout(() => {
            if (!state.stopped) {
              navigate('debate', {
                category, statement, statementId, stance, language, timestamp,
              });
            }
          }, 900);
          return;
        }

        setStatusMsg('Finding Conversation');
        state.pollTimer = setTimeout(tick, POLL_INTERVAL_MS);
      } catch (err) {
        if (!state.stopped) setError('Could not connect. Check your internet and try again.');
        console.error('[Matchmaking]', err);
      }
    }

    tick();

    return () => {
      state.stopped = true;
      clearInterval(dotsTimer);
      clearTimeout(state.pollTimer);
      if (!state.matched) {
        leaveQueueRequest(statementId, state.inFlightPoll);
        if (state.room) {
          state.room.disconnect();
          state.room = null;
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Tab close / refresh while still searching.
  useEffect(() => {
    function handleUnload() {
      const state = stateRef.current;
      if (state && !state.matched) leaveQueueBeacon(statementId);
    }
    window.addEventListener('pagehide', handleUnload);
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      window.removeEventListener('pagehide', handleUnload);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [statementId]);

  const isFound = statusMsg === 'Match found!';
  const ROWS = [
    { label: 'Topic',    value: category,       color: C.white },
    { label: 'Question', value: statement,       color: C.white },
    { label: 'Stance',   value: stance,          color: stanceColor(stance) },
    { label: 'Mode',     value: 'Ranked 1v1',    color: C.white },
  ];

  return (
    <div
      className="min-h-screen bg-p-bg"
      style={{ paddingTop: 58, paddingLeft: isMobile ? 0 : 220, paddingBottom: isMobile ? 70 : 0 }}
    >
      <TopNav navigate={safeNavigate} />
      <Sidebar navigate={safeNavigate} activePage="live" />

      <div className={`flex flex-col items-center ${isMobile ? 'p-5 px-4' : 'p-10 px-8'}`}>
        {/* Match summary card */}
        <div className="bg-p-card border border-p-border rounded-2xl w-full max-w-[520px] mb-10 p-7 animate-fade-up">
          <h3 className="text-p-white font-heading text-[18px] font-bold m-0 mb-5 text-center">Match Setup Summary</h3>
          {ROWS.map(({ label, value, color }, i) => (
            <div
              key={i}
              className="flex justify-between items-start gap-5 py-3 font-sans"
              style={{ borderBottom: i < 3 ? `1px solid ${C.border}` : 'none' }}
            >
              <span className="text-p-gray text-[13px] shrink-0">{label}</span>
              <span className="text-[13px] font-semibold text-right" style={{ color }}>{value}</span>
            </div>
          ))}
        </div>

        {/* Status */}
        {timedOut ? (
          <div className="flex flex-col items-center gap-4 animate-fade-up">
            <p className="text-p-gray-light text-sm font-sans m-0 text-center">
              No opponent found within {Math.round(MAX_QUEUE_WAIT_SECONDS / 60)} minutes.
            </p>
            <button
              onClick={() => safeNavigate('statements', { category })}
              className="flex items-center justify-center font-sans font-semibold text-sm py-2.5 px-7 rounded-[10px] border-none cursor-pointer text-p-white bg-p-purple"
            >
              Go Back
            </button>
          </div>
        ) : error ? (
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
          <div className="flex flex-col items-center gap-4 animate-fade-up opacity-0" style={{ animationDelay: '0.2s' }}>
            {/* Spinner */}
            <div
              className="w-[52px] h-[52px] rounded-full transition-colors duration-300"
              style={{
                border:           isFound ? `3px solid ${C.green}` : `3px solid ${C.border}`,
                borderTopColor:   isFound ? C.green : C.purple,
                animation:        isFound ? 'none' : 'spin 1s linear infinite',
              }}
            />
            <p
              className="text-[15px] font-sans m-0 transition-colors duration-300"
              style={{ color: isFound ? C.green : C.grayLight }}
            >
              {statusMsg}{!isFound ? dots : ' ✓'}
            </p>
            {!isFound && (
              <p className="text-p-gray text-[12px] font-sans m-0 text-center">
                Ask someone to join the same statement with a compatible stance
              </p>
            )}
            {!isFound && (
              <button
                onClick={() => safeNavigate('statements', { category })}
                className="flex items-center justify-center font-sans font-semibold text-sm py-2.5 px-7 rounded-[10px] border-none cursor-pointer text-p-white bg-p-red mt-1"
              >
                Cancel Search
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
