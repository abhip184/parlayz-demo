'use client';

import { useState } from 'react';
import { useIsMobile } from '@/lib/hooks/useIsMobile';
import { TopNav } from '@/components/layout/TopNav';
import { Sidebar } from '@/components/layout/Sidebar';
import { useCategories } from '@/lib/query/useCategories';
import { StartConversationModal } from '@/components/pages/StartConversationModal';
import { C } from '@/lib/constants';

export function CategoriesPage({ navigate }) {
  const [selected, setSelected] = useState(null);
  const [showStartModal, setShowStartModal] = useState(false);
  const isMobile = useIsMobile();
  const { data: categories = [], isError, refetch, isRefetching } = useCategories();

  const handleSelect = (cat) => {
    setSelected(cat.name);
    setTimeout(() => navigate('statements', { category: cat.name }), 300);
  };

  return (
    <div
      className="min-h-screen bg-p-bg"
      style={{ paddingTop: 58, paddingLeft: isMobile ? 0 : 220, paddingBottom: isMobile ? 70 : 0 }}
    >
      <TopNav navigate={navigate} />
      <Sidebar navigate={navigate} activePage="categories" />

      <div className={isMobile ? 'p-5 px-4' : 'p-9 px-8'}>
        <h1
          className="text-p-white font-heading font-bold m-0 mb-5 animate-fade-up"
          style={{ fontSize: isMobile ? 20 : 26 }}
        >
          Choose a Discussion Category
        </h1>

        {isError && (
          <div className="flex flex-col items-center gap-3 py-10 animate-fade-up">
            <p className="text-p-red text-sm font-sans m-0">Couldn't load categories. Please check your connection.</p>
            <button
              onClick={() => refetch()}
              disabled={isRefetching}
              className="px-4 py-2 rounded-lg bg-p-purple text-p-white text-sm font-semibold font-sans border-none cursor-pointer disabled:opacity-60"
            >
              {isRefetching ? 'Retrying…' : 'Try Again'}
            </button>
          </div>
        )}

        <button
          onClick={() => setShowStartModal(true)}
          disabled={categories.length === 0}
          className="w-full flex items-center gap-4 rounded-2xl cursor-pointer transition-all animate-fade-up text-left border-none mb-6 disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            padding: isMobile ? '18px 18px' : '22px 26px',
            background: `linear-gradient(120deg, ${C.purpleDim}66, ${C.bgCard})`,
            border: `1px solid ${C.purpleBorder}66`,
            boxShadow: `0 0 30px ${C.purple}22`,
            display: isError ? 'none' : undefined,
          }}
        >
          <div
            className="flex items-center justify-center rounded-full shrink-0"
            style={{
              width: isMobile ? 42 : 48, height: isMobile ? 42 : 48,
              background: `linear-gradient(135deg, ${C.purple}, ${C.purpleLight})`,
              boxShadow: `0 0 20px ${C.purple}55`,
              fontSize: isMobile ? 18 : 20,
            }}
          >
            ✨
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-p-white font-heading font-bold m-0 mb-0.5" style={{ fontSize: isMobile ? 15 : 16 }}>
              Start Your Own Conversation
            </p>
            <p className="text-p-gray-light text-[12.5px] font-sans m-0 leading-5">
              Write any topic, pick a category, and share a link to talk with anyone.
            </p>
          </div>
          <span className="text-p-purple-light text-[22px] shrink-0">→</span>
        </button>

        <div
          className="grid grid-cols-2 animate-fade-up"
          style={{ gap: isMobile ? 10 : 14, animationDelay: '0.1s', display: isError ? 'none' : undefined }}
        >
          {categories.map((cat) => {
            const isSelected = selected === cat.name;
            return (
              <button
                key={cat.name || cat.slug}
                onClick={() => handleSelect(cat)}
                className="flex flex-col items-center gap-3 rounded-[14px] cursor-pointer transition-all border"
                style={{
                  padding: '36px 20px',
                  background:  isSelected ? C.purple : C.bgCard,
                  borderColor: isSelected ? C.purple : C.border,
                  boxShadow:   isSelected ? `0 0 40px ${C.purple}55` : 'none',
                }}
              >
                <span className="text-[32px]">{cat.icon}</span>
                <span className="font-heading font-bold text-[17px] text-p-white tracking-[0.02em]">
                  {cat.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {showStartModal && (
        <StartConversationModal
          categories={categories}
          onClose={() => setShowStartModal(false)}
          onCreated={({ matchId, roomName, title, category }) => {
            setShowStartModal(false);
            navigate('inviteHost', { category, title, matchId, roomName });
          }}
        />
      )}
    </div>
  );
}
