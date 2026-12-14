'use client';

import { C } from '@/lib/constants';

// value: null (unanswered) | true (thumbs up) | false (thumbs down)
export function ThumbsRating({ value, onChange }) {
  const isUp   = value === true;
  const isDown = value === false;

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={() => onChange(true)}
        aria-pressed={isUp}
        className="flex items-center justify-center w-12 h-12 rounded-full border-2 cursor-pointer transition-all text-xl bg-transparent"
        style={{
          borderColor: isUp ? C.green : C.border,
          background:  isUp ? `${C.green}22` : C.bgInput,
          transform:   isUp ? 'scale(1.06)' : 'scale(1)',
        }}
      >
        👍
      </button>
      <button
        type="button"
        onClick={() => onChange(false)}
        aria-pressed={isDown}
        className="flex items-center justify-center w-12 h-12 rounded-full border-2 cursor-pointer transition-all text-xl bg-transparent"
        style={{
          borderColor: isDown ? C.red : C.border,
          background:  isDown ? `${C.red}22` : C.bgInput,
          transform:   isDown ? 'scale(1.06)' : 'scale(1)',
        }}
      >
        👎
      </button>
      {isUp && (
        <span className="text-[12px] font-bold font-sans" style={{ color: C.green }}>+10 pts</span>
      )}
    </div>
  );
}
