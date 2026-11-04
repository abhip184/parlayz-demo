'use client';

import { useState, useEffect, useCallback } from 'react';
import { Logo } from '@/components/layout/Logo';
import { DebateRoom } from '@/components/pages/DebateRoom';
import { C } from '@/lib/constants';

const MAX_NAME_LENGTH = 60;

function Shell({ children }) {
  return (
    <div className="min-h-screen bg-p-bg flex flex-col items-center justify-center px-4 font-sans">
      <div className="mb-8"><Logo size={30} textSize={19} /></div>
      {children}
    </div>
  );
}

function Spinner() {
  return (
    <div
      className="w-10 h-10 rounded-full animate-spin"
      style={{ border: `3px solid ${C.border}`, borderTopColor: C.purple }}
    />
  );
}

function EndCard({ title, message }) {
  return (
    <div className="bg-p-card border border-p-border rounded-2xl p-8 w-full max-w-[400px] text-center animate-fade-up">
      <h3 className="text-p-white font-heading text-[18px] m-0 mb-2.5">{title}</h3>
      <p className="text-p-gray text-[13px] font-sans m-0 mb-6 leading-6">{message}</p>
      <a
        href="/"
        className="inline-block font-sans font-semibold text-sm py-3 px-7 rounded-[10px] text-p-white bg-p-purple no-underline"
      >
        Go to Parleyz
      </a>
    </div>
  );
}

// Entry point for anyone who opens a shared "?join=<matchId>" link. No
// Parleyz account required — the host already needed one to create the link;
// this is the guest side, same mental model as joining a Teams/Zoom call
// from a link. Lives entirely outside the authenticated app shell (no
// AuthContext, no TopNav/Sidebar) since the visitor may have no session at all.
export function GuestConversationPage({ matchId }) {
  const [step, setStep]       = useState('loading'); // loading | preview | full | joining | room | ended | error
  const [preview, setPreview] = useState(null);
  const [name, setName]       = useState('');
  const [error, setError]     = useState('');
  const [room, setRoom]       = useState(null);
  const [roomProps, setRoomProps] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/matches/${matchId}/preview`);
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) { setError(data.error || "This invite link isn't valid."); setStep('error'); return; }
        setPreview(data);
        setStep(data.status === 'waiting' ? 'preview' : 'full');
      } catch (_) {
        if (!cancelled) { setError('Could not load this conversation. Check your connection and try again.'); setStep('error'); }
      }
    })();
    return () => { cancelled = true; };
  }, [matchId]);

  async function handleJoin() {
    const trimmed = name.trim();
    if (!trimmed) { setError('Please enter your name.'); return; }
    setStep('joining');
    setError('');
    try {
      const res = await fetch(`/api/matches/${matchId}/join`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ name: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not join this conversation.');

      const { Room } = await import('livekit-client');
      const livekitRoom = new Room({ adaptiveStream: true, dynacast: true });
      await livekitRoom.connect(process.env.NEXT_PUBLIC_LIVEKIT_URL, data.token);

      setRoomProps({
        category:   preview?.category,
        statement:  data.statement,
        hostName:   data.hostName,
        matchId:    data.matchId,
        guestToken: data.guestToken,
        userId:     livekitRoom.localParticipant.identity,
      });
      setRoom(livekitRoom);
      setStep('room');
    } catch (err) {
      setError(err.message);
      setStep('preview');
    }
  }

  const handleLeave = useCallback(() => {
    setRoom(null);
    setStep('ended');
  }, []);

  if (step === 'room' && room && roomProps) {
    return (
      <DebateRoom
        navigate={() => { window.location.href = '/'; }}
        category={roomProps.category}
        statement={roomProps.statement}
        livekitRoom={room}
        opponentName={roomProps.hostName}
        matchId={roomProps.matchId}
        userId={roomProps.userId}
        guestToken={roomProps.guestToken}
        guestMode
        canConnect={false}
        onLeave={handleLeave}
      />
    );
  }

  if (step === 'loading') return <Shell><Spinner /></Shell>;

  if (step === 'error') {
    return <Shell><EndCard title="Can't Open This Link" message={error} /></Shell>;
  }

  if (step === 'full') {
    const message = preview?.status === 'active'
      ? "This conversation is already in progress. Only two people can talk at a time, so this link can't be joined right now — ask whoever shared it to send you a new one."
      : 'This conversation has ended. Thanks for checking it out!';
    return <Shell><EndCard title="Conversation Full" message={message} /></Shell>;
  }

  if (step === 'ended') {
    return (
      <Shell>
        <EndCard title="Thanks for Talking" message="The conversation has ended. You can close this tab now." />
      </Shell>
    );
  }

  // preview / joining — invite details + name entry
  return (
    <Shell>
      <div className="bg-p-card border border-p-border rounded-2xl p-8 w-full max-w-[420px] animate-fade-up">
        <h3 className="text-p-white font-heading text-[19px] font-bold m-0 mb-1 text-center">
          You're Invited to a Conversation
        </h3>
        <p className="text-p-gray text-[13px] font-sans m-0 mb-6 text-center">
          Join without an account — just tell us your name.
        </p>

        <div className="rounded-xl mb-6" style={{ background: C.bgInput, border: `1px solid ${C.border}`, padding: '16px 18px' }}>
          {[
            { label: 'Hosted by', value: preview?.hostName },
            { label: 'Category',  value: preview?.category },
            { label: 'Topic',     value: preview?.title },
          ].map(({ label, value }, i) => (
            <div
              key={label}
              className="flex justify-between items-start gap-4"
              style={{ paddingTop: i ? 10 : 0, paddingBottom: i < 2 ? 10 : 0, borderBottom: i < 2 ? `1px solid ${C.border}` : 'none' }}
            >
              <span className="text-p-gray text-[12px] font-sans shrink-0">{label}</span>
              <span className="text-p-white text-[13px] font-sans font-semibold text-right">{value}</span>
            </div>
          ))}
        </div>

        <label className="block text-p-gray-light text-[12px] font-sans font-semibold mb-2">Your name</label>
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleJoin()}
          maxLength={MAX_NAME_LENGTH}
          placeholder="Enter your name"
          disabled={step === 'joining'}
          autoFocus
          className="w-full px-3 py-2.5 mb-4 bg-p-input rounded-lg text-p-white text-sm font-sans outline-none border border-p-border focus:border-p-purple disabled:opacity-60"
        />

        {error && <p className="text-p-red text-[12px] font-sans mt-0 mb-4">{error}</p>}

        <button
          onClick={handleJoin}
          disabled={step === 'joining'}
          className="w-full flex items-center justify-center font-sans font-semibold text-[15px] py-3.5 rounded-[12px] border-none cursor-pointer text-white disabled:opacity-60"
          style={{ background: `linear-gradient(135deg, ${C.purple}, ${C.purpleLight})`, boxShadow: `0 6px 20px ${C.purple}44` }}
        >
          {step === 'joining' ? 'Joining…' : 'Join Call'}
        </button>
      </div>
    </Shell>
  );
}
