'use client';

import { useState } from 'react';
import { C } from '@/lib/constants';

const MAX_TITLE_LENGTH = 200;

// Popup triggered from the "Start Your Own Conversation" card on the home
// screen. Lets a user pick a category, write any title they want — no
// pre-set statement, no stance — and creates a custom match + invite link
// in one step, then hands off to InviteHostPage.
export function StartConversationModal({ categories, onClose, onCreated }) {
  const [category, setCategory] = useState(categories[0]?.name ?? '');
  const [title, setTitle] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const trimmed = title.trim();
  const canSubmit = trimmed.length > 0 && !!category && !submitting;

  async function handleCreate() {
    if (!canSubmit) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/matches/custom', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ title: trimmed, category }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create your conversation.');
      onCreated({ ...data, category });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleCreate();
    }
  }

  return (
    <div
      className="fixed inset-0 bg-black/75 flex items-center justify-center z-[200] p-4"
      onClick={() => !submitting && onClose()}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full rounded-2xl animate-fade-up"
        style={{
          maxWidth: 440,
          background: C.bgCard,
          border: `1px solid ${C.purpleBorder}55`,
          boxShadow: `0 0 60px ${C.purple}22, 0 20px 50px rgba(0,0,0,0.5)`,
          padding: '30px 28px 26px',
        }}
      >
        <div className="flex items-start justify-between mb-1">
          <div
            className="flex items-center justify-center rounded-full shrink-0"
            style={{
              width: 46, height: 46,
              background: `linear-gradient(135deg, ${C.purple}, ${C.purpleLight})`,
              boxShadow: `0 0 24px ${C.purple}55`,
              fontSize: 20,
            }}
          >
            ✨
          </div>
          <button
            onClick={onClose}
            disabled={submitting}
            aria-label="Close"
            className="text-p-gray text-[22px] leading-none bg-transparent border-none cursor-pointer disabled:opacity-40"
          >
            ×
          </button>
        </div>

        <h3 className="text-p-white font-heading text-[19px] font-bold m-0 mt-3 mb-1.5">
          Start Your Own Conversation
        </h3>
        <p className="text-p-gray text-[13px] font-sans m-0 mb-6 leading-5">
          Write any topic you want, pick a category, and get a link to share with whoever you want to talk to.
        </p>

        <label className="block text-p-gray-light text-[12px] font-sans font-semibold mb-2">
          Category
        </label>
        <select
          value={category}
          onChange={e => setCategory(e.target.value)}
          disabled={submitting}
          className="w-full appearance-none px-3 py-2.5 mb-5 bg-p-input rounded-lg text-p-white text-sm font-sans outline-none border border-p-border focus:border-p-purple disabled:opacity-60"
        >
          {categories.map(cat => (
            <option key={cat.name || cat.slug} value={cat.name}>
              {cat.icon ? `${cat.icon}  ` : ''}{cat.name}
            </option>
          ))}
        </select>

        <label className="block text-p-gray-light text-[12px] font-sans font-semibold mb-2">
          Your topic
        </label>
        <textarea
          value={title}
          onChange={e => setTitle(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={submitting}
          placeholder="What do you want to talk about?"
          maxLength={MAX_TITLE_LENGTH}
          rows={2}
          autoFocus
          className="w-full px-3 py-2.5 bg-p-input rounded-lg text-p-white text-sm font-sans outline-none border border-p-border focus:border-p-purple resize-none disabled:opacity-60"
        />
        <div className="flex justify-end mt-1 mb-5">
          <span className="text-p-gray-dim text-[11px] font-sans">{trimmed.length}/{MAX_TITLE_LENGTH}</span>
        </div>

        {error && <p className="text-p-red text-[12px] font-sans mt-0 mb-4">{error}</p>}

        <button
          onClick={handleCreate}
          disabled={!canSubmit}
          className="w-full flex items-center justify-center font-sans font-semibold text-[15px] py-3.5 rounded-[12px] border-none cursor-pointer text-white disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            background: `linear-gradient(135deg, ${C.purple}, ${C.purpleLight})`,
            boxShadow: canSubmit ? `0 6px 20px ${C.purple}44` : 'none',
          }}
        >
          {submitting ? 'Creating your link…' : 'Create & Get Link'}
        </button>
      </div>
    </div>
  );
}
