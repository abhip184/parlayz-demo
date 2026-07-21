'use client';

import { useState } from 'react';
import { useIsMobile } from '@/lib/hooks/useIsMobile';
import { TopNav } from '@/components/layout/TopNav';
import { Sidebar } from '@/components/layout/Sidebar';
import { useCategories } from '@/lib/query/useCategories';
import { C } from '@/lib/constants';

export function CategoriesPage({ navigate }) {
  const [selected, setSelected] = useState(null);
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
    </div>
  );
}
