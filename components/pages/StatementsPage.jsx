'use client';

import { useState } from 'react';
import { useIsMobile } from '@/lib/hooks/useIsMobile';
import { TopNav } from '@/components/layout/TopNav';
import { Sidebar } from '@/components/layout/Sidebar';
import { useStatements } from '@/lib/query/useStatements';
import { useAppAuth } from '@/lib/context/AuthContext';
import { C } from '@/lib/constants';

// Groups statement indices into a staggered row pattern: a top pair, a single
// centered bubble (pushed lower, between the two rows), then a bottom pair —
// repeating for any list length instead of a plain vertical stack.
function groupStaggered(count) {
  const rows = [];
  let i = 0;
  while (i < count) {
    const remaining = count - i;
    if (remaining === 1) {
      rows.push({ type: 'single', indices: [i] });
      i += 1;
    } else if (remaining === 2) {
      rows.push({ type: 'pair', indices: [i, i + 1] });
      i += 2;
    } else {
      rows.push({ type: 'pair', indices: [i, i + 1] });
      rows.push({ type: 'single', indices: [i + 2] });
      i += 3;
    }
  }
  return rows;
}

function Bubble({ text, isSelected, onSelect, onDeselect, onStance }) {
  if (isSelected) {
    return (
      <div
        className="relative rounded-2xl border transition-all animate-fade-up"
        style={{
          background: C.bgCardHover,
          borderColor: C.purpleBorder,
          padding: '22px 26px',
          width: 320,
          boxShadow: `0 0 28px ${C.purple}3a`,
        }}
      >
        <button
          onClick={onDeselect}
          className="absolute top-2 right-3 text-p-gray text-[20px] leading-none bg-transparent border-none cursor-pointer"
          aria-label="Deselect statement"
        >
          ×
        </button>
        <p
          className="m-0 text-center text-[15px] font-semibold font-sans leading-6 px-3"
          style={{ color: C.white }}
        >
          {text}
        </p>
        <div className="flex gap-2.5 mt-4">
          <button
            onClick={() => onStance('Agree')}
            className="flex-1 flex items-center justify-center font-sans font-semibold text-[13px] py-[9px] px-6 rounded-[10px] border-none cursor-pointer text-p-white bg-p-green"
            style={{ boxShadow: `0 0 16px ${C.green}44` }}
          >
            Agree
          </button>
          <button
            onClick={() => onStance('Disagree')}
            className="flex-1 flex items-center justify-center font-sans font-semibold text-[13px] py-[9px] px-6 rounded-[10px] border-none cursor-pointer text-p-white bg-p-red"
            style={{ boxShadow: `0 0 16px ${C.red}44` }}
          >
            Disagree
          </button>
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={onSelect}
      className="cursor-pointer transition-all animate-fade-up text-center"
      style={{
        background: C.bgCard,
        border: `1px solid ${C.border}`,
        borderRadius: 9999,
        padding: '16px 28px',
        width: 280,
        color: C.grayLight,
      }}
    >
      <span className="text-sm font-sans leading-6">{text}</span>
    </button>
  );
}

export function StatementsPage({ navigate, category = 'Technology' }) {
  const [selectedId, setSelectedId] = useState(null);
  const isMobile = useIsMobile();
  const { profile } = useAppAuth();
  const { data: statementsData = [], isPlaceholderData, isError, refetch, isRefetching } = useStatements(category);
  // Real DB rows carry a uuid `id`; keep it alongside the text — matchmaking
  // needs the id, not just the display string.
  const statements = statementsData.map((s, i) => (
    typeof s === 'string' ? { id: String(i), text: s } : { id: s.id, text: s.text }
  ));
  const selectedStatement = statements.find(s => s.id === selectedId) ?? null;

  const handleStance = (stance) => {
    if (!selectedStatement || isPlaceholderData) return; // real statement id not loaded yet
    setTimeout(() => navigate('matchmaking', {
      category,
      statement: selectedStatement.text,
      statementId: selectedStatement.id,
      stance,
      language: profile?.language ?? 'English',
      timestamp: Date.now(),
    }), 400);
  };

  const rows = groupStaggered(statements.length);

  return (
    <div
      className="min-h-screen bg-p-bg"
      style={{ paddingTop: 58, paddingLeft: isMobile ? 0 : 220, paddingBottom: isMobile ? 70 : 0 }}
    >
      <TopNav navigate={navigate} />
      <Sidebar navigate={navigate} activePage="live" />

      <div className={isMobile ? 'p-5 px-4' : 'p-9 px-8'}>
        {/* Breadcrumb */}
        <div className="flex gap-1.5 items-center mb-2.5 animate-fade-up">
          <span
            onClick={() => navigate('categories')}
            className="text-p-gray text-[13px] cursor-pointer font-sans"
          >
            Categories
          </span>
          <span className="text-p-gray-dim text-[13px]">›</span>
          <span className="text-p-purple-light text-[13px] font-sans">Statement Selection</span>
        </div>

        <h1 className="text-p-white font-heading text-2xl font-bold m-0 mb-2 animate-fade-up"
          style={{ animationDelay: '0.05s' }}>
          Choose Your Conversation Statement
        </h1>

        <div className="flex items-center gap-2 mb-7">
          <span
            className="text-[12px] font-semibold font-sans rounded-full px-2.5 py-[3px] text-p-purple-light"
            style={{ background: `${C.purple}22` }}
          >
            {category}
          </span>
        </div>

        {isError ? (
          <div className="flex flex-col items-center gap-3 py-10 animate-fade-up">
            <p className="text-p-red text-sm font-sans m-0">Couldn't load statements. Please check your connection.</p>
            <button
              onClick={() => refetch()}
              disabled={isRefetching}
              className="px-4 py-2 rounded-lg bg-p-purple text-p-white text-sm font-semibold font-sans border-none cursor-pointer disabled:opacity-60"
            >
              {isRefetching ? 'Retrying…' : 'Try Again'}
            </button>
          </div>
        ) : isMobile ? (
          // Mobile: a simple, full-width stack reads better on narrow screens
          // than a staggered layout designed for desktop spacing.
          <div className="flex flex-col gap-2.5 animate-fade-up" style={{ animationDelay: '0.1s' }}>
            {statements.map((stmt) => {
              const isSelected = selectedId === stmt.id;
              return (
                <div
                  key={stmt.id}
                  onClick={() => setSelectedId(isSelected ? null : stmt.id)}
                  className="rounded-xl cursor-pointer transition-all border"
                  style={{
                    background:  isSelected ? C.bgCardHover : C.bgCard,
                    borderColor: isSelected ? C.purpleBorder : C.border,
                    padding:     isSelected ? '18px 20px' : '14px 20px',
                    boxShadow:   isSelected ? `0 0 24px ${C.purple}33` : 'none',
                  }}
                >
                  <p
                    className="m-0 text-sm font-sans leading-6"
                    style={{ color: isSelected ? C.white : C.grayLight, fontWeight: isSelected ? 600 : 400 }}
                  >
                    {stmt.text}
                  </p>
                  {isSelected && (
                    <div className="flex gap-2.5 mt-3.5">
                      <button
                        onClick={e => { e.stopPropagation(); handleStance('Agree'); }}
                        className="flex-1 flex items-center justify-center font-sans font-semibold text-[13px] py-[9px] px-6 rounded-[10px] border-none cursor-pointer text-p-white bg-p-green"
                        style={{ boxShadow: `0 0 16px ${C.green}44` }}
                      >
                        Agree
                      </button>
                      <button
                        onClick={e => { e.stopPropagation(); handleStance('Disagree'); }}
                        className="flex-1 flex items-center justify-center font-sans font-semibold text-[13px] py-[9px] px-6 rounded-[10px] border-none cursor-pointer text-p-white bg-p-red"
                        style={{ boxShadow: `0 0 16px ${C.red}44` }}
                      >
                        Disagree
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          // Desktop: staggered rows — top pair / centered single / bottom pair —
          // rather than a plain vertical stack.
          <div className="flex flex-col gap-10 animate-fade-up" style={{ animationDelay: '0.1s', maxWidth: 760 }}>
            {rows.map((row, ri) => (
              <div
                key={ri}
                className={`flex ${row.type === 'single' ? 'justify-center' : 'justify-between'} items-start`}
                style={row.type === 'single' ? { marginTop: 4, marginBottom: 4 } : undefined}
              >
                {row.indices.map(i => {
                  const stmt = statements[i];
                  const isSelected = selectedId === stmt.id;
                  return (
                    <Bubble
                      key={stmt.id}
                      text={stmt.text}
                      isSelected={isSelected}
                      onSelect={() => setSelectedId(stmt.id)}
                      onDeselect={() => setSelectedId(null)}
                      onStance={handleStance}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
