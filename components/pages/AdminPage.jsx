'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useIsMobile } from '@/lib/hooks/useIsMobile';
import { TopNav } from '@/components/layout/TopNav';
import { Sidebar } from '@/components/layout/Sidebar';
import { useAppAuth } from '@/lib/context/AuthContext';
import { C } from '@/lib/constants';

async function fetchJSON(url, opts) {
  const res = await fetch(url, opts);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || 'Something went wrong.');
  return body;
}

function Badge({ active }) {
  return (
    <span
      className="text-[10px] font-semibold font-sans px-2 py-0.5 rounded-full shrink-0"
      style={{
        background: active ? `${C.green}20` : `${C.gray}20`,
        color:      active ? C.green : C.gray,
      }}
    >
      {active ? 'Active' : 'Hidden'}
    </span>
  );
}

// ── Categories ────────────────────────────────────────────────────────────────

function CategoriesManager() {
  const queryClient = useQueryClient();
  const { data: categories = [], isLoading, refetch } = useQuery({
    queryKey: ['admin-categories'],
    queryFn:  () => fetchJSON('/api/admin/categories'),
  });
  const [form, setForm]     = useState({ name: '', icon: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState('');

  // The public Categories/Statements browsing pages cache under their own
  // query keys with a 1-minute staleTime (see providers.jsx) — without this,
  // an edit here can sit invisible on those pages for up to a minute (or
  // until a hard refresh wipes the whole cache) in this same browser tab.
  function invalidatePublicCaches() {
    queryClient.invalidateQueries({ queryKey: ['categories'] });
    queryClient.invalidateQueries({ queryKey: ['statements'] });
  }

  async function handleAdd(e) {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    setError('');
    try {
      await fetchJSON('/api/admin/categories', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ name: form.name.trim(), icon: form.icon.trim() }),
      });
      setForm({ name: '', icon: '' });
      refetch();
      invalidatePublicCaches();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(cat) {
    try {
      await fetchJSON(`/api/admin/categories/${cat.id}`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ isActive: !cat.is_active }),
      });
      refetch();
      invalidatePublicCaches();
    } catch (_) {}
  }

  return (
    <div className="bg-p-card border border-p-border rounded-2xl p-6 mb-5 animate-fade-up">
      <h2 className="text-p-white font-heading text-base font-bold mb-4 m-0">Categories</h2>

      {isLoading ? (
        <p className="text-p-gray text-sm font-sans">Loading…</p>
      ) : (
        <div className="flex flex-col mb-5">
          {categories.map(cat => (
            <div key={cat.id} className="flex items-center gap-3 py-2.5 border-b border-p-border last:border-b-0">
              <span className="text-lg shrink-0">{cat.icon}</span>
              <span className="flex-1 min-w-0 text-p-white text-sm font-sans font-medium truncate">{cat.name}</span>
              <Badge active={cat.is_active} />
              <button
                onClick={() => toggleActive(cat)}
                className="text-[12px] font-semibold font-sans px-3 py-1.5 rounded-lg border border-p-border cursor-pointer bg-p-input text-p-gray-light shrink-0"
              >
                {cat.is_active ? 'Hide' : 'Show'}
              </button>
            </div>
          ))}
          {categories.length === 0 && <p className="text-p-gray text-sm font-sans">No categories yet.</p>}
        </div>
      )}

      <form onSubmit={handleAdd} className="flex gap-2">
        <input
          value={form.icon}
          onChange={e => setForm({ ...form, icon: e.target.value })}
          placeholder="🏛️"
          maxLength={4}
          className="w-14 px-2 py-2.5 bg-p-input rounded-lg text-center text-p-white text-sm font-sans outline-none border border-p-border"
        />
        <input
          value={form.name}
          onChange={e => setForm({ ...form, name: e.target.value })}
          placeholder="New category name"
          className="flex-1 min-w-0 px-3 py-2.5 bg-p-input rounded-lg text-p-white text-sm font-sans outline-none border border-p-border"
        />
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2.5 rounded-lg bg-p-purple text-p-white text-sm font-semibold font-sans border-none cursor-pointer disabled:opacity-60 shrink-0"
        >
          {saving ? 'Adding…' : 'Add'}
        </button>
      </form>
      {error && <p className="text-p-red text-[12px] font-sans mt-2">{error}</p>}
    </div>
  );
}

// ── Statements ────────────────────────────────────────────────────────────────

