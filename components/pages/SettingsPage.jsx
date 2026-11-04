'use client';

import { useState } from 'react';
import { useIsMobile } from '@/lib/hooks/useIsMobile';
import { TopNav } from '@/components/layout/TopNav';
import { Sidebar } from '@/components/layout/Sidebar';
import { useAppAuth } from '@/lib/context/AuthContext';
import { getSupabaseClient } from '@/lib/db/client';
import { C } from '@/lib/constants';

const LANGUAGES = ['English', 'German', 'French', 'Spanish', 'Portuguese', 'Arabic', 'Hindi', 'Mandarin'];

function Section({ title, children }) {
  return (
    <div className="bg-p-card border border-p-border rounded-2xl p-6 mb-5">
      <h2 className="text-p-white font-heading text-[15px] font-bold m-0 mb-4">{title}</h2>
      {children}
    </div>
  );
}

function Row({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3" style={{ borderBottom: `1px solid ${C.border}` }}>
      <span className="text-p-gray-light text-[13px] font-sans">{label}</span>
      {children}
    </div>
  );
}

export function SettingsPage({ navigate, user, profile, onProfileUpdate }) {
  const isMobile = useIsMobile();
  const ctx = useAppAuth();
  const effectiveUser = user ?? ctx.user;
  const effectiveProfile = profile ?? ctx.profile;
  const updateProfile = onProfileUpdate ?? ctx.onProfileUpdate;

  const [language, setLanguage] = useState(effectiveProfile?.language ?? 'English');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  async function handleDeleteAccount() {
    setDeleting(true);
    setDeleteError('');
    try {
      const res = await fetch('/api/profile', { method: 'DELETE' });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Could not delete account. Please try again.');
      }
      const supabase = getSupabaseClient();
      await supabase.auth.signOut();
      // App's onAuthStateChange listener handles the redirect to 'landing'
    } catch (err) {
      setDeleteError(err.message);
      setDeleting(false);
      setShowDeleteConfirm(false);
    }
  }

  async function handleLanguageChange(next) {
    setLanguage(next);
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language: next }),
      });
      if (!res.ok) throw new Error('Failed to save');
      const updated = await res.json();
      updateProfile(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (_) {
      setError('Could not save your language preference. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="min-h-screen bg-p-bg"
      style={{ paddingTop: 58, paddingLeft: isMobile ? 0 : 220, paddingBottom: isMobile ? 70 : 0 }}
    >
      <TopNav navigate={navigate} />
      <Sidebar navigate={navigate} activePage="settings" />

      <div className={isMobile ? 'p-5 px-4' : 'p-9 px-8'} style={{ maxWidth: 560 }}>
        <h1 className="text-p-white font-heading text-2xl font-bold m-0 mb-6 animate-fade-up">Settings</h1>

        <Section title="Account">
          <Row label="Username">
            <span className="text-p-white text-[13px] font-sans font-semibold">{effectiveProfile?.username ?? '—'}</span>
          </Row>
          <Row label="Email">
            <span className="text-p-white text-[13px] font-sans">{effectiveUser?.email ?? '—'}</span>
          </Row>
          <div className="pt-4">
            <button
              onClick={() => navigate('profile')}
              className="text-p-purple-light text-[13px] font-sans font-semibold bg-transparent border-none cursor-pointer p-0"
            >
              Edit profile →
            </button>
          </div>
        </Section>

        <Section title="Matchmaking language">
          <p className="text-p-gray text-[12px] font-sans m-0 mb-4">
            Used to match you with conversation partners speaking the same language.
          </p>
          <select
            value={language}
            onChange={e => handleLanguageChange(e.target.value)}
            disabled={saving}
            className="w-full appearance-none px-3 py-2.5 bg-p-input rounded-lg text-p-white text-sm font-sans outline-none border border-p-border focus:border-p-purple disabled:opacity-60"
          >
            {LANGUAGES.map(l => <option key={l}>{l}</option>)}
          </select>
          {saved && <p className="text-p-green text-[12px] font-sans mt-2 mb-0">Saved</p>}
          {error && <p className="text-p-red text-[12px] font-sans mt-2 mb-0">{error}</p>}
        </Section>

        <Section title="Notifications">
          {['New match found', 'Connection requests', 'Rating received'].map(label => (
            <Row key={label} label={label}>
              <span
                className="text-[11px] font-sans text-p-gray rounded-full px-2.5 py-[3px]"
                style={{ background: C.bgInput }}
              >
                Coming soon
              </span>
            </Row>
          ))}
        </Section>

        <div className="bg-p-card rounded-2xl p-6 mb-5" style={{ border: `1px solid ${C.red}66` }}>
          <h2 className="text-p-red font-heading text-[15px] font-bold m-0 mb-4">Danger Zone</h2>
          <p className="text-p-gray text-[12px] font-sans m-0 mb-4">
            Permanently delete your account and all your data — conversation history, ratings, and profile.
            This cannot be undone.
          </p>
          {deleteError && <p className="text-p-red text-[12px] font-sans mt-0 mb-3">{deleteError}</p>}
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="flex items-center justify-center font-sans font-semibold text-sm py-[11px] px-6 rounded-[10px] cursor-pointer border"
            style={{ background: `${C.red}15`, color: C.red, borderColor: `${C.red}55` }}
          >
            Delete Account
          </button>
        </div>

        <button
          onClick={() => navigate('categories')}
          className="flex items-center justify-center font-sans font-semibold text-sm py-[11px] px-6 rounded-[10px] cursor-pointer transition-all text-p-gray-light bg-transparent border border-p-border"
        >
          Back
        </button>
      </div>

      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-[200] p-4">
          <div className="bg-p-card border border-p-border rounded-2xl p-8 w-[360px] text-center">
            <h3 className="text-p-white font-heading text-[18px] m-0 mb-2.5">Delete your account?</h3>
            <p className="text-p-gray text-[13px] font-sans m-0 mb-6 leading-6">
              This permanently deletes your account and all your data. This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deleting}
                className="flex-1 flex items-center justify-center font-sans font-semibold text-sm py-3 rounded-[10px] cursor-pointer border border-p-border disabled:opacity-60"
                style={{ background: C.bgInput, color: C.grayLight }}
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={deleting}
                className="flex-1 flex items-center justify-center font-sans font-semibold text-sm py-3 rounded-[10px] border-none cursor-pointer text-p-white bg-p-red disabled:opacity-60"
              >
                {deleting ? 'Deleting…' : 'Delete Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
