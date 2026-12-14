'use client';

import { useState, useRef, useCallback } from 'react';
import ReactCrop, { centerCrop, makeAspectCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { useQuery } from '@tanstack/react-query';
import { useIsMobile } from '@/lib/hooks/useIsMobile';
import { TopNav } from '@/components/layout/TopNav';
import { Sidebar } from '@/components/layout/Sidebar';
import { getSupabaseClient } from '@/lib/db/client';
import { C, MIN_AGE } from '@/lib/constants';

const STANCE_BADGE = {
  agree:    { label: 'For',     color: C.green },
  disagree: { label: 'Against', color: C.red },
  neutral:  { label: 'Neutral', color: C.purpleLight },
};

// ── Avatar crop helpers ───────────────────────────────────────────────────────

function initCrop(width, height) {
  return centerCrop(
    makeAspectCrop({ unit: '%', width: 80 }, 1, width, height),
    width, height,
  );
}

async function cropToBlob(img, pixelCrop) {
  const OUTPUT = 256;
  const canvas = document.createElement('canvas');
  canvas.width  = OUTPUT;
  canvas.height = OUTPUT;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  const scaleX = img.naturalWidth  / img.width;
  const scaleY = img.naturalHeight / img.height;
  ctx.drawImage(
    img,
    pixelCrop.x * scaleX, pixelCrop.y * scaleY,
    pixelCrop.width * scaleX, pixelCrop.height * scaleY,
    0, 0, OUTPUT, OUTPUT,
  );
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      b => b ? resolve(b) : reject(new Error('Canvas toBlob failed')),
      'image/jpeg', 0.92,
    ),
  );
}

// ── Rating breakdown ──────────────────────────────────────────────────────────

function PointsRow({ label, points }) {
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-p-gray-light text-[13px] font-sans">{label}</span>
      <span className="text-p-white text-[13px] font-semibold font-sans">{points} pts</span>
    </div>
  );
}

// ── Debate history ────────────────────────────────────────────────────────────

function PointsBadge({ match }) {
  if (match.status !== 'completed') return null;
  if (match.points_earned == null) {
    return <span className="text-[10px] font-semibold font-sans px-2 py-0.5 rounded-full bg-p-input text-p-gray border border-p-border">Awaiting rating</span>;
  }
  return (
    <span
      className="text-[10px] font-semibold font-sans px-2 py-0.5 rounded-full"
      style={{ background: `${C.green}20`, color: C.green }}
    >
      +{match.points_earned} pts
    </span>
  );
}

