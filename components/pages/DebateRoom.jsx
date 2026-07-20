'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useIsMobile } from '@/lib/hooks/useIsMobile';
import { TopNav } from '@/components/layout/TopNav';
import { Sidebar } from '@/components/layout/Sidebar';
import { SpeakRipples } from '@/components/ui/SpeakRipples';
import { C, OPENING_STATEMENT_SECONDS, FLOOR_MUTE_SECONDS, FLOOR_REQUEST_COOLDOWN_SECONDS } from '@/lib/constants';

function fmt(s) {
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

// room.connect() can resolve slightly before the underlying WebRTC "engine"
// is actually ready to publish — calling setMicrophoneEnabled immediately
// after can throw "publishing rejected as engine not connected within
// timeout". A short retry absorbs that instead of aborting the rest of
// setup (event listeners, phase scheduling) via an uncaught rejection.
async function enableMicWithRetry(room, attempts = 5, delayMs = 1000) {
  for (let i = 0; i < attempts; i++) {
    if (room.state === 'disconnected') throw new Error('Room disconnected before the microphone could be enabled');
    try {
      await room.localParticipant.setMicrophoneEnabled(true);
      return;
    } catch (err) {
      if (i === attempts - 1) throw err;
      await new Promise(r => setTimeout(r, delayMs));
    }
  }
}

function sendData(room, msg) {
  if (!room) return;
  room.localParticipant.publishData(encoder.encode(JSON.stringify(msg)), { reliable: true }).catch(() => {});
}

// Structured mode: agree-side opens, then disagree-side, then free-for-all.
// Whoever is "Agree" is the phase authority — runs the actual countdown and
// broadcasts transitions over the LiveKit data channel — so both clients
// agree on timing without a central server tick.
function computeMyTurn(phase, isAgree) {
  if (phase === 'opening_agree') return isAgree;
  if (phase === 'opening_disagree') return !isAgree;
  return true; // open_discussion
}

export function DebateRoom({
  navigate, category, statement, stance, discussionMode = 'structured',
  livekitRoom, opponentName, matchId, userId, onLeave,
}) {
  const isAgree = stance === 'Agree';
  const isStructured = discussionMode === 'structured';
  const isAuthority = isStructured && isAgree;

  const [userMuted, setUserMuted]       = useState(false);
  const [turnMuted, setTurnMuted]       = useState(isStructured && !isAgree);
  const [floorMuted, setFloorMuted]     = useState(false);
  const [elapsed, setElapsed]           = useState(0);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [connected, setConnected]       = useState(false);
  const [localSpeaking, setLocalSpeaking]  = useState(false);
  const [localLevel, setLocalLevel]     = useState(0);
  const [remoteSpeaking, setRemoteSpeaking] = useState(false);
  const [remoteLevel, setRemoteLevel]   = useState(0);
  const [remoteMuted, setRemoteMuted]   = useState(false);
  const [opponentLeft, setOpponentLeft] = useState(false);
  const [localSpeakingSeconds, setLocalSpeakingSeconds]   = useState(0);
  const [remoteSpeakingSeconds, setRemoteSpeakingSeconds] = useState(0);

  const [phase, setPhase]             = useState(isStructured ? 'opening_agree' : 'open_discussion');
  const [phaseEndsAt, setPhaseEndsAt] = useState(null);
  const [phaseRemaining, setPhaseRemaining] = useState(null);

  const [floorState, setFloorState]         = useState('idle'); // idle | cooldown
  const [floorRemaining, setFloorRemaining] = useState(0);
  const [floorNotice, setFloorNotice]       = useState(false); // I've been auto-muted by a floor grant

  const [connectState, setConnectState] = useState('idle'); // idle | sending | sent
  const [connectionError, setConnectionError] = useState(null);

  const audioElementsRef  = useRef([]);
  const livekitRoomRef    = useRef(livekitRoom);
  const didDisconnectRef  = useRef(false);
  const didLeaveRef       = useRef(false);
  const onLeaveRef        = useRef(onLeave);
  const elapsedRef        = useRef(0);
  const localSpeakingRef  = useRef(false);
  const remoteSpeakingRef = useRef(false);
  const localSpeakingSecondsRef  = useRef(0);
  const remoteSpeakingSecondsRef = useRef(0);
  const phaseRef          = useRef(phase);
  const phaseEndsAtRef    = useRef(null);
  const floorCooldownEndsAtRef = useRef(0);
  const floorMuteTimeoutRef    = useRef(null);
  const confirmResolverRef     = useRef(null);
  const isMobile = useIsMobile();

  useEffect(() => { livekitRoomRef.current = livekitRoom; }, [livekitRoom]);
  useEffect(() => { onLeaveRef.current = onLeave; }, [onLeave]);
  useEffect(() => { localSpeakingRef.current = localSpeaking; }, [localSpeaking]);
  useEffect(() => { remoteSpeakingRef.current = remoteSpeaking; }, [remoteSpeaking]);
  useEffect(() => { phaseRef.current = phase; }, [phase]);
  useEffect(() => { phaseEndsAtRef.current = phaseEndsAt; }, [phaseEndsAt]);

  const displayOpponent = opponentName || 'Opponent';

  // ── Confirmation modal — reused for End Call/Leave *and* for Home/Logout ──
  // attempts while the discussion is active (via Sidebar's beforeAction).
  const requestConfirmation = useCallback(() => {
    return new Promise((resolve) => {
      confirmResolverRef.current = resolve;
      setShowEndConfirm(true);
    });
  }, []);

  // Reports this participant's own speaking time + last-known phase, marks
  // the match ended (idempotent — whichever side calls first wins, the other
  // just gets that result back), then disconnects. Shared by every exit path.
  const endDiscussionCore = useCallback(async () => {
    if (matchId) {
      try {
        await fetch(`/api/matches/${matchId}/end`, {
          method:  'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify({
            currentPhase:      phaseRef.current,
            mySpeakingSeconds: localSpeakingSecondsRef.current,
          }),
        });
      } catch (_) {}
    }
    if (!didDisconnectRef.current && livekitRoomRef.current) {
      didDisconnectRef.current = true;
      await livekitRoomRef.current.disconnect().catch(() => {});
    }
  }, [matchId]);

  const performLeave = useCallback(async () => {
    if (didLeaveRef.current) return;
    didLeaveRef.current = true;
    const duration = elapsedRef.current;
    await endDiscussionCore();
    onLeaveRef.current?.(duration);
  }, [endDiscussionCore]);

  // Navigation attempted from TopNav (logo/avatar) or Sidebar (Home/Live
  // Debates) while the discussion is active — confirm first, and if
  // confirmed, let the original navigation through (bypasses rating; this is
  // an abrupt exit, not an End Call). The discussion is ended centrally in
  // handleConfirmEnd below, so this covers both nav *and* Sidebar's Logout
  // (which goes through requestConfirmation directly via beforeAction).
  const confirmedNavigate = useCallback(async (target, props) => {
    const ok = await requestConfirmation();
    if (!ok) return;
    navigate(target, props);
  }, [navigate, requestConfirmation]);

  async function handleConfirmEnd() {
    setShowEndConfirm(false);
    const resolver = confirmResolverRef.current;
    confirmResolverRef.current = null;
    if (resolver) {
      // Triggered via requestConfirmation (Home/Live Debates nav or Logout) —
      // end the discussion here so it's handled uniformly for both callers,
      // then let whichever caller awaited us proceed with its own action.
      if (!didLeaveRef.current) {
        didLeaveRef.current = true;
        await endDiscussionCore();
      }
      resolver(true);
    } else {
      performLeave(); // End Call / Leave button path
    }
  }

  function handleStay() {
    setShowEndConfirm(false);
    const resolver = confirmResolverRef.current;
    confirmResolverRef.current = null;
    resolver?.(false);
  }

  // ── Elapsed / speaking-time ticking (one interval drives all three) ──────
  useEffect(() => {
    const t = setInterval(() => {
      elapsedRef.current += 1;
      setElapsed(elapsedRef.current);

      if (localSpeakingRef.current) {
        localSpeakingSecondsRef.current += 1;
        setLocalSpeakingSeconds(localSpeakingSecondsRef.current);
      }
      if (remoteSpeakingRef.current) {
        remoteSpeakingSecondsRef.current += 1;
        setRemoteSpeakingSeconds(remoteSpeakingSecondsRef.current);
      }

      if (phaseEndsAtRef.current) {
        setPhaseRemaining(Math.max(0, Math.ceil((phaseEndsAtRef.current - Date.now()) / 1000)));
      } else {
        setPhaseRemaining(null);
      }

      if (floorCooldownEndsAtRef.current) {
        const remain = Math.max(0, Math.ceil((floorCooldownEndsAtRef.current - Date.now()) / 1000));
        setFloorRemaining(remain);
        if (remain <= 0) {
          floorCooldownEndsAtRef.current = 0;
          setFloorState('idle');
        }
      }
    }, 1000);
    return () => clearInterval(t);
  }, []);

  // Unmount safety net — covers browser back/refresh where no button was
  // clicked at all. Best-effort; doesn't block unmount on the network call.
  useEffect(() => {
    return () => {
      clearTimeout(floorMuteTimeoutRef.current);
      if (!didDisconnectRef.current && livekitRoomRef.current) {
        didDisconnectRef.current = true;
        livekitRoomRef.current.disconnect().catch(() => {});
      }
      audioElementsRef.current.forEach(el => el.remove());
      audioElementsRef.current = [];
    };
  }, []);

  // Turn changes (structured mode) drive forced mute independently of the
  // user's own manual mute state.
  useEffect(() => {
    if (!isStructured) { setTurnMuted(false); return; }
    setTurnMuted(!computeMyTurn(phase, isAgree));
  }, [phase, isStructured, isAgree]);

  // Apply the combined mic state (manual mute, turn-based mute, floor-grant
  // mute) to the actual LiveKit track whenever any of them change.
  useEffect(() => {
    if (!connected || !livekitRoomRef.current) return;
    const enabled = !userMuted && !turnMuted && !floorMuted;
    livekitRoomRef.current.localParticipant.setMicrophoneEnabled(enabled).catch(() => {});
  }, [userMuted, turnMuted, floorMuted, connected]);

  useEffect(() => {
    if (!livekitRoom) return;

    // React StrictMode double-invokes this effect in dev (mount -> cleanup ->
    // mount again) on the same component instance. Because setup is async,
    // the *first* (phantom) invocation's cleanup would otherwise fire before
    // any of its awaits resolve, and by the time they do, it would go on to
    // register a second, duplicate set of event listeners and a second
    // structured-phase timer chain on the very same long-lived `livekitRoom`
    // object — two independent chains fighting over one set of React state
    // ends up looking like "phases never advance." `gen` is a fresh object
    // per invocation so cleanup can cancel *this* invocation specifically,
    // and setup checks it after every await before doing anything observable.
    const gen = { cancelled: false, listeners: [], phaseTimers: [] };

    function on(event, handler) {
      livekitRoom.on(event, handler);
      gen.listeners.push([event, handler]);
    }

    async function setupRoom() {
      try {
        const { RoomEvent, Track } = await import('livekit-client');
        if (gen.cancelled) return;

        // Always acquire/publish the mic track first — the reactive effect
        // below applies the correct turn/floor/manual-mute state as soon as
        // `connected` flips true, immediately after.
        await enableMicWithRetry(livekitRoom);
        if (gen.cancelled) return;
        setConnected(true);

        const handleTrackSubscribed = (track, pub, participant) => {
          if (track.kind === Track.Kind.Audio) {
            const audioEl = track.attach();
            audioEl.autoplay = true;
            audioEl.setAttribute('data-parleyz-audio', '');
            document.body.appendChild(audioEl);
            audioElementsRef.current.push(audioEl);
            if (participant && pub?.isMuted) setRemoteMuted(true);
          }
        };

        const handleTrackUnsubscribed = (track) => {
          const elements = track.detach();
          elements.forEach(el => el.remove());
          audioElementsRef.current = audioElementsRef.current.filter(el => !elements.includes(el));
        };

        const handleActiveSpeakers = (speakers) => {
          const localId = livekitRoom.localParticipant.identity;
          let lS = false, lL = 0, rS = false, rL = 0;
          speakers.forEach(sp => {
            if (sp.identity === localId) { lS = true; lL = sp.audioLevel; }
            else { rS = true; rL = sp.audioLevel; }
          });
          setLocalSpeaking(lS); setLocalLevel(lL);
          setRemoteSpeaking(rS); setRemoteLevel(rL);
        };

        const isRemote = (participant) => participant && participant.identity !== livekitRoom.localParticipant.identity;

        const handleTrackMuted = (pub, participant) => {
          if (isRemote(participant) && pub.kind === Track.Kind.Audio) setRemoteMuted(true);
        };
        const handleTrackUnmuted = (pub, participant) => {
          if (isRemote(participant) && pub.kind === Track.Kind.Audio) setRemoteMuted(false);
        };

        const handleParticipantDisconnected = () => {
          setOpponentLeft(true);
          setRemoteSpeaking(false);
          setTimeout(() => performLeave(), 3000);
        };

        function broadcastPhase(nextPhase, endsAt) {
          sendData(livekitRoomRef.current, { t: 'phase', phase: nextPhase, endsAt });
        }

        function scheduleStructuredPhases() {
          const agreeEndsAt = Date.now() + OPENING_STATEMENT_SECONDS * 1000;
          setPhase('opening_agree');
          setPhaseEndsAt(agreeEndsAt);
          broadcastPhase('opening_agree', agreeEndsAt);

          gen.phaseTimers.push(setTimeout(() => {
            if (gen.cancelled) return;
            const disagreeEndsAt = Date.now() + OPENING_STATEMENT_SECONDS * 1000;
            setPhase('opening_disagree');
            setPhaseEndsAt(disagreeEndsAt);
            broadcastPhase('opening_disagree', disagreeEndsAt);

            gen.phaseTimers.push(setTimeout(() => {
              if (gen.cancelled) return;
              setPhase('open_discussion');
              setPhaseEndsAt(null);
              broadcastPhase('open_discussion', null);
            }, OPENING_STATEMENT_SECONDS * 1000));
          }, OPENING_STATEMENT_SECONDS * 1000));
        }

        function handleFloorGrantReceived() {
          setFloorNotice(true);
          setFloorMuted(true);
          clearTimeout(floorMuteTimeoutRef.current);
          floorMuteTimeoutRef.current = setTimeout(() => {
            setFloorMuted(false);
            setFloorNotice(false);
          }, FLOOR_MUTE_SECONDS * 1000);
        }

        const handleDataReceived = (payload, participant) => {
          if (!isRemote(participant)) return;
          let msg;
          try { msg = JSON.parse(decoder.decode(payload)); } catch (_) { return; }
          if (msg.t === 'phase') {
            setPhase(msg.phase);
            setPhaseEndsAt(msg.endsAt);
          } else if (msg.t === 'floor') {
            handleFloorGrantReceived();
          }
        };

        const handleParticipantConnected = () => {
          // Late joiner / reconnect — resync them to whatever phase we're in.
          if (isAuthority) broadcastPhase(phaseRef.current, phaseEndsAtRef.current);
        };

        on(RoomEvent.TrackSubscribed, handleTrackSubscribed);
        on(RoomEvent.TrackUnsubscribed, handleTrackUnsubscribed);
        on(RoomEvent.ActiveSpeakersChanged, handleActiveSpeakers);
        on(RoomEvent.TrackMuted, handleTrackMuted);
        on(RoomEvent.TrackUnmuted, handleTrackUnmuted);
        on(RoomEvent.ParticipantDisconnected, handleParticipantDisconnected);
        on(RoomEvent.ParticipantConnected, handleParticipantConnected);
        on(RoomEvent.DataReceived, handleDataReceived);

        livekitRoom.remoteParticipants.forEach(participant => {
          participant.trackPublications.forEach(pub => {
            if (pub.track?.kind === Track.Kind.Audio) handleTrackSubscribed(pub.track, pub, participant);
          });
        });

        if (isAuthority) scheduleStructuredPhases();
      } catch (err) {
        if (!gen.cancelled) {
          console.error('[DebateRoom]', err);
          setConnectionError('Could not establish the audio connection. Check your connection and try again.');
        }
      }
    }
    setupRoom();

    return () => {
      gen.cancelled = true;
      gen.phaseTimers.forEach(clearTimeout);
      gen.listeners.forEach(([event, handler]) => livekitRoom.off(event, handler));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [livekitRoom]);

  function toggleMute() {
    if (turnMuted || floorMuted) return; // not your turn / floor-muted — can't override
    setUserMuted(m => !m);
  }

  function handleRaiseHand() {
    if (floorState !== 'idle') return;
    sendData(livekitRoomRef.current, { t: 'floor', by: userId });
    floorCooldownEndsAtRef.current = Date.now() + FLOOR_REQUEST_COOLDOWN_SECONDS * 1000;
    setFloorState('cooldown');
    setFloorRemaining(FLOOR_REQUEST_COOLDOWN_SECONDS);
  }

  async function handleConnect() {
    if (connectState !== 'idle' || !matchId) return;
    setConnectState('sending');
    try {
      const res = await fetch('/api/connections', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ matchId }),
      });
      setConnectState(res.ok ? 'sent' : 'idle');
    } catch (_) {
      setConnectState('idle');
    }
  }

  const youMuted = userMuted || turnMuted || floorMuted;

  function phaseLabel() {
    if (!isStructured) return 'Open Discussion';
    if (phase === 'opening_agree')    return `Opening Statement – ${isAgree ? 'You' : displayOpponent}`;
    if (phase === 'opening_disagree') return `Opening Statement – ${!isAgree ? 'You' : displayOpponent}`;
    return 'Open Discussion';
  }

  const participants = [
    {
      label: 'You', name: 'You', stance, isMuted: youMuted, isYou: true,
      borderColor: C.purple, speaking: localSpeaking, level: localLevel,
      isGone: false, speakingSeconds: localSpeakingSeconds,
    },
    {
      label: 'Opponent', name: displayOpponent, stance: stance === 'Agree' ? 'Disagree' : 'Agree',
      isMuted: remoteMuted, isYou: false, borderColor: opponentLeft ? C.grayDim : C.red,
      speaking: remoteSpeaking, level: remoteLevel, isGone: opponentLeft,
      speakingSeconds: remoteSpeakingSeconds,
    },
  ];

  return (
    <div
      className="bg-p-bg flex flex-col"
      style={{ paddingTop: 58, paddingLeft: isMobile ? 0 : 220, height: '100vh' }}
    >
      <TopNav navigate={confirmedNavigate} />
      {/* Sidebar gates both its nav items and Logout via beforeAction itself
          (Logout doesn't go through `navigate` at all), so it gets the raw
          navigate here — wrapping it in confirmedNavigate too would show the
          confirmation modal twice. */}
      {!isMobile && <Sidebar navigate={navigate} activePage="live" beforeAction={requestConfirmation} />}

      {/* Opponent-left banner */}
      {opponentLeft && (
        <div
          className="fixed z-[300] flex items-center gap-2.5 px-5 py-3 rounded-[10px] animate-fade-up"
          style={{ top: 72, left: '50%', transform: 'translateX(-50%)', background: '#1a0a0a', border: `1px solid ${C.red}55`, boxShadow: `0 8px 32px rgba(0,0,0,0.6), 0 0 0 1px ${C.red}33` }}
        >
          <div className="w-2 h-2 rounded-full bg-p-red shrink-0" />
          <p className="text-p-white text-[13px] font-sans m-0">
            Your opponent has left — redirecting in 3 seconds…
          </p>
        </div>
      )}

      {/* Connection failure — the audio room never came up */}
      {connectionError && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[400]">
          <div className="bg-p-card border border-p-border rounded-2xl p-8 w-[380px] text-center">
            <h3 className="text-p-white font-heading text-[18px] m-0 mb-2.5">Connection Problem</h3>
            <p className="text-p-gray text-[13px] font-sans m-0 mb-6 leading-6">{connectionError}</p>
            <button
              onClick={() => {
                if (!didDisconnectRef.current && livekitRoomRef.current) {
                  didDisconnectRef.current = true;
                  livekitRoomRef.current.disconnect().catch(() => {});
                }
                navigate('categories');
              }}
              className="w-full flex items-center justify-center font-sans font-semibold text-sm py-3 rounded-[10px] border-none cursor-pointer text-p-white bg-p-purple"
            >
              Back to Categories
            </button>
          </div>
        </div>
      )}

      {/* Floor-grant banner */}
      {floorNotice && !opponentLeft && (
        <div
          className="fixed z-[300] flex items-center gap-2.5 px-5 py-3 rounded-[10px] animate-fade-up"
          style={{ top: 72, left: '50%', transform: 'translateX(-50%)', background: '#1a140a', border: `1px solid ${C.purpleBorder}88`, boxShadow: `0 8px 32px rgba(0,0,0,0.6)` }}
        >
          <div className="w-2 h-2 rounded-full bg-p-purple shrink-0" />
          <p className="text-p-white text-[13px] font-sans m-0">
            {displayOpponent} has the floor — you're muted for a moment
          </p>
        </div>
      )}

      {/* Topic bar */}
      <div className="flex items-center justify-between px-6 py-2.5 border-b border-p-border bg-p-card shrink-0">
        <div className="flex items-center gap-2.5">
          <span className="text-p-gray text-[11px] font-sans">Active Topic</span>
          <span className="text-p-white text-sm font-semibold font-sans">{statement}</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-p-gray-light text-[13px] font-sans">
            Your Stance: <span className="font-bold" style={{ color: stance === 'Agree' ? C.green : C.red }}>{stance}</span>
          </span>
          <span className="text-p-gray-light text-[13px] font-sans flex items-center gap-1">
            <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            {fmt(elapsed)}
          </span>
        </div>
      </div>

      {/* Phase bar */}
      <div className="flex items-center justify-between gap-2.5 px-6 py-2 bg-p-purple shrink-0">
        <span className="text-p-white text-[13px] font-semibold font-sans">
          {phaseLabel()}{phaseRemaining != null ? ` — ${fmt(phaseRemaining)}` : ''}
        </span>
        <div className="flex items-center gap-1.5">
          <div className="w-[7px] h-[7px] rounded-full animate-pulse-soft" style={{ background: connected ? '#4ade80' : '#fff' }} />
          <span className="text-[12px] font-bold font-sans" style={{ color: 'rgba(255,255,255,0.85)' }}>
            {connected ? 'LIVE' : 'CONNECTING'}
          </span>
        </div>
      </div>

      {/* Participant panels */}
      <div
        className="flex-1 flex overflow-hidden"
        style={{ padding: isMobile ? 12 : 24, flexDirection: isMobile ? 'column' : 'row', gap: isMobile ? 10 : 20, overflow: isMobile ? 'auto' : 'hidden' }}
      >
        {participants.map((p) => (
          <div
            key={p.label}
            className="flex-1 rounded-2xl flex flex-col overflow-hidden transition-shadow duration-150"
            style={{
              background:  C.bgCard,
              border:      `1.5px solid ${p.borderColor}`,
              boxShadow:   p.speaking ? `0 0 40px ${p.borderColor}44` : `0 0 32px ${p.borderColor}22`,
            }}
          >
            {/* Header */}
            <div className="flex justify-between items-center px-4 py-3">
              <span className="text-p-gray-light text-[12px] font-semibold font-sans">{p.label}</span>
              <div className="flex items-center gap-1.5">
                <div className="w-[7px] h-[7px] rounded-full" style={{ background: p.isGone ? C.gray : C.green }} />
                <span className="text-[11px] font-bold font-sans" style={{ color: p.isGone ? C.gray : C.green }}>
                  {p.isGone ? 'LEFT' : 'LIVE'}
                </span>
              </div>
            </div>

            {/* Avatar area */}
            <div
              className="flex-1 flex items-center justify-center relative"
              style={{ background: 'linear-gradient(135deg, #1a1a2e, #0d0d1a)' }}
            >
              <SpeakRipples speaking={p.speaking} level={p.level} color={p.borderColor} />
              <div
                className="w-[72px] h-[72px] rounded-full flex items-center justify-center text-[28px] font-bold font-heading relative z-[1] transition-all duration-300"
                style={{
                  background: p.isGone ? '#222' : (p.isYou ? `linear-gradient(135deg, ${C.purple}, #065f46)` : 'linear-gradient(135deg, #1e3a5f, #065f46)'),
                  color:      p.isGone ? C.gray : C.white,
                }}
              >
                {p.isGone ? '–' : p.name[0].toUpperCase()}
              </div>
              {p.isYou && (
                <div
                  className="absolute right-[-20px] top-1/2 -translate-y-1/2 flex items-center justify-center w-10 h-10 rounded-full text-[11px] font-extrabold font-heading z-[5] border border-p-border"
                  style={{ background: C.bgCard, color: C.grayLight }}
                >
                  VS
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-3 border-t border-p-border">
              <div className="font-semibold text-sm font-sans" style={{ color: p.isGone ? C.gray : C.white }}>{p.name}</div>
              <div className="flex justify-between items-center mt-1">
                <div className="flex gap-3">
                  <span className="text-p-gray text-[11px] font-sans">
                    {p.isGone ? 'Disconnected' : `Speaking Time: ${fmt(p.speakingSeconds)}`}
                  </span>
                  {!p.isGone && (
                    <span className="text-[11px] font-semibold font-sans" style={{ color: p.stance === 'Agree' ? C.green : C.red }}>
                      {p.stance}
                    </span>
                  )}
                </div>
                {!p.isGone && (
                  <div className="flex items-center gap-1">
                    {p.isMuted
                      ? <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke={C.red} strokeWidth="2"><line x1="1" y1="1" x2="23" y2="23"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"/><path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
                      : <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke={p.speaking ? C.green : C.grayLight} strokeWidth="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
                    }
                    <span className="text-[11px] font-sans" style={{ color: p.isMuted ? C.red : (p.speaking ? C.green : C.grayLight) }}>
                      {p.isMuted ? 'Muted' : (p.speaking ? 'Speaking' : 'Listening')}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom controls */}
      <div
        className="bg-p-card border-t border-p-border shrink-0 flex items-center"
        style={{
          padding:       isMobile ? '10px 12px' : '14px 24px',
          flexWrap:      isMobile ? 'wrap' : 'nowrap',
          justifyContent: isMobile ? 'center' : 'space-between',
          gap:           isMobile ? 8 : 0,
          paddingBottom: isMobile ? 'calc(10px + env(safe-area-inset-bottom))' : '14px',
        }}
      >
        {!isMobile && (
          <div className="flex gap-2.5">
            <button
              onClick={handleRaiseHand}
              disabled={floorState !== 'idle'}
              className="flex items-center justify-center gap-1.5 font-sans font-semibold text-[13px] py-[9px] px-4 rounded-[10px] border-none cursor-pointer text-p-white disabled:cursor-not-allowed"
              style={{ background: floorState !== 'idle' ? `${C.purple}44` : C.purple }}
            >
              ✋ {floorState === 'cooldown' ? `Available in ${fmt(floorRemaining)}` : 'Raise Hand'}
            </button>
            <button
              onClick={handleConnect}
              disabled={connectState !== 'idle' || !matchId}
              className="flex items-center justify-center gap-1.5 font-sans font-semibold text-[13px] py-[9px] px-4 rounded-[10px] cursor-pointer border disabled:cursor-not-allowed"
              style={{
                background: connectState === 'sent' ? `${C.green}22` : C.bgInput,
                color:      connectState === 'sent' ? C.green : C.grayLight,
                borderColor: connectState === 'sent' ? C.green : C.border,
              }}
            >
              {connectState === 'sent' ? '✓ Request Sent' : connectState === 'sending' ? 'Sending…' : '🤝 Connect'}
            </button>
          </div>
        )}

        <div className="flex gap-2 flex-wrap justify-center">
          {isMobile && (
            <button
              onClick={handleRaiseHand}
              disabled={floorState !== 'idle'}
              className="flex items-center justify-center gap-1 font-sans font-semibold text-[12px] py-[9px] px-3.5 rounded-[10px] border-none cursor-pointer text-p-white disabled:cursor-not-allowed"
              style={{ background: floorState !== 'idle' ? `${C.purple}44` : C.purple }}
            >
              ✋ {floorState === 'cooldown' ? fmt(floorRemaining) : 'Raise'}
            </button>
          )}
          <button
            onClick={toggleMute}
            disabled={turnMuted || floorMuted}
            className="flex items-center justify-center font-sans font-semibold rounded-[10px] border cursor-pointer disabled:cursor-not-allowed disabled:opacity-70"
            style={{
              padding:     isMobile ? '9px 14px' : '9px 14px',
              fontSize:    isMobile ? 12 : 13,
              background:  youMuted ? `${C.red}22` : C.bgInput,
              color:       youMuted ? C.red : C.grayLight,
              borderColor: youMuted ? C.red : C.border,
            }}
          >
            {youMuted ? '🔇 Unmute' : '🎙️ Mute'}
          </button>
          {!isMobile && (
            <button
              className="flex items-center justify-center font-sans font-semibold text-[13px] py-[9px] px-4 rounded-[10px] border border-p-border cursor-not-allowed opacity-50"
              style={{ background: C.bgInput, color: C.gray }}
              disabled
            >
              📷 Camera
            </button>
          )}
          <button
            onClick={() => { confirmResolverRef.current = null; setShowEndConfirm(true); }}
            className="flex items-center justify-center font-sans font-semibold rounded-[10px] border-none cursor-pointer text-p-white bg-p-red"
            style={{ padding: isMobile ? '9px 14px' : '9px 14px', fontSize: isMobile ? 12 : 13, boxShadow: `0 0 16px ${C.red}44` }}
          >
            ✕ End Call
          </button>
          {!isMobile && (
            <button
              onClick={() => { confirmResolverRef.current = null; setShowEndConfirm(true); }}
              className="flex items-center justify-center font-sans font-semibold text-[13px] py-[9px] px-4 rounded-[10px] cursor-pointer border"
              style={{ background: `${C.purple}22`, color: C.purpleLight, borderColor: C.purpleBorder }}
            >
              ↩ Leave
            </button>
          )}
        </div>
      </div>

      {/* End confirm modal */}
      {showEndConfirm && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-[200]">
          <div className="bg-p-card border border-p-border rounded-2xl p-8 w-[340px] text-center">
            <h3 className="text-p-white font-heading text-[18px] m-0 mb-2.5">End Debate?</h3>
            <p className="text-p-gray text-[13px] font-sans m-0 mb-6 leading-6">
              Are you sure you want to end this discussion? Leaving will end your participation.
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleStay}
                className="flex-1 flex items-center justify-center font-sans font-semibold text-sm py-3 rounded-[10px] cursor-pointer border border-p-border"
                style={{ background: C.bgInput, color: C.grayLight }}
              >
                Stay
              </button>
              <button
                onClick={handleConfirmEnd}
                className="flex-1 flex items-center justify-center font-sans font-semibold text-sm py-3 rounded-[10px] border-none cursor-pointer text-p-white bg-p-red"
              >
                End Debate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