function StatementsManager() {
  const queryClient = useQueryClient();
  const { data: categories = [] } = useQuery({
    queryKey: ['admin-categories'],
    queryFn:  () => fetchJSON('/api/admin/categories'),
  });
  const { data: statements = [], isLoading, refetch } = useQuery({
    queryKey: ['admin-statements'],
    queryFn:  () => fetchJSON('/api/admin/statements'),
  });
  const [form, setForm]       = useState({ categoryId: '', text: '' });
  const [saving, setSaving]   = useState(false);
  const [error, setError]     = useState('');
  const [filterId, setFilterId] = useState('all');

  // See CategoriesManager's invalidatePublicCaches for why this is needed.
  function invalidatePublicCaches() {
    queryClient.invalidateQueries({ queryKey: ['statements'] });
  }

  async function handleAdd(e) {
    e.preventDefault();
    if (!form.categoryId || !form.text.trim()) return;
    setSaving(true);
    setError('');
    try {
      await fetchJSON('/api/admin/statements', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ categoryId: form.categoryId, text: form.text.trim() }),
      });
      setForm(f => ({ ...f, text: '' }));
      refetch();
      invalidatePublicCaches();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(stmt) {
    try {
      await fetchJSON(`/api/admin/statements/${stmt.id}`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ isActive: !stmt.is_active }),
      });
      refetch();
      invalidatePublicCaches();
    } catch (_) {}
  }

  const visible = filterId === 'all' ? statements : statements.filter(s => s.category_id === filterId);

  return (
    <div className="bg-p-card border border-p-border rounded-2xl p-6 animate-fade-up" style={{ animationDelay: '0.05s' }}>
      <div className="flex items-center justify-between mb-4 gap-3">
        <h2 className="text-p-white font-heading text-base font-bold m-0 shrink-0">Statements</h2>
        <select
          value={filterId}
          onChange={e => setFilterId(e.target.value)}
          className="px-2.5 py-1.5 bg-p-input rounded-lg text-p-gray-light text-[12px] font-sans outline-none border border-p-border min-w-0"
        >
          <option value="all">All categories</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
        </select>
      </div>

      {isLoading ? (
        <p className="text-p-gray text-sm font-sans">Loading…</p>
      ) : (
        <div className="flex flex-col mb-5 max-h-[420px] overflow-y-auto">
          {visible.map(stmt => (
            <div key={stmt.id} className="flex items-start gap-3 py-2.5 border-b border-p-border last:border-b-0">
              <span className="text-base shrink-0 mt-0.5">{stmt.category?.icon}</span>
              <div className="flex-1 min-w-0">
                <p className="text-p-white text-[13px] font-sans m-0 leading-snug">{stmt.text}</p>
                <span className="text-p-gray text-[11px] font-sans">{stmt.category?.name}</span>
              </div>
              <Badge active={stmt.is_active} />
              <button
                onClick={() => toggleActive(stmt)}
                className="text-[12px] font-semibold font-sans px-3 py-1.5 rounded-lg border border-p-border cursor-pointer bg-p-input text-p-gray-light shrink-0"
              >
                {stmt.is_active ? 'Remove' : 'Restore'}
              </button>
            </div>
          ))}
          {visible.length === 0 && <p className="text-p-gray text-sm font-sans">No statements yet.</p>}
        </div>
      )}

      <form onSubmit={handleAdd} className="flex flex-col gap-2.5">
        <select
          value={form.categoryId}
          onChange={e => setForm({ ...form, categoryId: e.target.value })}
          className="px-3 py-2.5 bg-p-input rounded-lg text-p-white text-sm font-sans outline-none border border-p-border"
        >
          <option value="">Choose a category…</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
        </select>
        <textarea
          value={form.text}
          onChange={e => setForm({ ...form, text: e.target.value })}
          placeholder="New conversation statement…"
          rows={2}
          className="px-3 py-2.5 bg-p-input rounded-lg text-p-white text-sm font-sans outline-none border border-p-border resize-none"
        />
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2.5 rounded-lg bg-p-purple text-p-white text-sm font-semibold font-sans border-none cursor-pointer disabled:opacity-60 self-start"
        >
          {saving ? 'Adding…' : 'Add Statement'}
        </button>
      </form>
      {error && <p className="text-p-red text-[12px] font-sans mt-2">{error}</p>}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export function AdminPage({ navigate }) {
  const isMobile = useIsMobile();
  const { profile } = useAppAuth();

  if (!profile?.is_admin) {
    return (
      <div
        className="min-h-screen bg-p-bg"
        style={{ paddingTop: 58, paddingLeft: isMobile ? 0 : 220, paddingBottom: isMobile ? 70 : 0 }}
      >
        <TopNav navigate={navigate} />
        <Sidebar navigate={navigate} activePage="admin" />
        <div className={isMobile ? 'p-5 px-4' : 'p-9 px-8'}>
          <p className="text-p-gray text-sm font-sans">You don't have access to this page.</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-p-bg"
      style={{ paddingTop: 58, paddingLeft: isMobile ? 0 : 220, paddingBottom: isMobile ? 70 : 0 }}
    >
      <TopNav navigate={navigate} />
      <Sidebar navigate={navigate} activePage="admin" />

      <div className={isMobile ? 'p-5 px-4' : 'p-9 px-8'} style={{ maxWidth: 720 }}>
        <h1
          className="text-p-white font-heading font-bold m-0 mb-5 animate-fade-up"
          style={{ fontSize: isMobile ? 20 : 26 }}
        >
          Admin
        </h1>
        <CategoriesManager />
        <StatementsManager />
      </div>
    </div>
  );
}