function MatchRow({ match }) {
  const date = new Date(match.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  const dur  = match.duration_seconds ? `${Math.floor(match.duration_seconds / 60)}m ${match.duration_seconds % 60}s` : null;

  return (
    <div className="flex flex-col gap-1.5 py-3.5 border-b border-p-border last:border-b-0">
      <p className="text-p-white text-[13px] font-medium font-sans m-0 line-clamp-2 leading-snug">
        {match.statement_text}
      </p>
      <div className="flex items-center flex-wrap gap-1.5 mt-0.5">
        {match.category_name && (
          <span className="text-[10px] font-semibold font-sans px-2 py-0.5 rounded-full bg-p-input border border-p-border text-p-gray-light">
            {match.category_name}
          </span>
        )}
        {match.user_stance && (
          <span
            className="text-[10px] font-semibold font-sans px-2 py-0.5 rounded-full"
            style={{
              background: `${STANCE_BADGE[match.user_stance].color}20`,
              color:      STANCE_BADGE[match.user_stance].color,
            }}
          >
            {STANCE_BADGE[match.user_stance].label}
          </span>
        )}
        {match.status !== 'completed' && <span className="text-[10px] font-semibold font-sans px-2 py-0.5 rounded-full bg-p-input text-p-gray border border-p-border">{match.status}</span>}
        <PointsBadge match={match} />
        {dur && <span className="text-[10px] text-p-gray font-sans">{dur}</span>}
        <span className="text-[10px] text-p-gray font-sans ml-auto">{date}</span>
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function ProfilePage({ navigate, user, profile, onProfileUpdate }) {
  const isMobile = useIsMobile();

  // ── Edit form state
  const [form, setForm] = useState({
    username: profile?.username ?? '',
    language: profile?.language ?? 'English',
    age:      profile?.age ?? '',
  });
  const [formSaving, setFormSaving]   = useState(false);
  const [formError, setFormError]     = useState('');
  const [formSuccess, setFormSuccess] = useState(false);

  // ── Avatar crop state
  const fileInputRef = useRef(null);
  const imgRef       = useRef(null);
  const [imgSrc, setImgSrc]               = useState('');
  const [crop, setCrop]                   = useState(undefined);
  const [completedCrop, setCompletedCrop] = useState(undefined);
  const [avatarSaving, setAvatarSaving]   = useState(false);
  const [avatarError, setAvatarError]     = useState('');

  // ── Debate history
  // staleTime: 0 — a debate that just ended (or a rating that just landed)
  // never invalidates this cache, so a 60s staleTime could serve a list
  // missing the conversation you just had if you'd opened Profile recently.
  const { data: matches = [], isLoading: matchesLoading } = useQuery({
    queryKey: ['matches', user?.id],
    queryFn:  () => fetch('/api/matches').then(r => r.json()),
    enabled:  !!user,
    staleTime: 0,
  });

  // ── Profile edit ──────────────────────────────────────────────────────────

  async function handleSaveProfile(e) {
    e.preventDefault();
    if (!form.username || form.username.trim().length < 3) {
      setFormError('Username must be at least 3 characters.');
      return;
    }
    setFormError('');
    setFormSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          username: form.username.trim(),
          language: form.language,
          age:      form.age ? parseInt(form.age) : null,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Failed to save profile');
      }
      const updated = await res.json();
      onProfileUpdate(updated);
      setFormSuccess(true);
      setTimeout(() => setFormSuccess(false), 3000);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setFormSaving(false);
    }
  }

  // ── Avatar upload / crop ──────────────────────────────────────────────────

  function onFileSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    // Revoke previous object URL to avoid memory leak
    if (imgSrc) URL.revokeObjectURL(imgSrc);
    setImgSrc(URL.createObjectURL(file));
    setAvatarError('');
    // Reset file input so re-selecting the same file triggers onChange
    e.target.value = '';
  }

  function onImageLoad(e) {
    const { width, height } = e.currentTarget;
    setCrop(initCrop(width, height));
  }

  async function handleSaveCrop() {
    if (!imgRef.current || !completedCrop) return;
    setAvatarSaving(true);
    setAvatarError('');
    try {
      const blob = await cropToBlob(imgRef.current, completedCrop);
      const supabase = getSupabaseClient();
      const path = `${user.id}/avatar.jpg`;
      const { error: uploadErr } = await supabase.storage
        .from('avatars')
        .upload(path, blob, { contentType: 'image/jpeg', upsert: true });
      if (uploadErr) throw uploadErr;

      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path);
      const avatarUrl = `${publicUrl}?t=${Date.now()}`;

      const res = await fetch('/api/profile', {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ avatarUrl }),
      });
      if (!res.ok) throw new Error('Failed to update avatar URL');
      const updated = await res.json();
      onProfileUpdate(updated);
      setImgSrc('');
    } catch (err) {
      setAvatarError(err.message);
    } finally {
      setAvatarSaving(false);
    }
  }

  function handleCancelCrop() {
    if (imgSrc) URL.revokeObjectURL(imgSrc);
    setImgSrc('');
    setAvatarError('');
  }

  // ── Derived display values ────────────────────────────────────────────────

  const displayName = profile?.username ?? user?.email?.split('@')[0] ?? 'Member';
  const initial     = displayName[0].toUpperCase();
  const avatarUrl   = profile?.avatar_url;
  const stats = [
    { label: 'Conversations', value: profile?.conversationCount ?? 0 },
  ];
  const rating = profile?.rating ?? { insightfulnessPoints: 0, respectfulnessPoints: 0, totalPoints: 0, count: 0 };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div
      className="min-h-screen bg-p-bg"
      style={{ paddingTop: 58, paddingLeft: isMobile ? 0 : 220, paddingBottom: isMobile ? 80 : 0 }}
    >
      <TopNav navigate={navigate} />
      <Sidebar navigate={navigate} activePage="profile" />

      {/* Avatar Crop Modal */}
      {imgSrc && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 p-4">
          <div className="bg-p-card border border-p-border rounded-2xl p-6 w-full max-w-md">
            <h3 className="text-p-white font-heading text-lg font-bold mb-4 text-center">Crop your photo</h3>
            <p className="text-p-gray text-xs font-sans text-center mb-4">Drag to reposition · Resize handles to adjust</p>

            <div className="flex justify-center mb-4 overflow-hidden rounded-lg">
              <ReactCrop
                crop={crop}
                onChange={(_, pct) => setCrop(pct)}
                onComplete={px => setCompletedCrop(px)}
                circularCrop
                aspect={1}
                minWidth={40}
              >
                <img
                  ref={imgRef}
                  src={imgSrc}
                  onLoad={onImageLoad}
                  style={{ maxWidth: '100%', maxHeight: 360, display: 'block' }}
                  alt="crop preview"
                />
              </ReactCrop>
            </div>

            {avatarError && <p className="text-p-red text-xs font-sans text-center mb-3">{avatarError}</p>}

            <div className="flex gap-3">
              <button
                onClick={handleCancelCrop}
                className="flex-1 py-2.5 rounded-lg border border-p-border text-p-gray-light font-sans text-sm font-semibold bg-p-input cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveCrop}
                disabled={avatarSaving || !completedCrop}
                className="flex-1 py-2.5 rounded-lg border-none text-p-white font-sans text-sm font-semibold bg-p-purple cursor-pointer disabled:opacity-60"
                style={{ boxShadow: `0 0 20px ${C.purple}44` }}
              >
                {avatarSaving ? 'Uploading…' : 'Save Photo'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={onFileSelect}
      />

      <div className={`max-w-2xl mx-auto ${isMobile ? 'p-4' : 'p-8'}`}>

        {/* ── Profile card ── */}
        <div className="bg-p-card border border-p-border rounded-2xl p-6 mb-5 animate-fade-up">
          <div className="flex items-center gap-5">
            {/* Avatar */}
            <div className="relative shrink-0">
              <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-p-border">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="avatar" className="w-full h-full object-cover" />
                ) : (
                  <div
                    className="w-full h-full flex items-center justify-center text-2xl font-bold text-p-white"
                    style={{ background: `linear-gradient(135deg, ${C.purple}, #065f46)` }}
                  >
                    {initial}
                  </div>
                )}
              </div>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-p-purple border-2 border-p-bg flex items-center justify-center cursor-pointer"
                title="Change photo"
              >
                <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="#fff" strokeWidth="2.5">
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>
                </svg>
              </button>
            </div>

            {/* Name + email + stats */}
            <div className="flex-1 min-w-0">
              <h1 className="text-p-white font-heading text-xl font-bold m-0 mb-0.5 truncate">{displayName}</h1>
              <p className="text-p-gray text-[13px] font-sans m-0 mb-3 truncate">{user?.email}</p>
              <div className="flex gap-4">
                {stats.map(s => (
                  <div key={s.label}>
                    <div className="text-p-white font-bold text-base font-heading">{s.value}</div>
                    <div className="text-p-gray text-[11px] font-sans">{s.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Change photo button (text version) */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="mt-4 text-[12px] text-p-purple-light font-semibold font-sans bg-transparent border-none cursor-pointer p-0"
          >
            Change profile photo
          </button>
        </div>

        {/* ── Ratings ── */}
        <div className="bg-p-card border border-p-border rounded-2xl p-6 mb-5 animate-fade-up" style={{ animationDelay: '0.03s' }}>
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-p-white font-heading text-base font-bold m-0">Ratings</h2>
            <span className="text-p-purple-light font-heading text-xl font-bold">{rating.totalPoints} pts</span>
          </div>
          <p className="text-p-gray text-[12px] font-sans m-0 mb-2">
            {rating.count > 0 ? `From ${rating.count} conversation${rating.count === 1 ? '' : 's'}` : 'No ratings yet — have a conversation to start earning points'}
          </p>
          <div className="divide-y divide-p-border">
            <PointsRow label="Insightfulness" points={rating.insightfulnessPoints} />
            <PointsRow label="Respectfulness" points={rating.respectfulnessPoints} />
          </div>
        </div>

        {/* ── Edit profile form ── */}
        <div className="bg-p-card border border-p-border rounded-2xl p-6 mb-5 animate-fade-up" style={{ animationDelay: '0.05s' }}>
          <h2 className="text-p-white font-heading text-base font-bold mb-4 m-0">Edit Profile</h2>
          <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
            <div>
              <label className="block text-p-gray-light text-[12px] font-semibold mb-1.5 font-sans">Username</label>
              <input
                type="text"
                value={form.username}
                onChange={e => setForm({ ...form, username: e.target.value })}
                className="w-full px-3 py-2.5 bg-p-input rounded-lg text-p-white text-sm font-sans outline-none border border-p-border transition-colors focus:border-p-purple"
                placeholder="Your username"
              />
            </div>

            <div className="flex gap-3">
              <div className="flex-1">
                <label className="block text-p-gray-light text-[12px] font-semibold mb-1.5 font-sans">Language</label>
                <select
                  value={form.language}
                  onChange={e => setForm({ ...form, language: e.target.value })}
                  className="w-full px-3 py-2.5 bg-p-input rounded-lg text-p-white text-sm font-sans outline-none border border-p-border appearance-none"
                >
                  {['English', 'German', 'French', 'Spanish', 'Portuguese', 'Arabic', 'Hindi', 'Mandarin'].map(l => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
              </div>
              <div className="flex-1">
                <label className="block text-p-gray-light text-[12px] font-semibold mb-1.5 font-sans">Age</label>
                <input
                  type="number"
                  value={form.age}
                  onChange={e => setForm({ ...form, age: e.target.value })}
                  min={MIN_AGE}
                  className="w-full px-3 py-2.5 bg-p-input rounded-lg text-p-white text-sm font-sans outline-none border border-p-border transition-colors focus:border-p-purple"
                  placeholder="Your age"
                />
              </div>
            </div>

            {formError   && <p className="text-p-red text-[12px] font-sans m-0">{formError}</p>}
            {formSuccess  && <p className="text-p-green text-[12px] font-sans m-0">✓ Profile saved successfully</p>}

            <button
              type="submit"
              disabled={formSaving}
              className="flex items-center justify-center font-sans font-semibold text-sm py-[11px] rounded-[10px] border-none cursor-pointer text-p-white bg-p-purple disabled:opacity-60"
              style={{ boxShadow: `0 0 20px ${C.purple}44` }}
            >
              {formSaving ? 'Saving…' : 'Save Changes'}
            </button>
          </form>
        </div>

        {/* ── Conversation history ── */}
        <div className="bg-p-card border border-p-border rounded-2xl p-6 animate-fade-up" style={{ animationDelay: '0.1s' }}>
          <h2 className="text-p-white font-heading text-base font-bold mb-4 m-0">Conversation History</h2>

          {matchesLoading ? (
            <div className="flex items-center justify-center py-8 gap-2">
              <div className="w-5 h-5 border-2 border-p-border border-t-p-purple rounded-full animate-spin" />
              <span className="text-p-gray text-sm font-sans">Loading…</span>
            </div>
          ) : matches.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 gap-2">
              <svg width="32" height="32" fill="none" viewBox="0 0 24 24" stroke={C.gray} strokeWidth="1.5">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              </svg>
              <p className="text-p-gray text-sm font-sans text-center m-0">No conversations yet</p>
              <p className="text-p-gray text-[12px] font-sans text-center m-0">Start a conversation to see your history here</p>
              <button
                onClick={() => navigate('categories')}
                className="mt-3 px-4 py-2 rounded-lg bg-p-purple text-p-white text-sm font-semibold font-sans border-none cursor-pointer"
                style={{ boxShadow: `0 0 16px ${C.purple}44` }}
              >
                Find a conversation
              </button>
            </div>
          ) : (
            <div>
              {matches.map(m => <MatchRow key={m.id} match={m} />)}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
